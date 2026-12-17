#!/usr/bin/env node
/*
 * Lenke-innboksen: åpner korte Google Maps-lenker (maps.app.goo.gl) og legger stedene inn som idéer.
 * Kjøres av GitHub Action «Lenker» (.github/workflows/lenker.yml) når appen har skrevet til data/lenker.json.
 *
 *   node scripts/lenker.js                      behandler alle oppføringer med status «ny»
 *   node scripts/lenker.js --url <lenke>         legger lenken i innboksen og behandler den
 *   node scripts/lenker.js --url <lenke> --dry-run   bare åpner lenken og skriver navn, koordinater og adresse
 *   --cache <fil>     husker hva lenkene ga (så et nytt forsøk etter konflikt ikke spør Google igjen)
 *   --msg-file <fil>  skriver commit-meldingen hit
 *
 * Omdirigeringen følges med vanlig curl, ett steg om gangen, maks 5 steg, og bare til maps.app.goo.gl,
 * goo.gl/maps og google.com/maps. Ingen falsk User-Agent og ingen forsøk på å komme rundt samtykke- eller
 * robotsider: gir Google ikke en lang adresse tilbake, blir oppføringen «feil» med en kort forklaring.
 * Adresse og kategori kommer fra OpenStreetMap Nominatim (maks ett kall i sekundet).
 */
'use strict';

const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const { core: C, p, readJSON, writeJSON, sleep } = require('./lib');
const AG = require(path.join(__dirname, '..', 'js', 'agent.js'));
const L = require(path.join(__dirname, '..', 'js', 'lenker.js'));

const NOMINATIM = 'https://nominatim.openstreetmap.org';
const NOMINATIM_UA = 'mexico-tur-reiseplan';
const MAX_HOPS = 5;
const DUP_KM = 0.1;

// ---------- Ett steg i omdirigeringen (curl uten -L) ----------
// opts.rewrite: bare for testene (sender forespørselen til en lokal falsk server over http)
function curlHop(url, opts) {
  const o = opts || {};
  const target = o.rewrite ? o.rewrite(url) : url;
  const args = ['-sS', '-o', '/dev/null', '--max-time', '20', '--connect-timeout', '10', '-w', '%{http_code} %{redirect_url}'];
  if (o.rewrite) args.push('--noproxy', '*');
  else args.push('--proto', '=https');
  args.push('--', target);
  const r = spawnSync('curl', args, { encoding: 'utf8', timeout: 30000 });
  if (r.error || r.status !== 0) return { error: (r.stderr || (r.error && r.error.message) || `curl ${r.status}`).trim().slice(0, 200) };
  const m = String(r.stdout).trim().match(/^(\d{3})\s*(\S*)$/);
  if (!m) return { error: 'uventet svar fra curl' };
  let location = m[2] || '';
  // Mot den falske serveren: gjør lenken tilbake til https-adressen den står for
  if (o.rewrite && o.unrewrite && location) location = o.unrewrite(location);
  return { status: Number(m[1]), location };
}

const isLong = (url) => L.allowed(url) && !L.isShort(url);
// Følger lenken til den lange google.com/maps-adressen. Gir { final, hops } eller { error }.
function resolveUrl(url, opts) {
  const hop = (opts && opts.hop) || ((u) => curlHop(u, opts));
  if (!L.allowed(url)) return { error: 'Lenken er ikke en Google Maps-lenke appen kan åpne.' };
  let cur = url;
  const hops = [];
  for (let i = 0; i <= MAX_HOPS; i++) {
    // En lang lenke med navn eller koordinater trenger ikke åpnes
    if (isLong(cur)) {
      const l = AG.parseMapsUrl(cur);
      if (l && (l.name || l.lat != null)) return { final: cur, hops };
    }
    if (i === MAX_HOPS) break;
    const r = hop(cur);
    hops.push({ url: cur, status: r.status, location: r.location || '' });
    if (r.error) return { error: 'Fikk ikke kontakt med Google.', detail: r.error, hops };
    if (r.status >= 300 && r.status < 400 && r.location) {
      let next;
      try { next = new URL(r.location, cur).href; } catch (e) { return { error: 'Google ga en ugyldig adresse tilbake.', hops }; }
      if (!L.allowed(next)) {
        let host = '';
        try { host = new URL(next).hostname; } catch (e) { /* */ }
        if (/consent\.|accounts\.|sorry|\/sorry\//i.test(next)) return { error: 'Google ga ikke en lang adresse tilbake, men en samtykke- eller mellomside.', blocked: host, hops };
        return { error: `Google sendte lenken videre til en annen side (${host || 'ukjent'}), ikke til et sted i Google Maps.`, blocked: host, hops };
      }
      cur = next;
      continue;
    }
    if (r.status === 404 || r.status === 410) return { error: 'Lenken finnes ikke (lenger). Sjekk at hele lenken ble kopiert.', hops };
    if (r.status >= 200 && r.status < 300) {
      if (isLong(cur)) return { final: cur, hops };
      return { error: 'Google ga ikke en lang adresse tilbake (en mellomside i stedet).', hops };
    }
    if (r.status === 429 || r.status === 403) return { error: `Google avviste forespørselen (${r.status}). Prøv igjen senere.`, hops };
    return { error: `Google svarte med feil (${r.status || 'ukjent'}).`, hops };
  }
  return { error: 'For mange omdirigeringer.', hops };
}

// ---------- Nominatim ----------
let lastCall = 0;
async function nominatim(pathAndQuery, opts) {
  const f = (opts && opts.fetch) || fetch;
  const wait = lastCall + 1100 - Date.now();
  if (wait > 0 && !(opts && opts.noWait)) await sleep(wait);
  lastCall = Date.now();
  try {
    const res = await f(`${(opts && opts.base) || NOMINATIM}${pathAndQuery}`, { headers: { 'User-Agent': NOMINATIM_UA, Accept: 'application/json' } });
    return res.ok ? await res.json() : null;
  } catch (e) { return null; }
}
const bare = (t) => C.fold(t || '').replace(/[^a-z0-9]+/g, '');
function sameName(a, b) {
  const x = bare(a), y = bare(b);
  return !!x && !!y && (x === y || (Math.min(x.length, y.length) >= 4 && (x.includes(y) || y.includes(x))));
}
// Finner stedet i OSM: navnesøk rundt punktet (treff innen 150 m med samme navn), ellers nærmeste adresse
async function osmInfo(link, opts) {
  const pos = { lat: link.lat, lng: link.lng };
  let match = null, addr = null;
  if (link.name) {
    const d = 0.01;
    const q = new URLSearchParams({ format: 'jsonv2', q: link.name, viewbox: [link.lng - d, link.lat + d, link.lng + d, link.lat - d].map((v) => v.toFixed(5)).join(','), bounded: '1', limit: '5', addressdetails: '1', extratags: '1', countrycodes: 'mx' });
    const hits = await nominatim(`/search?${q}`, opts);
    if (Array.isArray(hits)) {
      match = hits.map((r) => ({ r, km: C.km(pos, { lat: +r.lat, lng: +r.lon }) }))
        .filter((x) => x.km <= 0.15 && sameName(C.osmName(x.r), link.name))
        .sort((a, b) => a.km - b.km)[0] || null;
    }
  }
  if (!match) {
    const q = new URLSearchParams({ format: 'jsonv2', lat: link.lat.toFixed(6), lon: link.lng.toFixed(6), zoom: '18', addressdetails: '1', extratags: '1' });
    const r = await nominatim(`/reverse?${q}`, opts);
    if (r && !r.error && r.lat) {
      const km = C.km(pos, { lat: +r.lat, lng: +r.lon });
      if (link.name && km <= 0.05 && sameName(C.osmName(r), link.name)) match = { r, km };
      else if (km <= 0.3) addr = r;
    }
  }
  return { match: match && match.r, addr };
}

// ---------- Fra lenke til idé ----------
// «Av. Oaxaca, Linda Vista, 70934 Brisas de Zicatela, Oax.» → «Brisas de Zicatela»
// Byen på turen: den samme som hotellet nærmest (innen 40 km), som i idélista i appen
function tripCity(plan, pos) {
  let best = null, bestKm = 40;
  ((plan && plan.items) || []).forEach((h) => {
    if (!h || h.type !== 'hotell' || typeof h.lat !== 'number') return;
    const k = C.km(pos, h);
    if (k <= bestKm) { best = h; bestKm = k; }
  });
  if (!best) return '';
  const s = best.place || '';
  if (/Ciudad de México|CDMX|Mexico by/i.test(s)) return 'Mexico by';
  if (/Puerto Escondido/i.test(s)) return 'Puerto Escondido';
  if (/Oaxaca/i.test(s)) return 'Oaxaca';
  const parts = s.split(',').map((x) => x.trim()).filter(Boolean);
  return parts.length ? parts[parts.length - 1].replace(/^\d{4,5}\s*/, '') : '';
}
function cityFromAddress(a) {
  const parts = String(a || '').split(/\s*,\s*/).filter(Boolean);
  const pc = parts.find((x) => /^\d{5}\s+\S/.test(x));
  return pc ? pc.replace(/^\d{5}\s+/, '') : '';
}
// Gir { item } (ny idé), { existing } (finnes fra før) eller { error }
function findDuplicate(plan, name, pos) {
  return ((plan && plan.items) || []).find((it) => it && typeof it.lat === 'number' && typeof it.lng === 'number'
    && C.km(pos, it) <= DUP_KM && sameName(it.title, name)) || null;
}
function buildItem(plan, link, osm, entry, gAddress) {
  const m = osm.match ? C.ideaFromOsm(osm.match) : null;
  const name = link.name || '';
  const type = (L.TYPES.includes(entry.kategori) && entry.kategori)
    || (m && m.type !== 'annet' && m.type) || AG.guessType(name) || (m && m.type) || 'annet';
  const place = String(gAddress || '').slice(0, 200) || (m && m.place) || (osm.addr ? C.osmPlace(osm.addr) : '');
  const city = String(entry.by || '').trim() || tripCity(plan, link) || (m && m.city) || (osm.addr ? C.osmCity(osm.addr) : '') || cityFromAddress(gAddress);
  const base = { id: C.newId(name, plan), type, title: name, place, lat: link.lat, lng: link.lng, url: (m && m.url) || '', note: [(m && m.note) || '', 'Lagt inn fra en Google Maps-lenke.'].filter(Boolean).join('\n') };
  // Er noe i OSM-dataene ugyldig i appen (f.eks. et nummer som ligner et telefonnummer), tas det bort
  for (const drop of [[], ['note'], ['note', 'url'], ['note', 'url', 'place']]) {
    const f = { ...base };
    drop.forEach((k) => { f[k] = ''; });
    const item = C.makeAppItem(f);
    if (!C.checkAppItem(item, plan).length) return { item, city };
  }
  return { error: `Idéen besto ikke sjekken: ${C.checkAppItem(C.makeAppItem(base), plan).join(' ')}` };
}

// Et punkt i nærheten av adressen (bydel/by), så den korte Plus Coden kan regnes om. Prøver fra det mest
// lokale (bydel og postnummer) til det minste (byen brukeren skrev). Gir { lat, lng, q } eller null.
async function refPoint(address, by, opts) {
  const parts = String(address || '').split(/\s*,\s*/).filter(Boolean);
  const STATES = { 'oax.': 'Oaxaca', 'q.r.': 'Quintana Roo', 'q. roo': 'Quintana Roo', 'cdmx': 'Ciudad de México', 'chis.': 'Chiapas', 'yuc.': 'Yucatán', 'gro.': 'Guerrero', 'jal.': 'Jalisco', 'pue.': 'Puebla', 'ver.': 'Veracruz' };
  const state = parts.length >= 2 ? (STATES[parts[parts.length - 1].toLowerCase()] || parts[parts.length - 1]) : '';
  const withPc = parts.find((x) => /^\d{5}\s+\S/.test(x));
  const locality = withPc ? withPc.replace(/^\d{5}\s+/, '') : '';
  const pc = withPc ? withPc.slice(0, 5) : '';
  // Fra adressen Google ga (stedet med postnummer + delstaten, så postnummeret), til slutt byen brukeren skrev
  const tries = [];
  if (locality) { if (state) tries.push({ q: `${locality}, ${state}` }); tries.push({ q: locality }); }
  if (pc) tries.push({ postalcode: pc });
  if (!locality && parts.length >= 3) tries.push({ q: parts.slice(-2).map((x) => STATES[x.toLowerCase()] || x).join(', ') });
  if (by) tries.push({ q: String(by) });
  for (const t of tries) {
    const hits = await nominatim(`/search?${new URLSearchParams({ format: 'jsonv2', ...t, countrycodes: 'mx', limit: '1' })}`, opts);
    const h = Array.isArray(hits) && hits[0];
    if (h && C.inMexico({ lat: +h.lat, lng: +h.lon })) return { lat: +h.lat, lng: +h.lon, q: t.q || t.postalcode };
  }
  return null;
}

// Navn, adresse og punkt fra den lange adressen Google ga tilbake.
// Gir { name, address, lat, lng, how } (lat null hvis punktet ikke ble funnet).
async function placeFromUrl(final, entry, opts) {
  const l = AG.parseMapsUrl(final) || {};
  let q = '';
  try { const u = new URL(final); q = u.searchParams.get('q') || u.searchParams.get('query') || ''; } catch (e) { /* */ }
  const qc = q && l.lat == null ? L.parseQuery(q) : null;
  let name = l.name || '', address = '';
  if (qc && (qc.plus || qc.address)) { name = qc.name; address = qc.address; }
  let pos = l.lat != null ? { lat: l.lat, lng: l.lng } : null;
  let how = pos ? (l.center ? 'kartsenteret i lenken' : 'koordinatene i lenken') : '';
  if (!pos && qc && qc.plus) {
    const ref = await refPoint(address, entry && entry.by, opts);
    const p = ref ? L.olcRecover(qc.plus, ref) : null;
    if (p && C.km(p, ref) <= 40) { pos = p; how = `Plus Code ${qc.plus} (nær «${ref.q}»)`; }
  }
  if (!pos && name && address) {
    const hits = await nominatim(`/search?${new URLSearchParams({ format: 'jsonv2', q: `${name}, ${address}`, countrycodes: 'mx', limit: '3' })}`, opts);
    const h = Array.isArray(hits) && hits.find((r) => sameName(C.osmName(r), name));
    if (h) { pos = { lat: +h.lat, lng: +h.lon }; how = 'OpenStreetMap (navn og adresse)'; }
  }
  return { name, address, lat: pos ? pos.lat : null, lng: pos ? pos.lng : null, how };
}

// Én oppføring: åpne lenken, finn stedet og legg det inn. Gir { plan, result } (result går inn i lenker.json).
async function processEntry(plan, entry, opts) {
  const o = opts || {};
  const cache = o.cache || {};
  let res = cache[entry.url];
  if (!res || res.error) { res = resolveUrl(entry.url, o); if (!res.error) cache[entry.url] = { final: res.final }; }
  if (res.error) return { plan, result: { status: 'feil', melding: res.error }, log: res };
  const pl = await placeFromUrl(res.final, entry, o);
  const fail = (melding) => ({ plan, result: { status: 'feil', melding }, log: { ...res, place: pl } });
  if (!pl.name && pl.lat == null) return fail('Fant verken navn eller koordinater i adressen Google ga tilbake.');
  if (pl.lat == null) return fail(`Fant navnet «${pl.name}», men ikke hvor stedet ligger.`);
  if (!C.inMexico(pl)) return fail('Stedet ligger utenfor Mexico.');
  if (!pl.name) return fail('Fant hvor stedet ligger, men ikke navnet.');
  const link = { name: pl.name, lat: pl.lat, lng: pl.lng };
  const dup = findDuplicate(plan, link.name, link);
  if (dup) return { plan, result: { status: 'ferdig', ide: dup.id, navn: dup.title, type: dup.type, by: String(entry.by || ''), fantes: true }, log: { ...res, place: pl } };
  const osm = await osmInfo(link, o);
  const b = buildItem(plan, link, osm, entry, pl.address);
  if (b.error) return fail(b.error);
  const next = C.applyOp(plan, { kind: 'upsert', item: b.item });
  return { plan: next, item: b.item, result: { status: 'ferdig', ide: b.item.id, navn: b.item.title, type: b.item.type, by: b.city }, log: { ...res, place: pl } };
}

// Alle nye oppføringer. Gir { plan, doc, done: [{ entry, result, item }] }.
async function processAll(plan, doc, opts) {
  const now = (opts && opts.now) || new Date().toISOString().replace(/\.\d+Z$/, 'Z');
  let curPlan = plan, curDoc = L.prune(doc, Date.parse(now));
  const done = [];
  for (const entry of L.list(curDoc).filter((e) => e.status === 'ny')) {
    let r;
    try { r = await processEntry(curPlan, entry, opts); } catch (e) { r = { plan: curPlan, result: { status: 'feil', melding: 'Noe gikk galt under behandlingen.' }, log: { error: e.message } }; }
    curPlan = r.plan;
    curDoc = L.finish(curDoc, entry.id, r.result, now);
    done.push({ entry, result: r.result, item: r.item, log: r.log });
  }
  return { plan: curPlan, doc: curDoc, done };
}

function commitMessage(done) {
  const added = done.filter((d) => d.item);
  const t = (s) => String(s).replace(/[\r\n"«»]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60);
  if (added.length === 1) return `Idé fra lenke: legg til «${t(added[0].item.title)}»`;
  if (added.length > 1) return `Idé fra lenke: legg til ${added.length} steder`;
  return `Lenker: ${done.length === 1 ? (done[0].result.status === 'ferdig' ? 'stedet fantes fra før' : 'fikk ikke åpnet lenken') : `${done.length} lenker behandlet`}`;
}

// ---------- Kommandolinjen ----------
function arg(name) {
  const i = process.argv.indexOf(name);
  return i > 0 ? process.argv[i + 1] : undefined;
}
async function main() {
  const url = arg('--url');
  const dry = process.argv.includes('--dry-run');
  const cacheFile = arg('--cache');
  const msgFile = arg('--msg-file');
  const cache = cacheFile ? readJSON(cacheFile, {}) : {};
  if (dry) {
    if (!url) { console.error('--dry-run trenger --url'); process.exit(2); }
    if (!L.allowed(url)) { console.log('Avvist: lenken må være https og til maps.app.goo.gl, goo.gl/maps eller google.com/maps.'); return; }
    const res = resolveUrl(url, {});
    console.log('Steg i omdirigeringen:');
    (res.hops || []).forEach((h, i) => console.log(`  ${i + 1}. ${h.status || '-'} ${h.url}${h.location ? `\n     -> ${h.location}` : ''}`));
    if (res.error) { console.log(`Resultat: feil – ${res.error}${res.detail ? ` (${res.detail})` : ''}`); return; }
    console.log(`Lang adresse: ${res.final}`);
    const pl = await placeFromUrl(res.final, {}, {});
    console.log(`Navn: ${pl.name || '(ingen)'}`);
    console.log(`Adresse fra Google: ${pl.address || '(ingen)'}`);
    console.log(`Koordinater: ${pl.lat != null ? `${pl.lat.toFixed(6)}, ${pl.lng.toFixed(6)} (${pl.how})${C.inMexico(pl) ? ' – i Mexico' : ' – utenfor Mexico'}` : '(fant ikke)'}`);
    if (pl.lat != null && pl.name) {
      const osm = await osmInfo({ name: pl.name, lat: pl.lat, lng: pl.lng }, {});
      const m = osm.match ? C.ideaFromOsm(osm.match) : null;
      console.log(`OSM-treff: ${m ? `${m.title} (${m.type})` : '(ingen med samme navn innen 150 m)'}`);
      if (!pl.address) console.log(`Adresse fra OSM: ${(m && m.place) || (osm.addr ? C.osmPlace(osm.addr) : '(ingen)')}`);
      console.log(`Kategori-forslag: ${(m && m.type !== 'annet' && m.type) || AG.guessType(pl.name) || 'annet'}`);
    }
    console.log('Tørrkjøring: ingenting er lagret eller committet.');
    return;
  }
  const planFile = p('data', 'plan.json');
  const docFile = p('data', 'lenker.json');
  let plan = readJSON(planFile);
  let doc = readJSON(docFile, L.empty());
  if (url) {
    if (!L.isShort(url)) { console.error('Avvist: --url må være en kort lenke (maps.app.goo.gl eller goo.gl/maps) med https.'); process.exit(2); }
    doc = L.add(doc, { url }, new Date().toISOString().replace(/\.\d+Z$/, 'Z')).doc;
  }
  const r = await processAll(plan, doc, { cache });
  r.done.forEach((d) => console.log(`${d.result.status === 'ferdig' ? 'OK  ' : 'FEIL'} ${d.entry.url}: ${d.result.status === 'ferdig' ? `${d.result.fantes ? 'fantes fra før' : 'lagt inn'} ${d.result.ide} «${d.result.navn}» (${d.result.type}${d.result.by ? `, ${d.result.by}` : ''})` : d.result.melding}`));
  if (!r.done.length) console.log('Ingen nye lenker.');
  writeJSON(planFile, r.plan);
  writeJSON(docFile, r.doc);
  if (cacheFile) fs.writeFileSync(cacheFile, JSON.stringify(cache));
  if (msgFile) fs.writeFileSync(msgFile, `${r.done.length ? commitMessage(r.done) : 'Lenker: rydd i innboksen'}\n\nFra GitHub Action «Lenker».\n`);
}

if (require.main === module) {
  main().catch((e) => { console.error(e && e.stack || e); process.exit(1); });
}

module.exports = { curlHop, resolveUrl, refPoint, placeFromUrl, tripCity, cityFromAddress, osmInfo, sameName, findDuplicate, buildItem, processEntry, processAll, commitMessage };
