#!/usr/bin/env node
// Enkle tester for valideringen, prislogikken og idéene fra appen. Kjør: node scripts/test.js
'use strict';
const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');
const core = require(path.join(__dirname, '..', 'js', 'core.js'));
const gh = require(path.join(__dirname, '..', 'js', 'github.js'));
const ag = require(path.join(__dirname, '..', 'js', 'agent.js'));

const plan = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'plan.json'), 'utf8'));
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mexico-tur-test-'));
let n = 0;

// Kjører validate.js på en kopi av planen der én avtale har fått en annen cost
function validateWithCost(cost) {
  const p = JSON.parse(JSON.stringify(plan));
  const it = p.items.find((x) => x.type === 'hotell');
  it.cost = cost;
  const f = path.join(dir, `plan-${++n}.json`);
  fs.writeFileSync(f, JSON.stringify(p, null, 2) + '\n');
  const r = spawnSync(process.execPath, [path.join(__dirname, 'validate.js'), f], { encoding: 'utf8' });
  return { code: r.status, out: r.stdout + r.stderr };
}

function validateText(text) {
  const f = path.join(dir, `plan-${++n}.json`);
  fs.writeFileSync(f, text);
  const r = spawnSync(process.execPath, [path.join(__dirname, 'validate.js'), f], { encoding: 'utf8' });
  return { code: r.status, out: r.stdout + r.stderr };
}
// Et søketreff fra Nominatim (forkortet), med telefon i taggene som ikke skal tas med
const OSM = {
  lat: '19.3551412', lon: '-99.1623564', category: 'tourism', type: 'museum', addresstype: 'tourism', name: 'Museo "Frida Kahlo"',
  display_name: 'Museo "Frida Kahlo", 247, Calle Ignacio Allende, Colonia Del Carmen, Coyoacán, Ciudad de México, 04100, México',
  address: { tourism: 'Museo "Frida Kahlo"', house_number: '247', road: 'Calle Ignacio Allende', neighbourhood: 'Colonia Del Carmen', suburb: 'Coyoacán', city: 'Ciudad de México', postcode: '04100', country: 'México' },
  extratags: { url: 'http://www.museofridakahlo.org.mx/', phone: '+52 55 55545999', wikidata: 'Q2663377', wikipedia: 'es:Museo Frida Kahlo', opening_hours: 'Tu, Th-Su 10:00-17:45; We 11:00-17:45' },
};
const idea = (o) => core.makeAppItem({ id: 'ide-test', type: 'aktivitet', title: 'Test', place: 'Calle 1, Oaxaca', lat: 17.06, lng: -96.72, url: '', note: '', ...o });

const tests = {
  'fritekst i cost gir advarsel, ikke krasj': () => {
    for (const c of ['170 000 EuroBonus-poeng + 2 400 kr i skatter', 'US$ 425,50 for to (212,75 per person), betalt', 'Betalt']) {
      const r = validateWithCost(c);
      assert.strictEqual(r.code, 0, r.out);
      assert.match(r.out, /«cost» er fritekst/);
      assert.doesNotMatch(r.out, /TypeError/);
    }
  },
  'strukturert cost, også delvis betalt, er gyldig': () => {
    assert.strictEqual(validateWithCost({ amount: 67268, currency: 'MXN', paid: false, paidAmount: 33634, note: '' }).code, 0);
    assert.strictEqual(validateWithCost({ amount: null, currency: '', paid: true, note: '170 000 EuroBonus-poeng' }).code, 0);
  },
  'ugyldig cost gir feil': () => {
    assert.strictEqual(validateWithCost({ amount: '12', currency: 'MXN', paid: false, note: '' }).code, 1);
    assert.strictEqual(validateWithCost({ amount: 12, currency: 'XYZ', paid: false, note: '' }).code, 1);
    assert.strictEqual(validateWithCost({ amount: 10, currency: 'MXN', paid: false, paidAmount: 20, note: '' }).code, 1);
  },
  'fritekst tolkes der det går': () => {
    assert.deepStrictEqual(core.normalizeCost('MXN 7 100, betalt'), { amount: 7100, currency: 'MXN', paid: true, paidAmount: null, note: '', text: '' });
    const c = core.normalizeCost('MXN 67 268. Betalt 33 634 på forhånd, 33 634 gjenstår');
    assert.strictEqual(c.amount, 67268);
    assert.strictEqual(c.paid, false);
    assert.strictEqual(core.normalizeCost('gratis').text, 'gratis');
    assert.strictEqual(core.normalizeCost(''), null);
  },
  'idé fra et søketreff: felt, https og ingen telefon': () => {
    const i = core.ideaFromOsm(OSM);
    assert.strictEqual(i.title, 'Museo "Frida Kahlo"');
    assert.strictEqual(i.type, 'aktivitet');
    assert.strictEqual(i.place, 'Calle Ignacio Allende 247, Colonia Del Carmen, 04100 Ciudad de México');
    assert.strictEqual(i.url, 'https://www.museofridakahlo.org.mx/');
    assert.match(i.note, /^Museum\. Åpent: tir, tor–søn 10:00–17:45; ons 11:00–17:45\.$/);
    assert.strictEqual(i.wikidata, 'Q2663377');
    assert.doesNotMatch(JSON.stringify(i), /55545999/);
    assert.strictEqual(core.typeFromOsm({ category: 'amenity', type: 'restaurant' }), 'restaurant');
    assert.strictEqual(core.typeFromOsm({ category: 'amenity', type: 'cafe' }), 'kafe');
    assert.strictEqual(core.typeFromOsm({ category: 'amenity', type: 'pub' }), 'bar');
    assert.strictEqual(core.typeFromOsm({ category: 'amenity', type: 'marketplace' }), 'marked');
    assert.strictEqual(core.typeFromOsm({ category: 'shop', type: 'craft' }), 'marked');
    assert.strictEqual(core.typeFromOsm({ category: 'tourism', type: 'museum' }), 'aktivitet');
    assert.ok(core.osmRank({ category: 'amenity', type: 'parking' }) > core.osmRank({ category: 'tourism', type: 'viewpoint' }));
  },
  'stabil id og riktig feltrekkefølge': () => {
    assert.strictEqual(core.newId('Hierve el Agua!', plan), 'ide-hierve-el-agua');
    assert.strictEqual(core.newId('Café Ñandú', { items: [{ id: 'ide-cafe-nandu' }] }), 'ide-cafe-nandu-2');
    assert.strictEqual(core.newId('Smørbrød på Ærø', { items: [] }), 'ide-smorbrod-pa-aero');
    assert.deepStrictEqual(Object.keys(idea()), ['id', 'type', 'status', 'title', 'date', 'time', 'end', 'endTime', 'place', 'lat', 'lng', 'ref', 'url', 'cost', 'note']);
    assert.strictEqual(idea().status, 'ide');
    assert.strictEqual(idea({ date: '2027-02-26', time: '11:00' }).status, 'planlagt');
    assert.strictEqual(idea({ lat: 17.0612345678 }).lat, 17.06123);
  },
  'sjekken i appen stopper ugyldige idéer': () => {
    assert.deepStrictEqual(core.checkAppItem(idea(), plan), []);
    for (const t of ['restaurant', 'kafe', 'bar', 'marked', 'aktivitet', 'annet']) assert.deepStrictEqual(core.checkAppItem({ ...idea(), type: t }, plan), [], t);
    const bad = (o) => core.checkAppItem({ ...idea(), ...o }, plan);
    assert.ok(bad({ title: ' ' }).length);
    assert.ok(bad({ type: 'hotell' }).length);
    assert.ok(bad({ status: 'booket' }).length);
    assert.ok(bad({ url: 'javascript:alert(1)' }).length);
    assert.ok(bad({ url: 'http://x.no' }).length);
    assert.ok(bad({ note: 'Ring +52 55 5554 5999' }).length);
    assert.ok(bad({ note: 'skriv til noen@eksempel.no' }).length);
    assert.ok(bad({ lat: 59.9, lng: 10.7 }).length, 'utenfor Mexico');
    assert.ok(bad({ lat: 17.06, lng: null }).length);
    assert.ok(bad({ date: '2027-02-26' }).length, 'idé med dato');
    assert.ok(bad({ status: 'planlagt', date: '' }).length);
    assert.ok(bad({ status: 'planlagt', date: '2027-04-01' }).length, 'utenfor turen');
    assert.ok(bad({ status: 'planlagt', date: '2027-02-26', time: '14:00', endTime: '13:00' }).length);
    assert.ok(bad({ status: 'planlagt', date: '2027-02-26', time: '25:00' }).length);
    assert.ok(bad({ extra: 1 }).length);
    assert.deepStrictEqual(bad({ status: 'planlagt', date: '2027-02-26', time: '11:00', endTime: '13:00' }), []);
  },
  'endringer fra appen gir en gyldig plan, og bookinger kan ikke endres': () => {
    let p = core.applyOp(plan, { kind: 'upsert', item: idea({ id: 'ide-a', title: 'A' }) });
    p = core.applyOp(p, { kind: 'upsert', item: idea({ id: 'ide-b', title: 'B', date: '2027-02-26', time: '11:00', endTime: '12:00' }) });
    assert.strictEqual(p.items[p.items.length - 1].id, 'ide-a', 'idéer uten dato sist');
    assert.ok(core.TYPE_KEYS.includes('kafe') && core.TYPES_PL.marked === 'Markeder');
    const iB = p.items.findIndex((x) => x.id === 'ide-b');
    assert.ok(p.items[iB - 1].date <= '2027-02-26' && (!p.items[iB + 1].date || p.items[iB + 1].date >= '2027-02-26'), 'planlagt omtrent kronologisk');
    p = core.applyOp(p, { kind: 'upsert', item: idea({ id: 'ide-kafe', title: 'Kafé', type: 'kafe' }) });
    p = core.applyOp(p, { kind: 'upsert', item: idea({ id: 'ide-bar', title: 'Bar', type: 'bar', date: '2027-02-27', time: '22:30' }) });
    let r = validateText(core.planText(p));
    assert.strictEqual(r.code, 0, r.out);
    assert.doesNotMatch(r.out, /format/);
    assert.match(r.out, /oppføringer/);
    p = core.applyOp(p, { kind: 'upsert', item: idea({ id: 'ide-b', title: 'B2' }) });
    assert.strictEqual(p.items.find((x) => x.id === 'ide-b').status, 'ide');
    p = core.applyOp(p, { kind: 'delete', id: 'ide-a' });
    assert.ok(!p.items.some((x) => x.id === 'ide-a'));
    r = validateText(core.planText(p));
    assert.strictEqual(r.code, 0, r.out);
    assert.throws(() => core.applyOp(plan, { kind: 'delete', id: 'fly-am26' }), /booking/);
    assert.throws(() => core.applyOp(plan, { kind: 'upsert', item: { ...idea(), id: 'hotell-casa-luciana' } }), /booking/);
    assert.throws(() => core.applyOp(plan, { kind: 'upsert', item: idea({ title: '' }) }));
    // Idé som en oppgave peker på, kan ikke slettes (validate.js ville feilet på «about»)
    const withTask = JSON.parse(JSON.stringify(p));
    withTask.items.push({ id: 'oppg-x', type: 'oppgave', status: 'aktiv', title: 'X', date: '', time: '', end: '', endTime: '', place: '', lat: null, lng: null, ref: '', url: '', cost: '', note: '', about: 'ide-b' });
    assert.throws(() => core.applyOp(withTask, { kind: 'delete', id: 'ide-b' }), /huskelista/);
  },
  '«planlagt» uten dato er feil i validate.js, og planlagt regnes med i etappene': () => {
    const p = JSON.parse(JSON.stringify(plan));
    p.items.push({ ...idea(), status: 'planlagt' });
    assert.strictEqual(validateText(core.planText(p)).code, 1);
    const q = core.applyOp(plan, { kind: 'upsert', item: idea({ id: 'ide-c', date: '2027-02-28', time: '17:00', lat: 17.0617, lng: -96.7253 }) });
    const m = core.build(q, JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'airports.json'), 'utf8')));
    assert.ok(m.legFor('ide-c'), 'etappe til planlagt avtale');
  },
  'GitHub: base64 med æøå, og ny forsøk ved konflikt': async () => {
    const text = core.planText(plan) + 'æøå ñ – «»';
    assert.strictEqual(gh.b64decode(gh.b64encode(text)), text);
    assert.ok(gh.looksLikeToken('github_pat_11ABCDEFG0123456789_abcdefghijklmnopqrstuvwxyz'));
    assert.ok(!gh.looksLikeToken('hei'));
    let remote = core.planText(plan), sha = 's1', puts = 0, conflict = true;
    const calls = [];
    const fakeFetch = async (url, init) => {
      calls.push({ url, auth: init.headers.Authorization, method: init.method || 'GET' });
      const json = (status, body) => ({ ok: status < 300, status, json: async () => body });
      if (!init.method) return json(200, { sha, content: gh.b64encode(remote) });
      const body = JSON.parse(init.body);
      if (conflict) { conflict = false; sha = 's2'; remote = remote.replace('"Mexico 2027"', '"Mexico 2027"'); return json(409, {}); }
      if (body.sha !== sha) return json(409, {});
      remote = gh.b64decode(body.content); sha = 's3'; puts++;
      assert.strictEqual(body.branch, 'main');
      return json(200, { content: { sha }, commit: { sha: 'c1' } });
    };
    const res = await gh.save('github_pat_test', (p) => core.applyOp(p, { kind: 'upsert', item: idea({ id: 'ide-z' }) }), 'Idé: legg til «Test»', { fetch: fakeFetch, retryDelay: 0 });
    assert.strictEqual(puts, 1);
    assert.ok(res.plan.items.some((x) => x.id === 'ide-z'));
    assert.ok(calls.every((c) => c.url.startsWith('https://api.github.com/repos/B1Lars1/mexico-tur/contents/data/plan.json') && !c.url.includes('github_pat')));
    assert.ok(calls.every((c) => c.auth === 'Bearer github_pat_test'));
    // Feil nøkkel: pen feilmelding uten nøkkelen
    await assert.rejects(gh.save('github_pat_feil', (p) => p, 'x', { fetch: async () => ({ ok: false, status: 401, json: async () => ({}) }) }), (e) => /godtok ikke nøkkelen/.test(e.message) && !e.message.includes('github_pat'));
  },
  'Photon: forslag gjøres om til samme form som Nominatim': () => {
    const feat = (o, c) => ({ type: 'Feature', geometry: { type: 'Point', coordinates: c || [-99.16245, 19.35517] }, properties: { osm_type: 'W', osm_id: 26318745, osm_key: 'tourism', osm_value: 'museum', type: 'house', name: 'Museo Frida Kahlo', street: 'Londres', housenumber: '247', postcode: '04100', district: 'Del Carmen', city: 'Ciudad de México', state: 'Ciudad de México', country: 'México', countrycode: 'MX', ...o } });
    const json = { type: 'FeatureCollection', features: [
      feat({ osm_key: 'amenity', osm_value: 'parking', name: 'Estacionamiento', osm_id: 1, osm_type: 'N' }, [-99.163, 19.356]),
      feat({}),
      feat({}), // dublett
      feat({ osm_type: 'N', osm_id: 2, name: 'Frida', countrycode: 'US', osm_key: 'amenity', osm_value: 'cafe' }, [-118.2, 34.05]), // utenfor Mexico
      feat({ osm_type: 'N', osm_id: 3, osm_key: 'amenity', osm_value: 'cafe', name: 'Café Frida' }, [-96.72, 17.06]),
    ] };
    const near = { lat: 19.41, lng: -99.17 };
    const list = core.photonResults(json, near);
    assert.deepStrictEqual(list.map((x) => x.r.name), ['Museo Frida Kahlo', 'Café Frida', 'Estacionamiento']);
    const r = list[0].r;
    assert.strictEqual(core.osmName(r), 'Museo Frida Kahlo');
    assert.strictEqual(core.osmPlace(r), 'Londres 247, Del Carmen, 04100 Ciudad de México');
    assert.strictEqual(core.typeFromOsm(r), 'aktivitet');
    assert.strictEqual(core.typeFromOsm(list[1].r), 'kafe');
    assert.strictEqual(core.osmLookupId(r), 'W26318745');
    const i = core.ideaFromOsm(r);
    assert.strictEqual(i.lat, 19.35517); assert.strictEqual(i.lng, -99.16245); assert.strictEqual(i.note, 'Museum.');
    assert.ok(list[0].km > 5 && list[0].km < 8);
    const u = new URL(core.photonUrl('Frida Carlo', near, 10));
    assert.strictEqual(u.host, 'photon.komoot.io');
    assert.strictEqual(u.searchParams.get('q'), 'Frida Carlo');
    assert.strictEqual(u.searchParams.get('bbox'), '-118.6,14.3,-86.5,32.8');
    assert.strictEqual(u.searchParams.get('lat'), '19.4100');
    assert.ok(!new URL(core.photonUrl('x')).searchParams.has('lat'));
    assert.deepStrictEqual(core.photonResults({}, null), []);
    assert.deepStrictEqual(core.photonResults({ features: [{ properties: {} }] }, null), []);
  },
  'forslag fra planen tåler skrivefeil': () => {
    const items = [
      { id: 'a', type: 'aktivitet', title: 'Museo Frida Kahlo', place: 'Londres 247' },
      { id: 'b', type: 'restaurant', title: 'Middag på Pujol', place: 'Tennyson 133, Polanco' },
      { id: 'c', type: 'oppgave', title: 'Frida-billetter', place: '' },
    ];
    const ids = (q) => core.planMatches(items, q).map((it) => it.id);
    assert.deepStrictEqual(ids('frida carlo'), ['a']);
    assert.deepStrictEqual(ids('Frida'), ['a']);
    assert.deepStrictEqual(ids('pujol'), ['b']);
    assert.deepStrictEqual(ids('polanco'), ['b']);
    assert.deepStrictEqual(ids('cafe'), []);
    assert.deepStrictEqual(ids('f'), []);
    assert.ok(core.planMatches(plan.items, 'frida kahlo').length >= 0);
  },
  'Spør: forslag fra agenten følger reglene for idéer': () => {
    const places = new Map([['s1', { title: 'Café de Olla', type: 'kafe', place: 'Alcalá 100, Oaxaca de Juárez', lat: 17.063214, lng: -96.724123, url: '', note: 'Kafé.' }]]);
    // Ny planlagt avtale fra et søketreff: koordinatene kommer fra søket, ikke modellen
    let p = ag.buildProposal({ handling: 'legg_til', sted_id: 's1', dato: '2027-03-01', tid: '09:00', sluttid: '10:00', notat: 'Frokost.' }, plan, places);
    assert.ok(!p.error, p.error);
    assert.strictEqual(p.item.status, 'planlagt'); assert.strictEqual(p.item.type, 'kafe');
    assert.strictEqual(p.item.lat, 17.06321); assert.strictEqual(p.item.id, 'ide-cafe-de-olla');
    assert.deepStrictEqual(core.checkAppItem(p.item, plan), []);
    assert.match(ag.commitMessage(p), /^Idé: legg til «Café de Olla» 2027-03-01$/);
    assert.ok(p.rows.some((r) => r.key === 'pos' && r.after === 'På kartet'));
    // Idé uten sted: ikke på kartet
    p = ag.buildProposal({ handling: 'legg_til', tittel: 'Mezcal-smaking', type: 'bar' }, plan, places);
    assert.ok(!p.error && p.item.status === 'ide' && p.item.lat === null);
    // Ukjent sted_id, feil type, dato utenfor turen, tid uten dato, telefonnummer
    assert.match(ag.buildProposal({ handling: 'legg_til', tittel: 'X', sted_id: 's9' }, plan, places).error, /Ukjent sted_id/);
    assert.match(ag.buildProposal({ handling: 'legg_til', tittel: 'X', type: 'hotell' }, plan, places).error, /Typen må være/);
    assert.match(ag.buildProposal({ handling: 'legg_til', tittel: 'X', dato: '2027-04-01' }, plan, places).error, /innenfor turen|i turen/);
    assert.match(ag.buildProposal({ handling: 'legg_til', tittel: 'X', tid: '10:00' }, plan, places).error, /Sett dato/);
    assert.match(ag.buildProposal({ handling: 'legg_til', tittel: 'X', notat: 'Ring +52 951 123 4567' }, plan, places).error, /telefonnummeret/);
    assert.match(ag.buildProposal({ handling: 'flytt' }, plan, places).error, /Ukjent handling/);
    // Fly, hotell, bookinger og oppgaver kan bare leses
    for (const id of ['hotell-casa-joseph', 'fly-am26', 'lunsj-alfonsina-0228', 'frist-pujol']) {
      assert.match(ag.buildProposal({ handling: 'endre', id, notat: 'x' }, plan, places).error, /kan bare leses/, id);
      assert.match(ag.buildProposal({ handling: 'slett', id }, plan, places).error, /kan bare leses/, id);
    }
    assert.match(ag.buildProposal({ handling: 'endre', id: 'finnes-ikke' }, plan, places).error, /Fant ingen/);
    // Planlegge en idé, og flytte den tilbake: id og andre felt beholdes
    const p2 = JSON.parse(JSON.stringify(plan));
    p2.items.push(idea({ id: 'ide-a', note: 'Behold meg', url: 'https://example.com/' }));
    p = ag.buildProposal({ handling: 'endre', id: 'ide-a', dato: '2027-02-26', tid: '15:00' }, p2, places);
    assert.ok(!p.error, p.error);
    assert.strictEqual(p.item.id, 'ide-a'); assert.strictEqual(p.item.status, 'planlagt'); assert.strictEqual(p.item.note, 'Behold meg');
    assert.match(ag.commitMessage(p), /legg «Test» i tidslinjen 2027-02-26/);
    const p3 = core.applyOp(p2, p.op);
    p = ag.buildProposal({ handling: 'endre', id: 'ide-a', dato: '' }, p3, places);
    assert.ok(!p.error && p.item.status === 'ide' && p.item.time === '');
    assert.match(ag.commitMessage(p), /tilbake til idélista/);
    assert.match(ag.buildProposal({ handling: 'endre', id: 'ide-a' }, p2, places).error, /endrer ingenting/);
    // Lenke uten https
    p = ag.buildProposal({ handling: 'endre', id: 'ide-a', lenke: 'http://cafe.mx' }, p2, places);
    assert.strictEqual(p.item.url, 'https://cafe.mx');
    // Slett: nektes hvis en oppgave peker på idéen
    assert.ok(!ag.buildProposal({ handling: 'slett', id: 'ide-a' }, p2, places).error);
    p2.items.push({ id: 'oppg', type: 'oppgave', status: 'aktiv', title: 'Kjøp billetter', date: '2027-02-25', time: '', end: '', endTime: '', place: '', lat: null, lng: null, ref: '', url: '', cost: '', note: '', about: 'ide-a' });
    assert.match(ag.buildProposal({ handling: 'slett', id: 'ide-a' }, p2, places).error, /Kjøp billetter/);
  },
  'Spør: historikk, forespørsel, kostnad og feil': async () => {
    const u = (t) => ({ role: 'user', content: [{ type: 'text', text: t }] });
    const a = (t) => ({ role: 'assistant', content: [{ type: 'thinking', thinking: '', signature: 's' }, { type: 'text', text: t }] });
    const tu = { role: 'assistant', content: [{ type: 'tool_use', id: 't1', name: 'sok_sted', input: {} }] };
    const tr = { role: 'user', content: [{ type: 'tool_result', tool_use_id: 't1', content: 'x' }] };
    const long = [];
    for (let i = 0; i < 8; i++) long.push(u(`q${i}`), a(`a${i}`));
    long.push(u('q8'), tu, tr, a('a8'), u('ny'));
    const h = ag.prepareHistory(long, 10);
    assert.ok(h.length <= 10 && ag.isPlainUser(h[0]) && h[h.length - 1].content[0].text === 'ny');
    assert.ok(!JSON.stringify(h).includes('"thinking"'));
    // Starter aldri på et verktøysvar, og tar med hele siste runde selv om den er lang
    const h2 = ag.prepareHistory([u('q'), tu, tr, tu, tr, tu, tr, tu, tr, tu, tr, a('x'), u('ny')], 4);
    assert.strictEqual(h2[0].content[0].text, 'ny');
    const req = ag.buildRequest({ model: 'rask', plan, messages: h });
    assert.strictEqual(req.model, 'claude-haiku-5-5');
    assert.ok(!('temperature' in req) && !('thinking' in req));
    assert.ok(req.system[1].cache_control && !req.system[0].cache_control);
    assert.ok(req.messages[req.messages.length - 1].content.slice(-1)[0].cache_control);
    assert.ok(!h[h.length - 1].content[0].cache_control, 'historikken endres ikke');
    assert.ok(!/"lat":null|"ref":""/.test(req.system[1].text));
    assert.strictEqual(ag.buildRequest({ model: 'grundig', plan, messages: h }).model, 'claude-sonnet-5-5');
    // Kostnad: Haiku 5.5 med bufret plan
    const usd = ag.costUSD({ input_tokens: 100, cache_read_input_tokens: 5000, cache_creation_input_tokens: 0, output_tokens: 300 }, 'rask');
    assert.ok(Math.abs(usd - (100 * 0.1 + 5000 * 0.01 + 300 * 0.5) / 1e6) < 1e-12);
    assert.strictEqual(ag.fmtCost(0.0021, 10), '2,1 øre');
    assert.strictEqual(ag.fmtCost(0.25, 10), '2,50 kr');
    // Kall: riktige headere, nøkkelen bare i x-api-key, feil på norsk uten nøkkelen
    const key = 'sk-ant-api03-' + 'k'.repeat(40);
    assert.ok(ag.looksLikeKey(key) && !ag.looksLikeKey('github_pat_x'));
    let seen;
    const ok = await ag.ask(key, req, { fetch: async (url, init) => { seen = { url, init }; return { ok: true, status: 200, json: async () => ({ content: [{ type: 'text', text: 'Hei' }], stop_reason: 'end_turn', usage: {} }) }; } });
    assert.strictEqual(ag.textOf(ok), 'Hei');
    assert.strictEqual(seen.url, 'https://api.anthropic.com/v1/messages');
    assert.strictEqual(seen.init.headers['x-api-key'], key);
    assert.strictEqual(seen.init.headers['anthropic-dangerous-direct-browser-access'], 'true');
    assert.ok(seen.init.headers['anthropic-version']);
    const fail = (status, error) => async () => ({ ok: false, status, json: async () => ({ type: 'error', error }) });
    const cases = [
      [401, { type: 'authentication_error', message: 'invalid x-api-key' }, /godtok ikke/],
      [400, { type: 'invalid_request_error', message: 'Your credit balance is too low' }, /tomt for kreditt/],
      [402, { type: 'billing_error', message: '' }, /tomt for kreditt/],
      [429, { type: 'rate_limit_error', message: '' }, /For mange/],
      [529, { type: 'overloaded_error', message: 'Overloaded' }, /overbelastet/],
      [500, { type: 'api_error', message: '' }, /feil \(500\)/],
    ];
    for (const [st, er, re] of cases) await assert.rejects(ag.ask(key, req, { fetch: fail(st, er) }), (e) => re.test(e.message) && !e.message.includes(key));
    await assert.rejects(ag.ask(key, req, { fetch: async () => { throw new TypeError('Failed to fetch'); } }), /Er du på nett/);
    await ag.checkKey(key, { fetch: async (url) => { seen = url; return { ok: true, status: 200, json: async () => ({ input_tokens: 3 }) }; } });
    assert.strictEqual(seen, 'https://api.anthropic.com/v1/messages/count_tokens');
    // Søketreff til modellen: id-er og ingen koordinater
    const pr = ag.placeResults([{ title: 'A', type: 'kafe', place: 'Gate 1', lat: 17, lng: -96, url: '', note: '' }], 3);
    assert.strictEqual(pr.places[0][0], 's3');
    assert.ok(!/"lat"|17/.test(pr.text) && /"sted_id":"s3"/.test(pr.text));
  },
  'planen i repoet er gyldig': () => {
    const r = spawnSync(process.execPath, [path.join(__dirname, 'validate.js')], { encoding: 'utf8' });
    assert.strictEqual(r.status, 0, r.stdout + r.stderr);
  },
};

(async () => {
  let failed = 0;
  for (const [name, fn] of Object.entries(tests)) {
    try { await fn(); console.log(`ok   ${name}`); } catch (e) { failed++; console.log(`FEIL ${name}\n${e.message}`); }
  }
  fs.rmSync(dir, { recursive: true, force: true });
  if (failed) { console.log(`${failed} test(er) feilet`); process.exit(1); }
  console.log('Alle tester OK');
})();
