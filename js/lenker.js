/* Mexico-tur: lenke-innboksen (data/lenker.json) for korte Google Maps-lenker (maps.app.goo.gl).
   Nettleseren kan ikke følge omdirigeringen (CORS). Appen skriver derfor lenken til data/lenker.json på main,
   og GitHub Action «Lenker» (.github/workflows/lenker.yml, scripts/lenker.js) åpner den, finner navn og
   koordinater, legger stedet inn som idé i data/plan.json og skriver resultatet tilbake hit.
   Her er bare den felles logikken (sjekk av lenken, oppføringer, rydding, svartekst), så både appen,
   skriptet og testene bruker den samme. Ingenting om brukeren lagres: bare lenken, valgfri kategori og by. */
(function (root, factory) {
  const api = factory(root.TripCore || (typeof require === 'function' ? require('./core.js') : null));
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.TripLenker = api;
})(typeof self !== 'undefined' ? self : this, function (C) {
  'use strict';

  const PATH = 'data/lenker.json';
  const KEEP_DAYS = 14;  // ferdige og feilede oppføringer slettes etter så mange dager
  const MAX = 40;        // aldri flere oppføringer enn dette i fila
  const STATUSES = ['ny', 'ferdig', 'feil'];
  const TYPES = ['restaurant', 'kafe', 'bar', 'marked', 'aktivitet', 'annet'];

  // ---------- Lenkene ----------
  // Bare disse vertene godtas (vern mot at Action blir bedt om å åpne hva som helst)
  const isShortHost = (u) => /^maps\.app\.goo\.gl$/i.test(u.hostname) || (/^goo\.gl$/i.test(u.hostname) && /^\/maps(\/|$)/i.test(u.pathname));
  const isLongHost = (u) => /^(www\.)?google\.com$/i.test(u.hostname) && /^\/maps(\/|$)/i.test(u.pathname);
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
  // Steg i omdirigeringen som er lov å følge: korte lenker og google.com/maps (ikke andre Google-sider)
  function hopAllowed(url) {
    const u = parse(url);
    return !!u && (isShortHost(u) || isLongHost(u));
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
  // Tar bort gamle ferdige/feilede oppføringer. Nye ligger alltid igjen til Action har sett dem.
  function prune(doc, nowMs) {
    const now = nowMs == null ? Date.now() : nowMs;
    const keep = list(doc).filter((e) => e && (e.status === 'ny' || !(now - Date.parse(e.behandlet || e.opprettet) > KEEP_DAYS * 864e5)));
    while (keep.length > MAX) {
      const i = keep.findIndex((e) => e.status !== 'ny');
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
      if (e.status === 'ny' && Date.now() - Date.parse(e.opprettet) > 864e5) warnings.push(`${w}: har stått som «ny» i over et døgn. Kjør workflowen «Lenker» på nytt.`);
    });
    if (doc.lenker.length > MAX) warnings.push(`data/lenker.json har ${doc.lenker.length} oppføringer (rydd: maks ${MAX}).`);
    return { errors, warnings };
  }

  // ---------- Svar i appen ----------
  const TYPE_NAME = { restaurant: 'restaurant', kafe: 'kafé', bar: 'bar', marked: 'marked', aktivitet: 'aktivitet', annet: 'annet' };
  // Teksten i Spør når Action er ferdig. Gir { ok, text }.
  function resultText(e) {
    if (!e) return { ok: false, text: '' };
    if (e.status === 'ferdig') {
      const bits = [e.by, TYPE_NAME[e.type] || ''].filter(Boolean).join(', ');
      const what = `${e.navn || 'Stedet'}${bits ? ` (${bits})` : ''}`;
      return { ok: true, text: e.fantes ? `${what} står allerede i planen. Se under Idéer.` : `Lagt inn: ${what}. Se under Idéer.` };
    }
    if (e.status === 'feil') {
      return { ok: false, text: `Fikk ikke lagt inn stedet fra lenken: ${e.melding || 'ukjent feil'}\n\nSkriv heller navnet på stedet og byen (f.eks. «Legg inn Pepe’s Fish Tacos i Puerto Escondido som idé»), eller lim inn den lange lenken (google.com/maps/place/…).` };
    }
    return { ok: false, text: '' };
  }

  return { PATH, KEEP_DAYS, MAX, STATUSES, TYPES, allowed, isShort, clean, hopAllowed, hints, empty, list, prune, newId, add, finish, find, check, resultText };
});
