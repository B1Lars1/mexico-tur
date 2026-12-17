/* Mexico-tur: lenke-innboksen (data/lenker.json) for korte Google Maps-lenker (maps.app.goo.gl).
   Nettleseren kan ikke følge omdirigeringen (CORS). Appen skriver derfor lenken til data/lenker.json på main,
   og GitHub Action «Lenker» (.github/workflows/lenker.yml, scripts/lenker.js) åpner den, finner navn og
   koordinater og skriver et ferdig forslag (status «klar», feltet «forslag») tilbake hit. Appen viser
   forslaget som et kort som kan rettes, og legger idéen i data/plan.json først når man trykker «Lagre».
   Her er bare den felles logikken (sjekk av lenken, oppføringer, rydding, svartekst), så både appen,
   skriptet og testene bruker den samme. Ingenting om brukeren lagres: bare lenken, valgfri kategori og by. */
(function (root, factory) {
  const api = factory(root.TripCore || (typeof require === 'function' ? require('./core.js') : null));
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.TripLenker = api;
})(typeof self !== 'undefined' ? self : this, function (C) {
  'use strict';

  const PATH = 'data/lenker.json';
  const KEEP_DAYS = 7;   // ferdige, avviste og feilede oppføringer slettes etter så mange dager
  const KLAR_DAYS = 30;  // forslag som ingen har svart på, slettes etter så mange dager
  const MAX = 40;        // aldri flere oppføringer enn dette i fila
  const DUP_KM = 0.1;    // samme navn innen 100 m = finnes fra før
  // ny: venter på Action. klar: forslaget venter på Lagre/Avvis i appen. ferdig: lagret (eller fantes fra før).
  const STATUSES = ['ny', 'klar', 'ferdig', 'avvist', 'feil'];
  const TYPES = ['restaurant', 'kafe', 'bar', 'marked', 'aktivitet', 'annet'];

  // ---------- Lenkene ----------
  // Bare disse vertene godtas (vern mot at Action blir bedt om å åpne hva som helst)
  const isShortHost = (u) => /^maps\.app\.goo\.gl$/i.test(u.hostname) || (/^goo\.gl$/i.test(u.hostname) && /^\/maps(\/|$)/i.test(u.pathname));
  // Lange lenker: www.google.com/maps/… og maps.google.com/?q=… (det siste er det maps.app.goo.gl gir fra iPhone-appen)
  const isLongHost = (u) => (/^(www\.)?google\.com$/i.test(u.hostname) && /^\/maps(\/|$)/i.test(u.pathname)) || /^maps\.google\.com$/i.test(u.hostname);
  function parse(url) {
    let u;
    try { u = new URL(String(url || '').trim()); } catch (e) { return null; }
    if (u.protocol !== 'https:' || u.username || u.password || (u.port && u.port !== '443')) return null;
    return u;
  }
  // Er dette en lenke Action kan åpne? (https og en av vertene over)
  function allowed(url) {
    const u = parse(url);
    return !!u && (isShortHost(u) || isLongHost(u));
  }
  function isShort(url) {
    const u = parse(url);
    return !!u && isShortHost(u);
  }
  // Kort lenke uten sporingsparametre (?g_st=ic o.l.): https://maps.app.goo.gl/<kode>
  function clean(url) {
    const u = parse(url);
    if (!u || !isShortHost(u)) return '';
    const p = u.pathname.replace(/\/+$/, '');
    if (!/^\/[A-Za-z0-9_\-/]{3,80}$/.test(p)) return '';
    return `https://${u.hostname.toLowerCase()}${p}`;
  }

  // ---------- maps.google.com/?q=<Plus Code> <navn>, <adresse> ----------
  // Delelenker fra Google Maps-appen ender som regel her: ingen koordinater, men en kort Plus Code
  // (f.eks. «RXW3+6X7»), navnet og adressen. Plus Coden gir punktet når man vet omtrent hvor det er (byen).
  const OLC = '23456789CFGHJMPQRVWX';
  // I lenken står + både for mellomrom og i selve koden, så «RXW3+6X7» kan komme ut som «RXW3 6X7»
  const PLUS_RE = /^((?:[23456789CFGHJMPQRVWX]{2}){2,4})[+ ]([23456789CFGHJMPQRVWX]{2,3})?(?=[\s,]|$)\s*/i;
  // Gir { plus, name, address } (tomme der det mangler)
  function parseQuery(q) {
    let v = String(q || '').replace(/\s+/g, ' ').trim();
    let plus = '';
    const m = v.match(PLUS_RE);
    if (m && /\d/.test(m[1])) { plus = `${m[1]}+${m[2] || ''}`.toUpperCase(); v = v.slice(m[0].length).replace(/^,\s*/, '').trim(); }
    const parts = v.split(/\s*,\s*/).filter(Boolean);
    if (!plus && parts.length < 2) return { plus, name: v.slice(0, 120), address: '' };
    const name = (parts.shift() || '').slice(0, 120);
    const address = parts.filter((x) => !/^(mexico|méxico|mx)$/i.test(x)).join(', ').slice(0, 200);
    return { plus, name, address };
  }
  // Hele Plus Coden (8 tegn før +) til midtpunktet. Gir { lat, lng } eller null.
  function olcDecode(code) {
    const c = String(code || '').toUpperCase().replace('+', '');
    if (c.length < 8 || /0/.test(c) || [...c].some((ch) => OLC.indexOf(ch) < 0)) return null;
    let lat = -90, lng = -180, res = 20;
    const pairs = Math.min(c.length, 10);
    for (let i = 0; i < pairs; i += 2) {
      lat += OLC.indexOf(c[i]) * res;
      lng += OLC.indexOf(c[i + 1] || '2') * res;
      if (i + 2 < pairs) res /= 20;
    }
    let latRes = res, lngRes = res;
    for (let i = 10; i < c.length; i++) {
      latRes /= 5; lngRes /= 4;
      const d = OLC.indexOf(c[i]);
      lat += Math.floor(d / 4) * latRes;
      lng += (d % 4) * lngRes;
    }
    return { lat: lat + latRes / 2, lng: lng + lngRes / 2 };
  }
  // Kort Plus Code + et punkt i nærheten (innen ca. 50 km for koder med 4 tegn før +) → hele punktet
  function olcRecover(short, ref) {
    const code = String(short || '').toUpperCase();
    const sep = code.indexOf('+');
    if (sep < 0 || !ref) return null;
    if (sep >= 8) return olcDecode(code);
    const pad = 8 - sep;
    if (pad % 2) return null;
    const resolution = Math.pow(20, 2 - pad / 2);
    // De første tegnene fra referansepunktet
    let la = Math.min(Math.max(ref.lat, -90), 89.9999999) + 90, ln = ((ref.lng + 180) % 360 + 360) % 360;
    let prefix = '', r = 20;
    for (let i = 0; i < pad; i += 2) {
      const a = Math.floor(la / r), b = Math.floor(ln / r);
      prefix += OLC[a] + OLC[b];
      la -= a * r; ln -= b * r; r /= 20;
    }
    const p = olcDecode(prefix + code);
    if (!p) return null;
    const half = resolution / 2;
    if (ref.lat + half < p.lat && p.lat - resolution >= -90) p.lat -= resolution;
    else if (ref.lat - half > p.lat && p.lat + resolution <= 90) p.lat += resolution;
    if (ref.lng + half < p.lng) p.lng -= resolution;
    else if (ref.lng - half > p.lng) p.lng += resolution;
    return p;
  }

  // ---------- Kategori og by fra teksten rundt lenken ----------
  const TYPE_WORDS = [
    ['kafe', /\b(kafe|cafe|kaffe|kaffebar|bakeri|iskrem)\b/],
    ['bar', /\b(bar|pub|mezcaleria|cantina)\b/],
    ['marked', /\b(marked|mercado|butikk)\b/],
    ['aktivitet', /\b(aktivitet|museum|severdighet|strand|tur|utflukt)\b/],
    ['restaurant', /\b(restaurant|restaurante|middag|lunsj|frokost|tacos?|spisested)\b/],
  ];
  // cities: [{ name }] (byene på turen). Gir { kategori, by } (tomme hvis ingenting står der).
  function hints(text, cities) {
    const t = C.fold(String(text || '').replace(/https?:\/\/\S+/g, ' '));
    const hit = TYPE_WORDS.find(([, re]) => re.test(t));
    const city = (cities || []).find((c) => c && c.name && t.includes(C.fold(c.name)));
    return { kategori: hit ? hit[0] : '', by: city ? city.name : '' };
  }

  // ---------- Fila ----------
  const empty = () => ({ lenker: [] });
  function list(doc) { return doc && Array.isArray(doc.lenker) ? doc.lenker : []; }
  // Tar bort gamle ferdige/avviste/feilede oppføringer (og forslag ingen har svart på i en måned).
  // Nye ligger alltid igjen til Action har sett dem.
  function prune(doc, nowMs) {
    const now = nowMs == null ? Date.now() : nowMs;
    const age = (e) => now - Date.parse(e.behandlet || e.opprettet);
    const keep = list(doc).filter((e) => e && (e.status === 'ny' || !(age(e) > (e.status === 'klar' ? KLAR_DAYS : KEEP_DAYS) * 864e5)));
    while (keep.length > MAX) {
      const i = keep.findIndex((e) => e.status !== 'ny' && e.status !== 'klar');
      keep.splice(i >= 0 ? i : 0, 1);
    }
    return Object.assign({}, doc && typeof doc === 'object' ? doc : {}, { lenker: keep });
  }
  function newId(nowIso, rand) {
    const d = String(nowIso).replace(/\D/g, '').slice(0, 14);
    const r = String(rand || Math.random().toString(36).slice(2)).replace(/[^a-z0-9]/g, '').slice(0, 4).padEnd(4, '0');
    return `l-${d}-${r}`;
  }
  // Ny oppføring. Ligger samme lenke der som «ny» fra før, brukes den (ingen dobbel henting).
  // Gir { doc, entry, existed }.
  function add(doc, f, nowIso, rand) {
    const url = clean(f && f.url);
    if (!url) throw new Error('Det er ikke en kort Google Maps-lenke.');
    const base = prune(doc || empty(), Date.parse(nowIso));
    const same = base.lenker.find((e) => e.url === url && e.status === 'ny');
    if (same) return { doc: base, entry: same, existed: true };
    const entry = {
      id: newId(nowIso, rand),
      url,
      kategori: TYPES.includes(f.kategori) ? f.kategori : '',
      by: String(f.by || '').replace(/\s+/g, ' ').trim().slice(0, 60),
      status: 'ny',
      opprettet: nowIso,
    };
    return { doc: { ...base, lenker: [...base.lenker, entry] }, entry, existed: false };
  }
  // Skriver resultatet fra Action inn i oppføringen
  function finish(doc, id, result, nowIso) {
    return {
      ...doc,
      lenker: list(doc).map((e) => (e.id === id ? Object.assign({}, e, result, { behandlet: nowIso }) : e)),
    };
  }
  const find = (doc, id) => list(doc).find((e) => e && e.id === id) || null;
  // Svar fra appen på et forslag (Lagre → ferdig, Avvis → avvist). Bare hvis det fortsatt er «klar»,
  // så to telefoner ikke overskriver hverandre.
  function answer(doc, id, result, nowIso) {
    const e = find(doc, id);
    if (!e || e.status !== 'klar') return doc;
    return finish(doc, id, result, nowIso);
  }

  // ---------- Forslaget (status «klar») ----------
  const bare = (t) => C.fold(t || '').replace(/[^a-z0-9]+/g, '');
  function sameName(a, b) {
    const x = bare(a), y = bare(b);
    return !!x && !!y && (x === y || (Math.min(x.length, y.length) >= 4 && (x.includes(y) || y.includes(x))));
  }
  // Et sted i planen med samme navn innen 100 m, eller null
  function findDuplicate(plan, name, pos) {
    if (!pos || typeof pos.lat !== 'number' || typeof pos.lng !== 'number') return null;
    return ((plan && plan.items) || []).find((it) => it && typeof it.lat === 'number' && typeof it.lng === 'number'
      && C.km(pos, it) <= DUP_KM && sameName(it.title, name)) || null;
  }
  const EDIT_KEYS = ['title', 'type', 'place', 'note', 'url'];
  // Idéen slik den lagres: forslaget fra Action med endringene fra kortet (tittel, kategori, adresse,
  // notat, lenke). Koordinatene kommer alltid fra Action. Id-en lages av tittelen mot siste versjon av planen.
  // Gir { item, errors, dup }.
  function proposalItem(entry, edits, plan) {
    const f = Object.assign({}, (entry && entry.forslag) || {});
    EDIT_KEYS.forEach((k) => { if (edits && edits[k] != null) f[k] = String(edits[k]).trim(); });
    if (f.url && !/^https?:\/\//i.test(f.url)) f.url = `https://${f.url}`;
    Object.assign(f, { id: C.newId(f.title || '', plan), date: '', time: '', end: '', endTime: '' });
    const item = C.makeAppItem(f);
    return { item, errors: C.checkAppItem(item, plan), dup: findDuplicate(plan, item.title, item) };
  }

  // Sjekk av fila (validate.js). Gir { errors, warnings }.
  function check(doc) {
    const errors = [], warnings = [];
    if (!doc || typeof doc !== 'object' || !Array.isArray(doc.lenker)) return { errors: ['data/lenker.json: mangler listen «lenker».'], warnings };
    const ids = new Set();
    doc.lenker.forEach((e, i) => {
      const w = `data/lenker.json, oppføring ${i + 1}`;
      if (!e || typeof e !== 'object') { errors.push(`${w}: ikke et objekt.`); return; }
      if (typeof e.id !== 'string' || !/^l-[0-9]{8,14}-[a-z0-9]{4}$/.test(e.id)) errors.push(`${w}: ugyldig id.`);
      else if (ids.has(e.id)) errors.push(`${w}: id-en «${e.id}» finnes to ganger.`);
      ids.add(e.id);
      if (!allowed(e.url)) errors.push(`${w}: lenken må være https og til maps.app.goo.gl, goo.gl/maps eller google.com/maps.`);
      if (!STATUSES.includes(e.status)) errors.push(`${w}: ugyldig status «${e.status}».`);
      if (e.kategori && !TYPES.includes(e.kategori)) errors.push(`${w}: ugyldig kategori.`);
      if (e.status === 'klar') {
        if (!e.forslag || typeof e.forslag !== 'object') errors.push(`${w}: «klar» uten «forslag».`);
        else {
          const errs = C.checkAppItem(C.makeAppItem(e.forslag), null);
          if (errs.length) errors.push(`${w}: forslaget er ugyldig: ${errs.join(' ')}`);
        }
      }
      if (e.status === 'ny' && Date.now() - Date.parse(e.opprettet) > 864e5) warnings.push(`${w}: har stått som «ny» i over et døgn. Kjør workflowen «Lenker» på nytt.`);
    });
    if (doc.lenker.length > MAX) warnings.push(`data/lenker.json har ${doc.lenker.length} oppføringer (rydd: maks ${MAX}).`);
    return { errors, warnings };
  }

  // ---------- Svar i appen ----------
  const TYPE_NAME = { restaurant: 'restaurant', kafe: 'kafé', bar: 'bar', marked: 'marked', aktivitet: 'aktivitet', annet: 'annet' };
  // Teksten når Action er ferdig og det ikke blir noe forslagskort (fantes fra før, eller feil). Gir { ok, text }.
  function resultText(e) {
    if (!e) return { ok: false, text: '' };
    if (e.status === 'ferdig' || e.status === 'klar') {
      const bits = [e.by, TYPE_NAME[e.type] || ''].filter(Boolean).join(', ');
      const what = `${e.navn || 'Stedet'}${bits ? ` (${bits})` : ''}`;
      return { ok: true, text: e.fantes ? `${what} står allerede i planen. Se under Idéer.` : e.status === 'klar' ? `Fant ${what}.` : `Lagt inn: ${what}. Se under Idéer.` };
    }
    if (e.status === 'feil') {
      return { ok: false, text: `Fikk ikke lagt inn stedet fra lenken: ${e.melding || 'ukjent feil'}\n\nSkriv heller navnet på stedet og byen (f.eks. «Legg inn Pepe’s Fish Tacos i Puerto Escondido som idé»), eller lim inn den lange lenken (google.com/maps/place/…).` };
    }
    return { ok: false, text: '' };
  }

  return { PATH, KEEP_DAYS, KLAR_DAYS, MAX, DUP_KM, STATUSES, TYPES, allowed, isShort, clean, parseQuery, olcDecode, olcRecover, hints, empty, list, prune, newId, add, finish, find, answer,
    sameName, findDuplicate, proposalItem, check, resultText };
});
