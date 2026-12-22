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
    // Tid uten dato: blir en idé uten tid (ikke avvist), og modellen får vite hvorfor
    p = ag.buildProposal({ handling: 'legg_til', tittel: 'X', tid: '10:00' }, plan, places);
    assert.ok(!p.error && p.item.status === 'ide' && p.item.time === '' && /idé ikke har tid/.test(p.remarks.join(' ')));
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
  'Spør: «legg inn X som idé» uten dato går alltid gjennom': () => {
    const places = new Map();
    const ok = (inp) => { const p = ag.buildProposal({ handling: 'legg_til', tittel: "Pepe's Fish Tacos", type: 'restaurant', ...inp }, plan, places); assert.ok(!p.error, `${JSON.stringify(inp)}: ${p.error}`); assert.strictEqual(p.item.status, 'ide'); assert.strictEqual(p.item.date, ''); assert.deepStrictEqual(core.checkAppItem(p.item, plan), []); return p; };
    // Slik små modeller gjerne fyller ut «tomme» felt (feilen Ben fikk: «krever dato»)
    for (const v of ['', '""', "''", 'null', 'ingen', 'idé', 'ide', '-', 'none', ' ']) ok({ dato: v, tid: v, sluttid: v });
    ok({}); ok({ dato: null, tid: null }); ok({ status: 'ide' }); ok({ status: 'idé' }); ok({ status: '' });
    // status ide vinner over en dato
    let p = ok({ status: 'ide', dato: '2027-03-01', tid: '12:00' });
    assert.match(p.remarks.join(' '), /idé ikke har dato/);
    assert.strictEqual(p.title, "Pepe's Fish Tacos");
    assert.match(ag.commitMessage(p), /^Idé: legg til «Pepe's Fish Tacos»$/);
    // Presise feil (hva som er galt og hvordan det rettes)
    assert.match(ag.buildProposal({ handling: 'legg_til', tittel: 'X', status: 'planlagt' }, plan, places).error, /krever dato.*status "ide"/);
    assert.match(ag.buildProposal({ handling: 'legg_til', tittel: 'X', dato: 'fredag' }, plan, places).error, /YYYY-MM-DD.*status "ide"/);
    assert.match(ag.buildProposal({ handling: 'legg_til', tittel: 'X', dato: '2027-04-01' }, plan, places).error, /status "ide"/);
    assert.match(ag.buildProposal({ handling: 'legg_til', tittel: 'X', status: 'booket' }, plan, places).error, /status må være/);
    assert.match(ag.buildProposal({ handling: 'legg_til', type: 'restaurant' }, plan, places).error, /mangler «tittel».*Ikke finn på/);
    // Planlagt med dato virker fortsatt
    p = ag.buildProposal({ handling: 'legg_til', tittel: 'X', status: 'planlagt', dato: '2027-03-01', tid: '19:00' }, plan, places);
    assert.ok(!p.error && p.item.status === 'planlagt' && p.item.time === '19:00');
    // Endre: status ide flytter tilbake til idélista
    const p2 = JSON.parse(JSON.stringify(plan));
    p2.items.push(idea({ id: 'ide-b', status: 'planlagt', date: '2027-03-01', time: '10:00' }));
    p = ag.buildProposal({ handling: 'endre', id: 'ide-b', status: 'ide' }, p2, places);
    assert.ok(!p.error && p.item.status === 'ide' && p.item.date === '' && p.item.time === '', p.error);
    // Verktøyet og reglene sier det tydelig
    const props = ag.TOOLS.find((t) => t.name === 'foresla_endring').input_schema.properties;
    assert.deepStrictEqual(props.status.enum, ['ide', 'planlagt']);
    assert.ok(!/""/.test(props.dato.description), 'ingen «""» i beskrivelsen (modellen skrev det inn bokstavelig)');
    assert.match(ag.RULES, /status "ide" og uten dato/);
    assert.match(ag.RULES, /Si aldri at en idé krever dato/);
    assert.match(ag.RULES, /Finn aldri på et navn/);
  },
  'Spør: Google Maps-lenker leses av appen': () => {
    const bello = 'https://www.google.com/maps/place/Bello+Puerto+(Cocina+De+Mar)/@15.8622153,-97.0724181,869m/data=!3m1!1e3!4m6!3m5!1s0x85b8f1:0x7a9c!8m2!3d15.8622917!4d-97.0708218!16s%2Fg%2F11y3';
    const glou = 'https://www.google.com/maps/place/Glou+Glou/@15.8301,-97.0425,17z/data=!4m6!3m5!1s0x85b8:0x1!8m2!3d15.8304659!4d-97.0419811!16s';
    let l = ag.mapsLinks(`Legg inn denne som idé: ${bello}.`);
    assert.strictEqual(l.length, 1);
    assert.deepStrictEqual([l[0].name, l[0].lat, l[0].lng, l[0].mexico, l[0].short, l[0].center], ['Bello Puerto (Cocina De Mar)', 15.8622917, -97.0708218, true, false, false]);
    assert.ok(l[0].url.endsWith('16s%2Fg%2F11y3'), 'punktum etter lenken er ikke med');
    l = ag.mapsLinks(glou);
    assert.deepStrictEqual([l[0].name, l[0].lat, l[0].lng], ['Glou Glou', 15.8304659, -97.0419811]);
    // Andre former
    const one = (u) => ag.parseMapsUrl(u);
    assert.deepStrictEqual([one('https://www.google.com/maps/search/?api=1&query=15.8304659,-97.0419811').lat, one('https://www.google.com/maps/search/?api=1&query=15.8304659,-97.0419811').name], [15.8304659, '']);
    assert.strictEqual(one('https://www.google.com/maps/search/?api=1&query=Pepe%27s+Fish+Tacos+Puerto+Escondido').name, "Pepe's Fish Tacos Puerto Escondido");
    assert.deepStrictEqual([one('https://maps.google.com/?q=15.86,-97.07').lat, one('https://maps.google.com/?q=15.86,-97.07').lng], [15.86, -97.07]);
    assert.deepStrictEqual([one('https://www.google.com/maps?q=17.0654,-96.7237').lat], [17.0654]);
    let x = one('https://www.google.com/maps/place/Casa+Oaxaca/@17.0654,-96.7237,17z');
    assert.deepStrictEqual([x.name, x.lat, x.center], ['Casa Oaxaca', 17.0654, true]);
    x = one('https://www.google.com/maps/@15.8304659,-97.0419811,17z');
    assert.deepStrictEqual([x.name, x.lat, x.lng, x.mexico], ['', 15.8304659, -97.0419811, true]);
    assert.ok(one('https://www.google.no/maps/place/X/@15.8,-97.0,17z').mexico);
    assert.strictEqual(one('https://www.google.com/maps/place/Oslo/@59.91,10.75,12z').mexico, false);
    assert.strictEqual(one('https://example.com/maps/place/X/@15.8,-97.0'), null);
    assert.strictEqual(one('https://www.google.com/search?q=tacos'), null);
    // Korte lenker
    for (const u of ['https://maps.app.goo.gl/Hj3ij3nfHSeUVBfe7?g_st=ic', 'https://goo.gl/maps/abc123']) assert.ok(one(u).short, u);
    assert.ok(ag.shortOnly(ag.mapsLinks('https://maps.app.goo.gl/Hj3ij3nfHSeUVBfe7?g_st=ic')));
    assert.ok(!ag.shortOnly(ag.mapsLinks(`https://maps.app.goo.gl/x ${bello}`)));
    assert.ok(!ag.shortOnly([]));
    assert.match(ag.SHORT_LINK_MSG, /kort Google Maps-lenke.*kan ikke åpnes herfra uten GitHub-nøkkel/);
    assert.match(ag.linkNote({ ...one('https://maps.app.goo.gl/Hj3ij3nfHSeUVBfe7?g_st=ic'), inbox: true }, ''), /appen henter stedet selv/);
    assert.match(ag.SHORT_LINK_MSG, /google\.com\/maps\/place/);
    // Beskjeden til modellen
    l = ag.mapsLinks(bello)[0];
    let note = ag.linkNote(l, 'gm1', { place: 'Av. Pérez Gasga, Puerto Escondido', type: 'restaurant' });
    assert.match(note, /sted_id gm1.*«Bello Puerto \(Cocina De Mar\)».*15\.862292, -97\.070822.*Pérez Gasga/);
    assert.match(note, /ikke søk/);
    note = ag.linkNote(one('https://www.google.com/maps/@15.8304659,-97.0419811,17z'), 'gm2');
    assert.match(note, /ikke navnet.*spør hva stedet heter.*Ikke gjett/);
    assert.match(ag.linkNote(one('https://www.google.com/maps/place/Oslo/@59.91,10.75,12z'), ''), /utenfor Mexico/);
    assert.match(ag.linkNote(one('https://maps.google.com/?q=Glou+Glou'), ''), /ingen koordinater.*sok_sted/);
    // Forslag fra lenken: tittel og koordinater fra lenken, ikke fra modellen
    const places = new Map([['gm1', { title: l.name, type: 'restaurant', place: 'Av. Pérez Gasga, Puerto Escondido', lat: l.lat, lng: l.lng, url: '', note: '', fromLink: true }]]);
    let p = ag.buildProposal({ handling: 'legg_til', sted_id: 'gm1', status: 'ide' }, plan, places);
    assert.ok(!p.error, p.error);
    assert.deepStrictEqual([p.item.title, p.item.lat, p.item.lng, p.item.status, p.item.type], ['Bello Puerto (Cocina De Mar)', 15.86229, -97.07082, 'ide', 'restaurant']);
    assert.deepStrictEqual(core.checkAppItem(p.item, plan), []);
    // Lenke uten navn: presis feil hvis modellen ikke har tittel
    places.set('gm2', { title: '', type: '', place: '', lat: 15.8304659, lng: -97.0419811, url: '', note: '', fromLink: true });
    assert.match(ag.buildProposal({ handling: 'legg_til', sted_id: 'gm2' }, plan, places).error, /Spør brukeren hva stedet heter/);
    p = ag.buildProposal({ handling: 'legg_til', sted_id: 'gm2', tittel: 'Glou Glou', type: 'bar' }, plan, places);
    assert.deepStrictEqual([p.item.title, p.item.lat, p.item.type], ['Glou Glou', 15.83047, 'bar']);
    // Søketreff nær lenken: koordinatene fra lenken vinner
    places.set('s1', { title: 'Bello Puerto', type: 'restaurant', place: 'Calle X, Puerto Escondido', lat: 15.8631, lng: -97.0712, url: '', note: '' });
    p = ag.buildProposal({ handling: 'legg_til', sted_id: 's1' }, plan, places);
    assert.deepStrictEqual([p.item.lat, p.item.lng, p.item.place], [15.86229, -97.07082, 'Calle X, Puerto Escondido']);
    // Treff langt unna en lenke beholder sine egne
    places.set('s2', { title: 'Café de Olla', type: 'kafe', place: 'Oaxaca', lat: 17.06321, lng: -96.72412, url: '', note: '' });
    assert.strictEqual(ag.buildProposal({ handling: 'legg_til', sted_id: 's2' }, plan, places).item.lat, 17.06321);
    assert.strictEqual(ag.guessType("Pepe's Fish Tacos"), 'restaurant');
    assert.strictEqual(ag.guessType('Café Nin'), 'kafe');
    assert.strictEqual(ag.guessType('Mezcalería In Situ'), 'bar');
  },
  'Spør: stedssøk i riktig by': () => {
    assert.ok(!('buildResolveRequest' in ag) && !('resolvedFromFetch' in ag), 'web_fetch-forsøket fra v39 er fjernet');
    // sok_sted: treff i planen, og «feil by» sies tydelig
    const pe = plan.items.find((it) => /Pepe/i.test(it.title));
    let r = ag.placeResults([], 1, { inPlan: pe ? [pe] : [], near: 'Puerto Escondido', far: [{ title: "Pepe's Tacos", place: 'Puerto Vallarta, Jalisco', km: 812.4 }] });
    assert.match(r.text, /Ingen treff i eller nær Puerto Escondido.*Pepe's Tacos.*Puerto Vallarta.*812 km.*feil sted|Ingen treff i eller nær Puerto Escondido.*feil sted.*Puerto Vallarta/s);
    assert.match(r.text, /address/);
    if (pe) assert.match(r.text, /Står allerede i planen/);
    r = ag.placeResults([], 1, { near: 'Oaxaca' });
    assert.match(r.text, /Ingen treff nær Oaxaca.*bydel address/);
    // Reglene: bydeler, riktig by, adresse via sok_sted, spør til slutt
    assert.match(ag.RULES, /Zicatela.*Jalatlaco.*Roma Norte/s);
    assert.match(ag.RULES, /ikke f\.eks\. Puerto Vallarta/);
    assert.match(ag.RULES, /sok_sted med adressen/);
    assert.match(ag.RULES, /spør om bydel eller en lang Google Maps-lenke/);
    assert.ok(ag.RULES.length < 8000, `RULES er ${ag.RULES.length} tegn`);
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
  'Spør: nettsøk – forespørsel, strømming, blokker, kostnad og historikk': async () => {
    const fk = require(path.join(__dirname, 'fake-claude.js'));
    const key = 'sk-ant-api03-' + 'x'.repeat(40);
    const u = (t) => ({ role: 'user', content: [{ type: 'text', text: t }] });
    // Forespørselen: nettsøket sist, bare blocked_domains, Mexico som sted, maks 5 søk, strømmet
    const req = ag.buildRequest({ model: 'rask', plan, messages: [u('kaffe i Roma Norte?')], web: true });
    const w = req.tools[req.tools.length - 1];
    assert.strictEqual(req.stream, true);
    assert.deepStrictEqual([w.type, w.name, w.max_uses], ['web_search_20250305', 'web_search', 5]);
    assert.ok(!('allowed_domains' in w) && w.blocked_domains.includes('tripadvisor.com') && w.blocked_domains.includes('tripadvisor.com.mx') && w.blocked_domains.includes('yelp.com'));
    assert.ok(w.blocked_domains.every((d) => /^[a-z0-9.-]+\.[a-z]{2,}$/.test(d) && !d.includes('*')), 'ingen jokertegn eller skjema');
    assert.strictEqual(new Set(w.blocked_domains).size, w.blocked_domains.length);
    assert.deepStrictEqual([w.user_location.type, w.user_location.country, w.user_location.timezone], ['approximate', 'MX', 'America/Mexico_City']);
    assert.deepStrictEqual(req.tools.slice(0, 2).map((t) => t.name), ['sok_sted', 'foresla_endring']);
    assert.ok(!ag.buildRequest({ model: 'rask', plan, messages: [u('x')], web: false }).tools.some((t) => t.name === 'web_search'));
    // Systemprompten: idéene først, så andre forslag; gode kilder; idéoversikt med Stines kommentarer
    assert.match(ag.RULES, /Fra idéene deres/);
    assert.match(ag.RULES, /Andre forslag/);
    assert.match(ag.RULES, /Tripadvisor/);
    assert.match(ag.RULES, /Michelin/);
    const sys = req.system.map((x) => x.text).join('\n');
    assert.match(sys, /IDÉENE per by/);
    assert.match(sys, /Stine: «/);
    assert.ok(req.system[req.system.length - 1].cache_control, 'planen og idéoversikten bufres');

    // Strømmet svar i ujevne biter (også midt i et flerbytetegn) blir nøyaktig likt det ferdige svaret
    const streamFetch = (msg, size) => async (url, init) => {
      const bytes = Buffer.from(fk.sseText(fk.sseEvents(msg)), 'utf8');
      let i = 0;
      return { ok: true, status: 200, headers: { get: (h) => (h.toLowerCase() === 'content-type' ? 'text/event-stream; charset=utf-8' : null) },
        body: { getReader: () => ({ read: async () => (i >= bytes.length ? { done: true } : { done: false, value: bytes.subarray(i, (i += size)) }) }) } };
    };
    for (const size of [7, 64, 100000]) {
      const seen = [];
      const res = await ag.ask(key, req, { fetch: streamFetch(fk.SEARCH_ANSWER, size), onEvent: (e) => seen.push(e) });
      assert.deepStrictEqual(res.content, fk.SEARCH_ANSWER.content, `bitstørrelse ${size}`);
      assert.strictEqual(res.stop_reason, 'end_turn');
      assert.deepStrictEqual(res.usage.server_tool_use, { web_search_requests: 1 });
      assert.ok(seen.some((e) => e.type === 'search' && e.query === 'mejor café de especialidad Roma Norte 2026'));
      assert.ok(seen.some((e) => e.type === 'searched' && e.results === 2 && !e.error));
    }
    // Tenkeblokker settes også riktig sammen
    const th = { stop_reason: 'end_turn', usage: { input_tokens: 1, output_tokens: 1 }, content: [{ type: 'thinking', thinking: 'hmm', signature: 'sig==' }, { type: 'text', text: 'Hei' }] };
    assert.deepStrictEqual((await ag.ask(key, req, { fetch: streamFetch(th, 13) })).content, th.content);
    // Uten getReader (eldre nettlesere): hele teksten på en gang
    const textFetch = (msg) => async () => ({ ok: true, status: 200, headers: { get: () => 'text/event-stream' }, text: async () => fk.sseText(fk.sseEvents(msg)) });
    assert.deepStrictEqual((await ag.ask(key, req, { fetch: textFetch(fk.PAUSE_ANSWER) })).content, fk.PAUSE_ANSWER.content);
    // Feil midt i strømmen, og strøm som blir kuttet
    const errFetch = (events) => async () => ({ ok: true, status: 200, headers: { get: () => 'text/event-stream' }, text: async () => fk.sseText(events) });
    const ev = fk.sseEvents(fk.SEARCH_ANSWER);
    await assert.rejects(ag.ask(key, req, { fetch: errFetch([ev[0], { type: 'error', error: { type: 'overloaded_error', message: 'Overloaded' } }]) }), /overbelastet/);
    await assert.rejects(ag.ask(key, req, { fetch: errFetch(ev.slice(0, 6)) }), /avbrutt/);
    // 400 når nettsøk er slått av i Console: egen norsk melding
    const r400 = async () => ({ ok: false, status: 400, headers: { get: () => 'application/json' }, json: async () => fk.WEB_DISABLED });
    await assert.rejects(ag.ask(key, req, { fetch: r400 }), (e) => e.code === 'nettsok' && /Claude Console/.test(e.message) && /Mer → Nyttig/.test(e.message));

    // Kilder per tekstbit, samme lenke får samme nummer; feil fra søket; ventende søk
    const ap = ag.answerParts(fk.SEARCH_ANSWER);
    assert.strictEqual(ap.sources.length, 1);
    assert.deepStrictEqual(ap.sources[0], { n: 1, url: fk.CIT_EATER.url, title: fk.CIT_EATER.title, host: 'eater.com' });
    assert.deepStrictEqual(ap.parts.map((x) => x.src), [[], [1], []]);
    assert.deepStrictEqual(ag.answerParts({ content: [{ type: 'text', text: 'a', citations: [fk.CIT_EATER, { ...fk.CIT_EATER, url: 'javascript:alert(1)' }] }, { type: 'text', text: 'b', citations: [fk.CIT_EATER] }] }).sources.length, 1);
    assert.deepStrictEqual(ag.searchErrors(fk.MAX_USES_ANSWER), ['brukte opp alle søkene']);
    assert.deepStrictEqual(ag.searchErrors(fk.SEARCH_ANSWER), []);
    assert.deepStrictEqual(ag.pendingServerTools(fk.MIXED_ANSWER).map((b) => b.id), ['srvtoolu_01Mixed']);
    assert.deepStrictEqual(ag.pendingServerTools(fk.SEARCH_ANSWER), []);
    assert.deepStrictEqual(ag.toolUses(fk.MIXED_ANSWER).map((b) => b.name), ['sok_sted']);

    // Kostnad: tokens + 10 USD per 1000 søk
    const base = ag.costUSD({ ...fk.SEARCH_ANSWER.usage, server_tool_use: undefined }, 'rask');
    assert.ok(Math.abs(ag.costUSD(fk.SEARCH_ANSWER.usage, 'rask') - base - 0.01) < 1e-12);
    assert.strictEqual(ag.searchCount(fk.SEARCH_ANSWER.usage), 1);
    assert.strictEqual(ag.searchCount({}), 0);

    // Historikken: søkeblokkene sendes tilbake helt uendret (bare tenking fjernes fra eldre svar)
    const a1 = { role: 'assistant', content: [{ type: 'thinking', thinking: '', signature: 's' }, ...fk.SEARCH_ANSWER.content] };
    const hist = [u('kaffe?'), a1, u('og i morgen?')];
    const h = ag.prepareHistory(JSON.parse(JSON.stringify(hist)));
    assert.deepStrictEqual(h[1].content, fk.SEARCH_ANSWER.content);
    assert.ok(ag.hasServerBlocks(h[1]));
    // pause_turn: svaret sist i lista får ikke cache_control (sendes uendret)
    const paused = ag.buildRequest({ model: 'rask', plan, messages: [u('Tamayo?'), { role: 'assistant', content: fk.PAUSE_ANSWER.content }], web: true });
    assert.deepStrictEqual(paused.messages[1].content, fk.PAUSE_ANSWER.content);
    assert.ok(paused.messages[0].content.every((b) => !b.cache_control));
    // Ventende søk + eget verktøy: neste melding har bare tool_result-blokker
    const mixed = ag.buildRequest({ model: 'rask', plan, messages: [u('Nin?'), { role: 'assistant', content: fk.MIXED_ANSWER.content }, { role: 'user', content: [{ type: 'tool_result', tool_use_id: 'toolu_01Sok', content: '[]' }] }], web: true });
    assert.ok(mixed.messages[2].content.every((b) => b.type === 'tool_result'));
    // Nettsøk slått av: eldre svar med søk sendes ikke (de krever verktøyet)
    const off = ag.prepareHistory([u('a'), a1, u('b'), { role: 'assistant', content: [{ type: 'text', text: 'B' }] }, u('c')], 10, true);
    assert.deepStrictEqual(off.map((m) => m.content[0].text), ['b', 'B', 'c']);
    assert.ok(!off.some(ag.hasServerBlocks));
    assert.deepStrictEqual(ag.prepareHistory([u('a'), a1, u('c')], 10, true).map((m) => m.content[0].text), ['c']);
    // Bryteren: på som standard
    const mem = { v: {}, getItem(k) { return k in this.v ? this.v[k] : null; }, setItem(k, x) { this.v[k] = String(x); }, removeItem(k) { delete this.v[k]; } };
    assert.strictEqual(ag.getWeb(mem), true);
    ag.setWeb(false, mem); assert.strictEqual(ag.getWeb(mem), false);
    ag.setWeb(true, mem); assert.strictEqual(ag.getWeb(mem), true);
  },
  'Lenker: innboksen (ny, rydding, sjekk, hint og svartekst)': () => {
    const L = require(path.join(__dirname, '..', 'js', 'lenker.js'));
    assert.ok(L.allowed('https://maps.app.goo.gl/hmbfJLCbv9TeDe2K8'));
    assert.ok(L.allowed('https://goo.gl/maps/abc123') && L.allowed('https://www.google.com/maps/place/X') && L.allowed('https://maps.google.com/?q=x'));
    for (const u of ['http://maps.app.goo.gl/x', 'https://evil.com/maps', 'https://goo.gl/abc', 'https://www.google.com/search?q=x', 'https://maps.app.goo.gl.evil.com/x', 'https://user@maps.app.goo.gl/x', 'https://maps.app.goo.gl:8443/x', 'file:///etc/passwd', 'https://169.254.169.254/']) assert.ok(!L.allowed(u), u);
    assert.strictEqual(L.clean('https://maps.app.goo.gl/hmbfJLCbv9TeDe2K8?g_st=ic'), 'https://maps.app.goo.gl/hmbfJLCbv9TeDe2K8');
    assert.strictEqual(L.clean('https://www.google.com/maps/place/X'), '');
    const t0 = '2026-12-17T09:00:00Z';
    let r = L.add(L.empty(), { url: 'https://maps.app.goo.gl/hmbfJLCbv9TeDe2K8?g_st=ic', kategori: 'restaurant', by: 'Puerto Escondido' }, t0, 'ab12');
    assert.deepStrictEqual(r.entry, { id: 'l-20261217090000-ab12', url: 'https://maps.app.goo.gl/hmbfJLCbv9TeDe2K8', kategori: 'restaurant', by: 'Puerto Escondido', status: 'ny', opprettet: t0 });
    // Samme lenke igjen mens den er ny: ingen ny oppføring
    const again = L.add(r.doc, { url: 'https://maps.app.goo.gl/hmbfJLCbv9TeDe2K8' }, t0, 'zz99');
    assert.ok(again.existed && again.doc.lenker.length === 1);
    assert.throws(() => L.add(r.doc, { url: 'https://example.com/x' }, t0), /kort Google Maps-lenke/);
    assert.strictEqual(L.add(r.doc, { url: 'https://maps.app.goo.gl/abcd', kategori: 'hotell' }, t0).entry.kategori, '', 'bare kategorier appen kan lagre');
    // Ferdig og gammel: ryddes bort. Ny: blir liggende.
    let doc = L.finish(r.doc, r.entry.id, { status: 'ferdig', ide: 'ide-x', navn: 'X', type: 'bar', by: 'Oaxaca' }, t0);
    assert.strictEqual(L.prune(doc, Date.parse('2026-12-20T00:00:00Z')).lenker.length, 1);
    assert.strictEqual(L.prune(doc, Date.parse('2026-12-25T00:00:00Z')).lenker.length, 0, 'ferdige ryddes etter 7 dager');
    // Klar (forslag som venter): ligger i 30 dager. Avvist: 7 dager.
    const klar = L.finish(r.doc, r.entry.id, { status: 'klar', navn: 'X', type: 'bar', by: 'Oaxaca', forslag: core.makeAppItem({ id: 'ide-x', type: 'bar', title: 'X', place: '', lat: 17.06, lng: -96.72, url: '', note: '' }) }, t0);
    assert.strictEqual(L.prune(klar, Date.parse('2027-01-10T00:00:00Z')).lenker.length, 1);
    assert.strictEqual(L.prune(klar, Date.parse('2027-01-20T00:00:00Z')).lenker.length, 0);
    assert.deepStrictEqual(L.check(klar).errors, []);
    assert.ok(L.check(L.finish(r.doc, r.entry.id, { status: 'klar' }, t0)).errors.some((e) => /uten «forslag»/.test(e)));
    assert.ok(L.check(L.finish(klar, r.entry.id, { forslag: { ...L.find(klar, r.entry.id).forslag, note: 'Ring +52 954 123 4567' } }, t0)).errors.some((e) => /telefonnummeret/.test(e)));
    // Svar fra appen: bare på «klar»
    const avv = L.answer(klar, r.entry.id, { status: 'avvist' }, t0);
    assert.strictEqual(L.find(avv, r.entry.id).status, 'avvist');
    assert.strictEqual(L.answer(avv, r.entry.id, { status: 'ferdig' }, t0), avv, 'avvist på en annen telefon: ikke overskriv');
    assert.strictEqual(L.prune(avv, Date.parse('2026-12-25T00:00:00Z')).lenker.length, 0);
    // Forslaget med endringer fra kortet: ny id fra tittelen, koordinatene fra Action, duplikatsjekk
    const pi = L.proposalItem(L.find(klar, r.entry.id), { title: 'Bar X Oaxaca', type: 'kafe', note: 'God kaffe', url: 'barx.mx', lat: 0 }, plan);
    assert.deepStrictEqual([pi.item.id, pi.item.title, pi.item.type, pi.item.note, pi.item.url, pi.item.lat, pi.item.status, pi.errors, pi.dup], ['ide-bar-x-oaxaca', 'Bar X Oaxaca', 'kafe', 'God kaffe', 'https://barx.mx', 17.06, 'ide', [], null]);
    assert.ok(L.proposalItem(L.find(klar, r.entry.id), { title: 'Bar', note: 'post@bar.mx' }, plan).errors.some((e) => /e-postadressen/.test(e)));
    assert.ok(L.proposalItem(L.find(klar, r.entry.id), { title: '' }, plan).errors.length);
    const withX = { ...plan, items: [...plan.items, { ...pi.item, title: 'X', lat: 17.0604, lng: -96.7201 }] };
    assert.strictEqual(L.proposalItem(L.find(klar, r.entry.id), {}, withX).dup.title, 'X', 'samme navn innen 100 m');
    assert.strictEqual(L.proposalItem(L.find(klar, r.entry.id), {}, { ...plan, items: [...plan.items, { ...pi.item, title: 'X', lat: 17.07, lng: -96.72 }] }).dup, null, 'over 100 m unna');
    assert.strictEqual(L.prune(r.doc, Date.parse('2027-05-10T00:00:00Z')).lenker.length, 1);
    let big = L.empty();
    for (let i = 0; i < 50; i++) big = L.finish(L.add(big, { url: `https://maps.app.goo.gl/kode${i}` }, t0, `k${String(i).padStart(3, '0')}`).doc, `l-20261217090000-k${String(i).padStart(3, '0')}`, { status: 'feil', melding: 'x' }, t0);
    assert.ok(L.prune(big, Date.parse(t0)).lenker.length <= L.MAX);
    // Sjekken (validate.js)
    assert.deepStrictEqual(L.check(doc).errors, []);
    assert.ok(L.check({ lenker: [{ id: 'x', url: 'https://evil.com', status: 'hei' }] }).errors.length >= 3);
    assert.ok(L.check({}).errors.length === 1);
    // Hint fra teksten rundt lenken
    const cities = [{ name: 'Mexico by' }, { name: 'Oaxaca' }, { name: 'Puerto Escondido' }];
    assert.deepStrictEqual(L.hints('Legg inn denne kaféen i Puerto Escondido https://maps.app.goo.gl/x', cities), { kategori: '', by: 'Puerto Escondido' });
    assert.deepStrictEqual(L.hints('restaurant i oaxaca: https://maps.app.goo.gl/x', cities), { kategori: 'restaurant', by: 'Oaxaca' });
    assert.deepStrictEqual(L.hints('https://maps.app.goo.gl/Oaxaca', cities), { kategori: '', by: '' }, 'teksten i lenken teller ikke');
    // Svarteksten i Spør
    assert.match(L.resultText(L.find(doc, r.entry.id)).text, /^Lagt inn: X \(Oaxaca, bar\)\. Se under Idéer\.$/);
    const f = L.resultText({ status: 'feil', melding: 'Google ga ikke en lang adresse tilbake.' });
    assert.ok(!f.ok && /Google ga ikke.*Skriv heller navnet.*lange lenken/s.test(f.text));
    assert.match(L.resultText({ status: 'ferdig', navn: 'Y', type: 'kafe', fantes: true }).text, /Y \(kafé\) står allerede i planen/);
    // Fila i repoet er gyldig
    assert.deepStrictEqual(L.check(JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'lenker.json'), 'utf8'))).errors, []);
  },
  'Lenker: maps.google.com/?q= med Plus Code': () => {
    const L = require(path.join(__dirname, '..', 'js', 'lenker.js'));
    // Slik Google svarte på Bens lenke (desember 2026): + er både mellomrom og en del av koden
    const u = new URL("https://maps.google.com/?q=RXW3+6X7+Pepe's+Fish+Tacos,+Av.+Oaxaca,+Linda+Vista,+70934+Brisas+de+Zicatela,+Oax.,+Mexico&ftid=0x85b8f9ca297808f1:0xe43e1fbc665f2157&entry=gps");
    assert.deepStrictEqual(L.parseQuery(u.searchParams.get('q')), { plus: 'RXW3+6X7', name: "Pepe's Fish Tacos", address: 'Av. Oaxaca, Linda Vista, 70934 Brisas de Zicatela, Oax.' });
    assert.deepStrictEqual(L.parseQuery('Casa Oaxaca, Calle 5 de Mayo, Oaxaca'), { plus: '', name: 'Casa Oaxaca', address: 'Calle 5 de Mayo, Oaxaca' });
    assert.strictEqual(L.parseQuery('CFGH tacos').plus, '', 'et ord uten tall er ikke en Plus Code');
    // Hele koder og korte koder med et punkt i nærheten (Googles kontor: 849VCWC8+R9 = 37.4220, -122.0841)
    const g = L.olcDecode('849VCWC8+R9');
    assert.ok(Math.abs(g.lat - 37.42206) < 1e-4 && Math.abs(g.lng + 122.08406) < 1e-4);
    assert.deepStrictEqual(L.olcRecover('CWC8+R9', { lat: 37.4, lng: -122.1 }), g);
    const pepe = L.olcRecover('RXW3+6X7', { lat: 15.8367, lng: -97.0429 }); // Brisas de Zicatela i OSM
    assert.ok(core.km(pepe, { lat: 15.84548, lng: -97.0451 }) < 0.02, JSON.stringify(pepe));
    // Referansen kan ligge på andre siden av en rutegrense
    assert.ok(core.km(L.olcRecover('RXW3+6X7', { lat: 16.2, lng: -96.6 }), pepe) < 0.001);
    assert.strictEqual(L.olcDecode('XYZ'), null);
  },
  'Lenker: Action-skriptet mot falsk Google og falsk Nominatim': async () => {
    const S = require(path.join(__dirname, 'lenker.js'));
    const child = require('child_process').spawn(process.execPath, [path.join(__dirname, 'fake-google.js')]);
    const port = await new Promise((ok, no) => { child.stdout.once('data', (d) => ok(String(d).trim())); child.once('error', no); });
    try {
      const rewrite = (u) => u.replace(/^https:\/\/maps\.app\.goo\.gl/, `http://127.0.0.1:${port}`);
      const nomCalls = [];
      const nom = async (url, init) => {
        nomCalls.push({ url, ua: init.headers['User-Agent'] });
        const q = new URL(url);
        const body = (() => {
          if (q.pathname === '/search' && /Bello/.test(q.searchParams.get('q'))) return [{ lat: '15.86231', lon: '-97.07080', category: 'amenity', type: 'restaurant', name: 'Bello Puerto', address: { road: 'Avenida Pérez Gasga', house_number: '12', suburb: 'Centro', city: 'Puerto Escondido', postcode: '71980' }, extratags: { website: 'http://bello.example/', phone: '+52 954 123 4567' } }];
          if (q.pathname === '/search' && q.searchParams.get('q') === 'Brisas de Zicatela, Oaxaca') return [{ lat: '15.8367317', lon: '-97.0429370', category: 'place', type: 'town', name: 'Brisas de Zicatela' }];
          if (q.pathname === '/search') return [];
          if (q.pathname === '/reverse') return { lat: String(+q.searchParams.get('lat') + 0.0002), lon: q.searchParams.get('lon'), category: 'highway', type: 'residential', name: 'Calle las Palmas', address: { road: 'Calle las Palmas', suburb: 'Brisas de Zicatela', town: 'Santa María Colotepec', postcode: '71988' } };
          return null;
        })();
        return { ok: true, status: 200, json: async () => body };
      };
      const opts = { rewrite, fetch: nom, noWait: true, base: 'https://nominatim.test' };
      // Omdirigeringene
      assert.ok(S.resolveUrl('https://maps.app.goo.gl/okA', opts).final.includes('/maps/place/Bello'));
      assert.strictEqual(S.resolveUrl('https://maps.app.goo.gl/chainA', opts).hops.length, 2);
      assert.match(S.resolveUrl('https://maps.app.goo.gl/consentA', opts).error, /samtykke- eller mellomside/);
      assert.match(S.resolveUrl('https://maps.app.goo.gl/pageA', opts).error, /ikke en lang adresse.*mellomside/);
      const evil = S.resolveUrl('https://maps.app.goo.gl/evilA', opts);
      assert.ok(evil.error && evil.blocked === '169.254.169.254' && evil.hops.length === 1, 'følger aldri en omdirigering ut av Google Maps');
      assert.match(S.resolveUrl('https://maps.app.goo.gl/goneA', opts).error, /finnes ikke/);
      assert.match(S.resolveUrl('https://example.com/x', opts).error, /ikke en Google Maps-lenke/);
      // Hele flyten: fire lenker, to blir forslag («klar»), to feiler. Planen endres ikke.
      const t0 = '2026-12-17T09:00:00Z';
      let doc = L_add(L_add(L_add(L_add({ lenker: [] }, 'https://maps.app.goo.gl/okA?g_st=ic', { kategori: '' }), 'https://maps.app.goo.gl/pepeA', { by: '' }), 'https://maps.app.goo.gl/consentA', {}), 'https://maps.app.goo.gl/outsideA', {});
      function L_add(d, url, f) { return require(path.join(__dirname, '..', 'js', 'lenker.js')).add(d, { url, ...f }, t0, Math.random().toString(36).slice(2, 6)).doc; }
      const cache = {};
      const base = { ...plan, items: plan.items.filter((x) => !/Bello Puerto|Pepe's Fish/.test(x.title)) }; // Bello ligger i planen fra før
      const r = await S.processAll(base, doc, { ...opts, cache, now: t0 });
      const by = (u) => r.done.find((d) => d.entry.url === u);
      const bello = by('https://maps.app.goo.gl/okA');
      assert.strictEqual(bello.result.status, 'klar', JSON.stringify(bello.result));
      assert.deepStrictEqual(bello.result.forslag, bello.item);
      assert.deepStrictEqual([bello.item.title, bello.item.type, bello.item.status, bello.item.date, bello.item.lat, bello.item.lng], ['Bello Puerto (Cocina De Mar)', 'restaurant', 'ide', '', 15.86229, -97.07082]);
      assert.strictEqual(bello.item.url, 'https://bello.example/');
      assert.ok(!/954/.test(JSON.stringify(bello.item)), 'telefonnummeret fra OSM tas ikke med');
      assert.strictEqual(bello.result.by, 'Puerto Escondido');
      const pepe = by('https://maps.app.goo.gl/pepeA');
      assert.strictEqual(pepe.result.status, 'klar', JSON.stringify(pepe.result));
      assert.deepStrictEqual([pepe.item.title, pepe.item.type, pepe.item.place], ["Pepe's Fish Tacos", 'restaurant', 'Av. Oaxaca, Linda Vista, 70934 Brisas de Zicatela, Oax.']);
      assert.ok(core.km(pepe.item, { lat: 15.84548, lng: -97.0451 }) < 0.02);
      assert.match(by('https://maps.app.goo.gl/consentA').result.melding, /samtykke/);
      assert.match(by('https://maps.app.goo.gl/outsideA').result.melding, /utenfor Mexico/);
      for (const d of r.done.filter((x) => x.item)) assert.deepStrictEqual(core.checkAppItem(d.item, r.plan), []);
      assert.strictEqual(r.plan, base, 'planen endres ikke av Action');
      assert.strictEqual(core.planText(r.plan), core.planText(base));
      // Mot den ekte planen: Bello Puerto finnes fra før
      const real = await S.processAll(plan, L_add({ lenker: [] }, 'https://maps.app.goo.gl/okC', {}), { ...opts, cache, now: t0 });
      assert.deepStrictEqual([real.done[0].result.fantes, real.plan.items.length], [true, plan.items.length]);
      assert.ok(nomCalls.every((c) => c.ua === 'mexico-tur-reiseplan' && c.url.startsWith('https://nominatim.test/')));
      // Statusen i fila
      const st = r.doc.lenker.map((e) => e.status).sort();
      assert.deepStrictEqual(st, ['feil', 'feil', 'klar', 'klar']);
      assert.ok(r.doc.lenker.every((e) => e.behandlet === t0));
      assert.deepStrictEqual(require(path.join(__dirname, '..', 'js', 'lenker.js')).check(r.doc).errors, [], 'lenker.json er gyldig med forslagene');
      assert.match(S.commitMessage(r.done), /^Lenke: 2 forslag$/);
      // Appen lagrer forslaget (som Lagre i kortet). Deretter: samme lenke på nytt gir «finnes fra før».
      const LL = require(path.join(__dirname, '..', 'js', 'lenker.js'));
      const bEntry = LL.find(r.doc, bello.entry.id);
      const pr = LL.proposalItem(bEntry, { title: bEntry.forslag.title }, base);
      assert.deepStrictEqual([pr.errors, pr.dup], [[], null]);
      const saved = core.applyOp(base, { kind: 'upsert', item: pr.item });
      const pf = path.join(dir, 'plan-lenker.json');
      fs.writeFileSync(pf, core.planText(saved));
      const v = spawnSync(process.execPath, [path.join(__dirname, 'validate.js'), pf], { encoding: 'utf8' });
      assert.strictEqual(v.status, 0, v.stdout + v.stderr);
      assert.strictEqual(LL.proposalItem(bEntry, {}, saved).dup.id, pr.item.id, 'kortet kan ikke lagre samme sted to ganger');
      doc = L_add(LL.answer(r.doc, bello.entry.id, { status: 'ferdig', ide: pr.item.id }, t0), 'https://maps.app.goo.gl/okB', {});
      const r2 = await S.processAll(saved, doc, { ...opts, cache, now: t0 });
      assert.deepStrictEqual([r2.done.length, r2.done[0].result.status, r2.done[0].result.fantes, r2.done[0].result.ide], [1, 'ferdig', true, pr.item.id]);
      assert.strictEqual(r2.plan, saved);
      assert.match(S.commitMessage(r2.done), /fantes fra før/);
      // Rydding i Action: gamle ferdige/avviste forsvinner
      const later = await S.processAll(saved, r2.doc, { ...opts, cache, now: '2027-01-02T00:00:00Z' });
      assert.deepStrictEqual(later.doc.lenker.map((e) => e.status).sort(), ['klar'], 'bare forslaget som venter, er igjen');
    } finally { child.kill(); }
  },
  'Lenker: appen lagrer i innboksen via GitHub (med 409), og workflowen er trygg': async () => {
    const L = require(path.join(__dirname, '..', 'js', 'lenker.js'));
    let remote = '{\n  "lenker": []\n}\n', sha = 'a1', conflict = true;
    const urls = [];
    const fakeFetch = async (url, init) => {
      urls.push(url);
      const json = (status, body) => ({ ok: status < 300, status, json: async () => body });
      if (!init.method) return json(200, { sha, content: gh.b64encode(remote) });
      const body = JSON.parse(init.body);
      if (conflict) { conflict = false; sha = 'a2'; remote = core.planText(L.add(JSON.parse(remote), { url: 'https://maps.app.goo.gl/annen' }, '2026-12-17T08:59:00Z', 'mari').doc); return json(409, {}); }
      remote = gh.b64decode(body.content); sha = 'a3';
      return json(200, { content: { sha }, commit: { sha: 'c1' } });
    };
    let entry;
    await gh.save('github_pat_test', (d) => { const x = L.add(d, { url: 'https://maps.app.goo.gl/hmbfJLCbv9TeDe2K8?g_st=ic' }, '2026-12-17T09:00:00Z', 'ben1'); entry = x.entry; return x.doc; }, 'Lenke: hent sted', { fetch: fakeFetch, retryDelay: 0, path: L.PATH });
    assert.ok(urls.every((u) => u.startsWith('https://api.github.com/repos/B1Lars1/mexico-tur/contents/data/lenker.json')));
    const saved = JSON.parse(remote);
    assert.deepStrictEqual(saved.lenker.map((e) => e.url), ['https://maps.app.goo.gl/annen', 'https://maps.app.goo.gl/hmbfJLCbv9TeDe2K8'], 'den andres lenke er beholdt');
    assert.strictEqual(entry.status, 'ny');
    assert.strictEqual(remote, JSON.stringify(saved, null, 2) + '\n');
    // Workflowen: inndata via miljøvariabel (ikke rett inn i skallet), concurrency, ingen hemmeligheter
    const wf = fs.readFileSync(path.join(__dirname, '..', '.github', 'workflows', 'lenker.yml'), 'utf8');
    const runs = wf.split('\n').filter((l) => !/^\s*(LENKE|if):/.test(l)).join('\n');
    assert.ok(!/\$\{\{\s*inputs\.url/.test(runs), 'inputs.url brukes bare i env');
    assert.match(wf, /concurrency:\s*\n\s*group: lenker/);
    assert.ok(!/secrets\./.test(wf));
    assert.match(wf, /data\/lenker\.json/);
    assert.ok(!/git add[^\n]*plan\.json/.test(wf), 'workflowen committer aldri planen');
    assert.match(wf, /Planen skal ikke endres/);
    // Skriptet: ingen falsk User-Agent eller nettleser-etterligning i curl
    const src = fs.readFileSync(path.join(__dirname, 'lenker.js'), 'utf8');
    assert.ok(!/Mozilla|--user-agent|'-A'|"-A"|-H', 'User-Agent/i.test(src));
  },
  'dagfilter på kartet: ingen fly, flyplasser eller taxi til/fra flyplass': () => {
    const m = core.build(JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'plan.json'), 'utf8')), JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'airports.json'), 'utf8')));
    const d = m.legs.find(core.isAirportLeg);
    if (!d) return; // ingen slik etappe i planen nå
    assert.ok(core.isAirportLeg({ from: { airport: 'MEX' }, to: { title: 'x' } }) && core.isAirportLeg({ from: { title: 'x' }, to: { airport: 'MEX' } }));
    assert.ok(!core.isAirportLeg({ from: { title: 'a' }, to: { title: 'b' } }) && !core.isAirportLeg(null));
    const k = core.dayMapKeys(m, d.day).keys;
    assert.ok(![...k].some((x) => /^flyplass-/.test(x) || (m.byId.get(x) || {}).type === 'fly'));
  },
  'dagfilter: dagens by er der man sover, kartet viser bare den byen': () => {
    const m = core.build(JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'plan.json'), 'utf8')), JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'airports.json'), 'utf8')));
    m.days.forEach((d) => {
      const n = m.night(d);
      const f = core.dayMapKeys(m, d);
      if (n.hotel && !n.onPlane && n.hotel.hasPos) assert.strictEqual(f.anchor, n.hotel, `${d}: hotellet natta`);
      if (!f.anchor) return;
      assert.ok(f.keys.has(f.anchor.id), `${d}: H for hotellet`);
      f.keys.forEach((id) => { const it = m.byId.get(id); if (it && it.hasPos) assert.ok(core.km(it, f.anchor) <= 40, `${d}: ${id} ligger i dagens by`); });
      m.legs.filter((l) => f.legs.has(l.target)).forEach((l) => assert.ok(!core.isAirportLeg(l) && l.day === d));
    });
    // Reisedag: første dag med en ny hotellnatt der noe av dagen ligger i forrige by
    const travel = m.days.find((d) => core.dayMapKeys(m, d).away > 0);
    if (travel) assert.strictEqual(core.dayMapKeys(m, travel).anchor, m.night(travel).hotel);
    // Natt på flyet på utreisedagen: natta etter; utenfor turen: ingen by, ingen feil
    const first = m.days[0];
    if (m.night(first).onPlane) assert.strictEqual(core.dayAnchor(m, first), m.night(core.addDays(first, 1)).hotel || null);
    assert.strictEqual(core.dayAnchor(m, '2030-01-01'), null);
    assert.strictEqual(core.dayMapKeys(m, '2030-01-01').keys.size, 0);
  },
  'stopp på hotellet (pitstop) regnes som hotellet': () => {
    const m = core.build(JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'plan.json'), 'utf8')), JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'airports.json'), 'utf8')));
    const h = m.hotels.find((x) => x.hasPos && x.end);
    const it = { type: 'annet', hasPos: true, lat: h.lat + 0.0001, lng: h.lng };
    assert.strictEqual(core.hotelAt(m, it, h.date), h);
    assert.strictEqual(core.hotelAt(m, { ...it, lat: h.lat + 0.01 }, h.date), null, 'over 1 km unna');
    assert.strictEqual(core.hotelAt(m, it, core.addDays(h.end, 1)), null, 'ikke etter utsjekk');
    assert.strictEqual(core.hotelAt(m, { ...h }, h.date), null, 'hotellet selv');
  },
  'tegnforklaringen dekker alle typer': () => {
    const css = fs.readFileSync(path.join(__dirname, '..', 'css', 'style.css'), 'utf8');
    const app = fs.readFileSync(path.join(__dirname, '..', 'js', 'app.js'), 'utf8');
    assert.deepStrictEqual(Object.keys(core.TYPE_HELP), core.TYPE_KEYS);
    core.TYPE_KEYS.forEach((t) => {
      assert.ok(core.TYPE_HELP[t].trim(), t);
      assert.ok(css.includes(`.t-${t} { --c: var(--t-${t});`), `farge for ${t}`);
      assert.match(app, new RegExp(`^    ${t}: '`, 'm'), `ikon for ${t}`);
    });
  },
  'dagvelgeren filtrerer tidslinjen (nettleser, hoppes over uten Playwright)': async () => {
    let pw;
    try { pw = require('playwright'); } catch (e) { console.log('     (hoppet over: Playwright mangler)'); return; }
    const http = require('http');
    const root = path.join(__dirname, '..');
    const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
    const srv = http.createServer((req, res) => {
      const f = path.join(root, decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html'));
      if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
      res.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream' });
      fs.createReadStream(f).pipe(res);
    });
    await new Promise((r) => srv.listen(0, '127.0.0.1', r));
    const browser = await pw.chromium.launch();
    try {
      const ctx = await browser.newContext({ ...pw.devices['iPhone 13'], serviceWorkers: 'block' });
      await ctx.route(/^https?:\/\/(?!127\.0\.0\.1)/, (r) => r.abort()); // ingen nettkall utenfor (kart, vær)
      const page = await ctx.newPage();
      const errs = [];
      page.on('pageerror', (e) => errs.push(e.message));
      await page.goto(`http://127.0.0.1:${srv.address().port}/?n%C3%A5=2027-02-25T12:00-06:00`);
      await page.waitForSelector('#day-nav [data-jump="2027-02-25"]');
      const days = () => page.locator('#timeline section.day').count();
      // v55: under turen er dagens dag valgt fra start. «Hele turen» viser alt.
      assert.strictEqual(await days(), 1);
      assert.strictEqual(await page.getAttribute('#day-nav [data-jump="2027-02-25"]', 'aria-pressed'), 'true');
      await page.click('#day-nav [data-jump="top"]');
      const all = await days();
      assert.ok(all > 1);
      // Trykk på en dag: bare den dagen, valgt i dagvelgeren, og linja om filteret
      await page.click('#day-nav [data-jump="2027-02-25"]');
      assert.strictEqual(await days(), 1);
      assert.strictEqual(await page.getAttribute('#timeline section.day', 'data-day'), '2027-02-25');
      assert.strictEqual(await page.getAttribute('#day-nav [data-jump="2027-02-25"]', 'aria-pressed'), 'true');
      assert.match(await page.textContent('#timeline .day-filter'), /Viser torsdag 25\. feb\. · Mexico by\. Trykk på dagen igjen for å se alt\./);
      assert.ok(await page.locator('#timeline .today-pill').count(), '«I dag» står fortsatt');
      assert.ok(await page.locator('#timeline .line.night').count(), '«Sover på» følger med');
      // Booket / Planlagt: merke på hvert kort etter status, aldri på linjene (landing, utsjekk, «Sover på»)
      const chips = await page.locator('#timeline .card').evaluateAll((els) => els.map((e) => [e.dataset.id, e.querySelector('.st-chip') ? e.querySelector('.st-chip').className : '']));
      const plan = JSON.parse(fs.readFileSync(path.join(root, 'data', 'plan.json'), 'utf8'));
      chips.forEach(([id, c]) => {
        const it = plan.items.find((x) => x.id === id);
        const want = it.status === 'booket' ? 'is-booked' : it.status === 'planlagt' ? 'is-planned' : '';
        assert.strictEqual(c.replace('st-chip', '').trim(), want, id);
      });
      assert.strictEqual(await page.locator('#timeline .line .st-chip').count(), 0);
      // v57: lukkede kort viser typen med ord på én linje, også på 360 px. Ikke på fly og oppgaver.
      const vp = page.viewportSize();
      await page.setViewportSize({ width: 360, height: vp.height });
      await page.click('#day-nav [data-jump="top"]');
      const tys = await page.locator('#timeline .card').evaluateAll((els) => els.map((e) => {
        const ty = e.querySelector('.ty'), p = e.querySelector('.has-ty');
        return { id: e.dataset.id, ty: ty && ty.textContent, h: p && p.offsetHeight, over: p && p.scrollWidth > p.clientWidth };
      }));
      tys.forEach((x) => {
        const t = plan.items.find((i) => i.id === x.id).type;
        assert.strictEqual(x.ty, ['fly', 'oppgave'].includes(t) ? null : core.TYPES[t], x.id);
        if (x.ty) assert.ok(x.h < 32 && !x.over, `${x.id}: undertittelen holder seg på én linje`);
      });
      await page.setViewportSize(vp);
      await page.click('#day-nav [data-jump="2027-02-25"]');
      // Trykk på typen i et lukket kort åpner kortet (ikke tegnforklaringen), og da vises typen bare ett sted
      const cT = page.locator('#timeline .card').filter({ has: page.locator('.ty') }).first();
      await cT.locator('.ty').click();
      assert.ok(await cT.locator('.kind').isVisible());
      assert.ok(!(await cT.locator('.ty').isVisible()));
      assert.ok(!(await page.locator('#sheet-body .legend').isVisible()));
      await cT.locator('.more-btn').click();
      assert.ok(await cT.locator('.ty').isVisible());
      // v56: åpent kort sier med ord hva det er, og trykk på det åpner tegnforklaringen uten å lukke kortet
      const c0 = page.locator('#timeline .card').first();
      assert.ok(!(await c0.locator('.kind').isVisible()));
      await c0.locator('.more-btn').click();
      const t0 = plan.items.find((x) => x.id === chips[0][0]).type;
      assert.ok((await c0.locator('.kind').innerText()).includes(core.TYPES[t0]));
      await c0.locator('.kind').click();
      assert.strictEqual(await page.locator('#sheet-body .legend ul').first().locator('li').count(), core.TYPE_KEYS.length);
      await page.click('.sheet-close');
      assert.ok(await c0.locator('.kind').isVisible());
      await c0.locator('.more-btn').click();
      assert.match(await page.locator('#timeline .st-chip.is-booked').first().textContent(), /Booket/);
      // Annen dag: bytter filter. En fri dag får tom-melding og «Sover på».
      await page.click('#day-nav [data-jump="2027-03-05"]');
      assert.strictEqual(await page.getAttribute('#timeline section.day', 'data-day'), '2027-03-05');
      assert.strictEqual(await page.locator('#day-nav [aria-pressed="true"]').count(), 1);
      assert.ok(await page.locator('#timeline .line.night').count());
      // Samme dag igjen: alt vises, ingen dag valgt
      await page.click('#day-nav [data-jump="2027-03-05"]');
      assert.strictEqual(await days(), all);
      assert.strictEqual(await page.locator('#timeline .day-filter').count(), 0);
      assert.strictEqual(await page.locator('#day-nav [aria-pressed="true"]').count(), 0);
      // «Vis alt» og «Hele turen» nullstiller også
      await page.click('#day-nav [data-jump="2027-02-26"]');
      await page.click('#timeline .day-filter-all');
      assert.strictEqual(await days(), all);
      await page.click('#day-nav [data-jump="2027-02-26"]');
      await page.click('#day-nav [data-jump="top"]');
      assert.strictEqual(await days(), all);
      // Omlasting: valget lagres ikke, men dagens dag velges igjen
      await page.click('#day-nav [data-jump="2027-02-26"]');
      await page.reload();
      await page.waitForSelector('#day-nav [data-jump="2027-02-26"]');
      assert.strictEqual(await days(), 1);
      assert.strictEqual(await page.getAttribute('#timeline section.day', 'data-day'), '2027-02-25');
      assert.deepStrictEqual(errs, []);
      await ctx.close();
      // Kartet følger dagen: MapLibre og reservekartet (uten WebGL)
      for (const lite of [false, true]) {
        const c2 = await browser.newContext({ ...pw.devices['iPhone 13'], serviceWorkers: 'block' });
        await c2.route(/^https?:\/\/(?!127\.0\.0\.1)/, (r) => r.abort());
        if (lite) await c2.addInitScript(() => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, ...a) { return /webgl/.test(t) ? null : g.call(this, t, ...a); }; });
        const pg = await c2.newPage();
        const e2 = [];
        pg.on('pageerror', (e) => e2.push(e.message));
        await pg.goto(`http://127.0.0.1:${srv.address().port}/?n%C3%A5=2027-02-10T12:00-06:00`); // før turen: ingen dag valgt
        const sel = lite ? '#map.map-lite .leaflet-marker-icon .mk' : '#map .mk-wrap:not(.is-off) .mk';
        await pg.waitForSelector(sel, { state: 'attached', timeout: 15000 });
        const shown = () => pg.locator(sel).evaluateAll((els) => els.map((e) => e.getAttribute('aria-label')));
        const before = await shown();
        assert.ok(before.some((l) => /^Idé:/.test(l)), 'idéer på kartet før filteret');
        await pg.click('#day-nav [data-jump="2027-02-26"]');
        const day = await shown();
        assert.ok(day.length > 0 && day.length < before.length, `${lite ? 'reservekartet' : 'MapLibre'}: bare dagens punkter`);
        assert.ok(!day.some((l) => /^Idé:/.test(l)), 'ingen idéer uten dato når en dag er valgt');
        await pg.click('#day-nav [data-jump="2027-02-25"]'); // landingsdagen: hotellet, men ingen flyplass
        const land = await shown();
        // Nummereringen uten hull, og ingen egne punkter for stopp på hotellet
        const nums = land.map((l) => /^(\d+)\./.exec(l)).filter(Boolean).map((x) => +x[1]);
        assert.deepStrictEqual(nums, nums.map((_, i) => i + 1));
        assert.ok(!land.some((l) => /Pitstop/.test(l)));
        assert.ok(land.some((l) => /^Hotell:/.test(l)) && !land.some((l) => /\([A-Z]{3}\)$/.test(l)), 'ingen fly eller flyplasser når en dag er valgt');
        // Dagens by (der man sover): bare det hotellet, og ingenting fra byen man reiser fra
        const mdl = core.build(JSON.parse(fs.readFileSync(path.join(root, 'data', 'plan.json'), 'utf8')), JSON.parse(fs.readFileSync(path.join(root, 'data', 'airports.json'), 'utf8')));
        for (const d of ['2027-02-24', '2027-02-27', '2027-03-02', '2027-03-09', '2027-03-11']) {
          if (!mdl.days.includes(d)) continue;
          await pg.click(`#day-nav [data-jump="${d}"]`);
          await pg.waitForTimeout(200);
          const f = core.dayMapKeys(mdl, d);
          const hs = (await shown()).filter((l) => /^Hotell:/.test(l));
          assert.deepStrictEqual(hs, f.anchor ? [`Hotell: ${f.anchor.title}`] : [], `${lite ? 'reservekartet' : 'MapLibre'} ${d}`);
          const txt = await pg.textContent('#timeline .day-filter');
          if (f.away) assert.match(txt, /kartet viser /, d);
        }
        await pg.click('#day-nav [data-jump="2027-02-26"]');
        await pg.click('[data-tab="ideer"]'); // Idéer bruker samme kart: der vises alt
        assert.strictEqual((await shown()).length, before.length);
        await pg.click('[data-tab="plan"]');
        assert.strictEqual((await shown()).length, day.length);
        await pg.click('#day-nav [data-jump="2027-02-26"]');
        assert.strictEqual((await shown()).length, before.length);
        assert.deepStrictEqual(e2, []);
        await c2.close();
      }
    } finally {
      await browser.close();
      srv.close();
    }
  },
  'dagens dag velges automatisk under turen (nettleser, hoppes over uten Playwright)': async () => {
    let pw;
    try { pw = require('playwright'); } catch (e) { console.log('     (hoppet over: Playwright mangler)'); return; }
    const http = require('http');
    const root = path.join(__dirname, '..');
    const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
    const srv = http.createServer((req, res) => {
      const f = path.join(root, decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html'));
      if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
      res.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream' });
      fs.createReadStream(f).pipe(res);
    });
    await new Promise((r) => srv.listen(0, '127.0.0.1', r));
    const browser = await pw.chromium.launch();
    const base = `http://127.0.0.1:${srv.address().port}/`;
    try {
      const ctx = await browser.newContext({ ...pw.devices['iPhone 13'], serviceWorkers: 'block' });
      await ctx.route(/^https?:\/\/(?!127\.0\.0\.1)/, (r) => r.abort());
      const page = await ctx.newPage();
      const errs = [];
      page.on('pageerror', (e) => errs.push(e.message));
      const picked = () => page.locator('#day-nav [aria-pressed="true"]').evaluateAll((els) => els.map((e) => e.dataset.jump));
      const open = async (q) => { await page.goto(base + q); await page.waitForSelector('#day-nav [data-jump="2027-02-26"]', { state: 'attached' }); await page.waitForTimeout(150); };
      for (const [q, want] of [['?n%C3%A5=2027-02-25T09:00-06:00', ['2027-02-25']], ['?n%C3%A5=2027-02-26T09:00-06:00', ['2027-02-26']], ['?n%C3%A5=2027-02-10', []], ['?n%C3%A5=2027-03-20', []]]) {
        await open(q);
        assert.deepStrictEqual(await picked(), want, q);
        assert.strictEqual(await page.locator('#timeline .day-filter').count(), want.length, q);
        assert.ok((await page.textContent('#now')).trim().length > 0, `oversikten er ikke tom ${q}`);
      }
      // Annen fane i lenken: den blir stående, men Plan har dagen valgt når man går dit
      await open('?n%C3%A5=2027-02-26T09:00-06:00#huskeliste');
      assert.strictEqual(await page.evaluate(() => document.body.dataset.tab), 'huskeliste');
      await page.click('[data-tab="plan"]');
      assert.deepStrictEqual(await picked(), ['2027-02-26']);
      // Dagskifte mens appen står åpen: én gang per kalenderdag
      await open('?n%C3%A5=2027-02-25T23:50-06:00');
      assert.deepStrictEqual(await picked(), ['2027-02-25']);
      await page.click('#day-nav [data-jump="top"]'); // brukeren fjerner valget
      const front = async (min) => {
        await page.evaluate((ms) => { const n = Date.now; Date.now = () => n() + ms; }, min * 60000);
        await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
        await page.waitForTimeout(100);
      };
      await front(5); // samme dag: blir stående uten valg
      assert.deepStrictEqual(await picked(), []);
      await front(20); // over midnatt: 26. velges
      assert.deepStrictEqual(await picked(), ['2027-02-26']);
      await page.click('#day-nav [data-jump="2027-02-26"]'); // fjernet igjen
      await front(60);
      assert.deepStrictEqual(await picked(), [], 'ikke satt tilbake samme dag');
      assert.deepStrictEqual(errs, []);
      await ctx.close();
    } finally {
      await browser.close();
      srv.close();
    }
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
