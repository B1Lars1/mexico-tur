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
// Gir { item } (ny idé), { existing } (finnes fra før) eller { error }
function findDuplicate(plan, name, pos) {
  return ((plan && plan.items) || []).find((it) => it && typeof it.lat === 'number' && typeof it.lng === 'number'
    && C.km(pos, it) <= DUP_KM && sameName(it.title, name)) || null;
}
function buildItem(plan, link, osm, entry) {
  const m = osm.match ? C.ideaFromOsm(osm.match) : null;
  const name = link.name || '';
  const type = (L.TYPES.includes(entry.kategori) && entry.kategori)
    || (m && m.type !== 'annet' && m.type) || AG.guessType(name) || (m && m.type) || 'annet';
  const place = (m && m.place) || (osm.addr ? C.osmPlace(osm.addr) : '');
  const city = String(entry.by || '').trim() || (m && m.city) || (osm.addr ? C.osmCity(osm.addr) : '');
  const base = { id: C.newId(name, plan), type, title: name, place, lat: link.lat, lng: link.lng, url: (m && m.url) || '', note: (m && m.note) || '' };
  // Er noe i OSM-dataene ugyldig i appen (f.eks. et nummer som ligner et telefonnummer), tas det bort
  for (const drop of [[], ['note'], ['note', 'url'], ['note', 'url', 'place']]) {
    const f = { ...base };
    drop.forEach((k) => { f[k] = ''; });
    const item = C.makeAppItem(f);
    if (!C.checkAppItem(item, plan).length) return { item, city };
  }
  return { error: `Idéen besto ikke sjekken: ${C.checkAppItem(C.makeAppItem(base), plan).join(' ')}` };
}

// Én oppføring: åpne lenken, finn stedet og legg det inn. Gir { plan, result } (result går inn i lenker.json).
async function processEntry(plan, entry, opts) {
  const o = opts || {};
  const cache = o.cache || {};
  let res = cache[entry.url];
  if (!res || res.error) { res = resolveUrl(entry.url, o); if (!res.error) cache[entry.url] = { final: res.final }; }
  if (res.error) return { plan, result: { status: 'feil', melding: res.error }, log: res };
  const link = AG.parseMapsUrl(res.final);
  if (!link || (!link.name && link.lat == null)) return { plan, result: { status: 'feil', melding: 'Fant verken navn eller koordinater i adressen Google ga tilbake.' }, log: res };
  if (link.lat == null) return { plan, result: { status: 'feil', melding: `Fant navnet «${link.name}», men ikke koordinatene.` }, log: res };
  if (!link.mexico) return { plan, result: { status: 'feil', melding: 'Stedet ligger utenfor Mexico.' }, log: res };
  if (!link.name) return { plan, result: { status: 'feil', melding: 'Fant koordinatene, men ikke navnet på stedet.' }, log: res };
  const dup = findDuplicate(plan, link.name, link);
  if (dup) return { plan, result: { status: 'ferdig', ide: dup.id, navn: dup.title, type: dup.type, by: String(entry.by || ''), fantes: true }, log: res };
  const osm = await osmInfo(link, o);
  const b = buildItem(plan, link, osm, entry);
  if (b.error) return { plan, result: { status: 'feil', melding: b.error }, log: res };
  const next = C.applyOp(plan, { kind: 'upsert', item: b.item });
  return { plan: next, item: b.item, result: { status: 'ferdig', ide: b.item.id, navn: b.item.title, type: b.item.type, by: b.city }, log: res };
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
    const link = AG.parseMapsUrl(res.final);
    console.log(`Navn: ${link.name || '(ingen)'}`);
    console.log(`Koordinater: ${link.lat != null ? `${link.lat}, ${link.lng}${link.center ? ' (kartsenteret)' : ''}` : '(ingen)'}${link.lat != null ? (link.mexico ? ' – i Mexico' : ' – utenfor Mexico') : ''}`);
    if (link.lat != null) {
      const osm = await osmInfo(link, {});
      const m = osm.match ? C.ideaFromOsm(osm.match) : null;
      console.log(`OSM-treff: ${m ? `${m.title} (${m.type})` : '(ingen med samme navn)'}`);
      console.log(`Adresse: ${(m && m.place) || (osm.addr ? C.osmPlace(osm.addr) : '(ingen)')}`);
      console.log(`Kategori-forslag: ${(m && m.type !== 'annet' && m.type) || AG.guessType(link.name) || 'annet'}`);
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

module.exports = { curlHop, resolveUrl, osmInfo, sameName, findDuplicate, buildItem, processEntry, processAll, commitMessage };
