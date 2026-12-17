#!/usr/bin/env node
/*
 * Validerer data/plan.json. Ingen avhengigheter.
 *   node scripts/validate.js [sti]
 * Avslutter med kode 1 ved feil. Advarsler stopper ikke.
 */
'use strict';

const fs = require('fs');
const path = require('path');
const core = require(path.join(__dirname, '..', 'js', 'core.js'));

const file = process.argv[2] || path.join(__dirname, '..', 'data', 'plan.json');
const dataDir = path.dirname(file);
const errors = [];
const warnings = [];
const err = (where, msg) => errors.push(`${where}: ${msg}`);
const warn = (where, msg) => warnings.push(`${where}: ${msg}`);

const TOP_FIELDS = ['trip', 'rates', 'items'];
const TRIP_FIELDS = ['name', 'start', 'end'];
const ITEM_FIELDS = ['id', 'type', 'status', 'title', 'date', 'time', 'end', 'endTime', 'place', 'lat', 'lng', 'ref', 'url', 'cost', 'note', 'about', 'pack'];
const TYPES = core.TYPE_KEYS;
const CURRENCIES = ['NOK', 'MXN', 'USD', 'EUR'];
const MEXICO = { minLat: 14.3, maxLat: 32.8, minLng: -118.5, maxLng: -86.5 };

const empty = (v) => v === undefined || v === null || v === '';
const validDate = (s) => core.isDate(s);
const validTime = (s) => core.isTime(s);

function checkString(where, field, v) {
  if (!empty(v) && typeof v !== 'string') err(where, `«${field}» skal være tekst, fikk ${JSON.stringify(v)}`);
}
function checkDate(where, field, v) {
  if (empty(v)) return;
  if (typeof v !== 'string' || !validDate(v)) err(where, `«${field}» skal være en gyldig dato på formen YYYY-MM-DD, fikk ${JSON.stringify(v)}`);
}
function checkTime(where, field, v) {
  if (empty(v)) return;
  if (typeof v !== 'string' || !validTime(v)) err(where, `«${field}» skal være et klokkeslett på formen HH:MM (00:00–23:59), fikk ${JSON.stringify(v)}`);
}
function readJSON(f, fallback) {
  try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { return fallback; }
}

let text;
try {
  text = fs.readFileSync(file, 'utf8');
} catch (e) {
  console.error(`Fant ikke ${file}: ${e.message}`);
  process.exit(1);
}

let plan;
try {
  plan = JSON.parse(text);
} catch (e) {
  console.error(`Ugyldig JSON i ${file}: ${e.message}`);
  process.exit(1);
}

if (!plan || typeof plan !== 'object' || Array.isArray(plan)) {
  console.error('Toppnivået skal være et objekt med «trip», «rates» og «items».');
  process.exit(1);
}
if (text !== JSON.stringify(plan, null, 2) + '\n') {
  warn('format', 'filen er ikke formatert med 2 mellomrom og linjeskift til slutt. Kjør: node scripts/format.js');
}

for (const k of Object.keys(plan)) {
  if (!TOP_FIELDS.includes(k)) err('toppnivå', `ukjent felt «${k}» (lovlige: ${TOP_FIELDS.join(', ')})`);
}

const airports = readJSON(path.join(dataDir, 'airports.json'), {});

// ---- trip ----
const trip = plan.trip;
if (!trip || typeof trip !== 'object' || Array.isArray(trip)) {
  err('trip', 'mangler eller er ikke et objekt');
} else {
  for (const k of Object.keys(trip)) if (!TRIP_FIELDS.includes(k)) err('trip', `ukjent felt «${k}»`);
  checkString('trip', 'name', trip.name);
  checkDate('trip', 'start', trip.start);
  checkDate('trip', 'end', trip.end);
  if (!empty(trip.start) && !empty(trip.end) && validDate(trip.start) && validDate(trip.end) && trip.end < trip.start) {
    err('trip', `«end» (${trip.end}) er før «start» (${trip.start})`);
  }
}

// ---- rates ----
const rates = plan.rates;
if (rates !== undefined) {
  if (!rates || typeof rates !== 'object' || Array.isArray(rates)) err('rates', 'skal være et objekt');
  else {
    for (const k of Object.keys(rates)) if (!['date', 'source', 'toNOK'].includes(k)) err('rates', `ukjent felt «${k}»`);
    checkDate('rates', 'date', rates.date);
    if (!rates.toNOK || typeof rates.toNOK !== 'object') err('rates', '«toNOK» mangler, f.eks. { "MXN": 0.51, "USD": 10.1 }');
    else for (const [c, v] of Object.entries(rates.toNOK)) {
      if (!CURRENCIES.includes(c)) err('rates', `ukjent valuta «${c}» (lovlige: ${CURRENCIES.join(', ')})`);
      if (typeof v !== 'number' || !(v > 0)) err('rates', `kursen for ${c} skal være et positivt tall (NOK for 1 ${c})`);
    }
  }
}

// ---- items ----
const items = plan.items;
const PHONE = /(\+\d{1,3}[\s-]?)?\(?\d{2,4}\)?[\s-]\d{3,4}[\s-]\d{3,4}\b|\+\d{8,}/;
const EMAIL = /[\w.+-]+@[\w-]+\.[\w.]+/;
if (!Array.isArray(items)) {
  err('items', 'mangler eller er ikke en liste');
} else {
  const ids = new Map();
  items.forEach((it, i) => { if (it && typeof it.id === 'string') ids.set(it.id, ids.has(it.id) ? ids.get(it.id) : i); });
  const seen = new Map();
  items.forEach((it, i) => {
    let where = `items[${i}]`;
    if (!it || typeof it !== 'object' || Array.isArray(it)) { err(where, 'skal være et objekt'); return; }
    if (typeof it.id === 'string' && it.id) where += ` (${it.id})`;

    for (const k of Object.keys(it)) {
      if (!ITEM_FIELDS.includes(k)) err(where, `ukjent felt «${k}». Lovlige felt: ${ITEM_FIELDS.join(', ')}`);
    }

    // id
    if (empty(it.id) || typeof it.id !== 'string') err(where, '«id» mangler');
    else if (!/^[a-z0-9][a-z0-9-]*$/.test(it.id)) err(where, '«id» skal bare ha små bokstaver a–z, tall og bindestrek');
    else if (seen.has(it.id)) err(where, `«id» er brukt før (items[${seen.get(it.id)}])`);
    else seen.set(it.id, i);

    // type, status, tittel
    if (!TYPES.includes(it.type)) err(where, `«type» må være én av ${TYPES.join(', ')}, fikk ${JSON.stringify(it.type)}`);
    const statuses = it.type === 'oppgave' ? ['aktiv', 'gjort'] : ['booket', 'planlagt', 'ide'];
    if (!statuses.includes(it.status)) err(where, `«status» må være ${statuses.map((s) => `«${s}»`).join(' eller ')} for ${it.type === 'oppgave' ? 'oppgaver' : 'denne typen'}, fikk ${JSON.stringify(it.status)}`);
    if (empty(it.title) || typeof it.title !== 'string') err(where, '«title» mangler');

    // tekstfelt
    for (const f of ['place', 'ref', 'note', 'about']) checkString(where, f, it[f]);
    for (const f of ['title', 'place', 'note']) {
      if (typeof it[f] !== 'string') continue;
      if (EMAIL.test(it[f])) err(where, `«${f}» ser ut til å inneholde en e-postadresse. Repoet er offentlig; fjern den`);
      else if (PHONE.test(it[f])) warn(where, `«${f}» ser ut til å inneholde et telefonnummer. Repoet er offentlig; fjern det hvis det er det`);
    }
    if (it.type === 'fly' && !empty(it.ref)) err(where, '«ref» skal være tom for fly (bestillingskoden gir tilgang til å endre reisen, og repoet er offentlig)');

    // cost
    const c = it.cost;
    if (!empty(c)) {
      if (typeof c === 'string') {
        const parsed = core.normalizeCost(c);
        const how = parsed && parsed.amount != null ? `appen leser den som ${parsed.currency} ${parsed.amount}${parsed.paid ? ', betalt' : ''}` : 'appen finner ikke beløpet, så den kommer ikke med i budsjettet';
        warn(where, `«cost» er fritekst (${how}). Skriv den heller som { "amount": 123.45, "currency": "MXN", "paid": false, "note": "" }`);
      }
      else if (typeof c !== 'object' || Array.isArray(c)) err(where, '«cost» skal være "" eller et objekt med amount, currency, paid og note');
      else {
        for (const k of Object.keys(c)) if (!['amount', 'currency', 'paid', 'paidAmount', 'note'].includes(k)) err(where, `ukjent felt i «cost»: «${k}»`);
        if (!(c.amount === null || (typeof c.amount === 'number' && c.amount >= 0))) err(where, '«cost.amount» skal være et tall (punktum som desimaltegn) eller null');
        if (c.amount !== null && c.amount !== undefined && !CURRENCIES.includes(c.currency)) err(where, `«cost.currency» må være én av ${CURRENCIES.join(', ')}`);
        if (typeof c.paid !== 'boolean') err(where, '«cost.paid» skal være true (betalt) eller false (betales senere eller på stedet)');
        if (c.paidAmount !== undefined && c.paidAmount !== null) {
          if (typeof c.paidAmount !== 'number' || c.paidAmount < 0) err(where, '«cost.paidAmount» skal være et tall (det som er betalt så langt) eller null');
          else if (c.paid) warn(where, '«cost.paidAmount» brukes bare når «paid» er false (delvis betalt)');
          else if (typeof c.amount === 'number' && c.paidAmount > c.amount) err(where, '«cost.paidAmount» er større enn «cost.amount»');
        }
        if (!empty(c.note) && typeof c.note !== 'string') err(where, '«cost.note» skal være tekst');
        if (c.currency && c.currency !== 'NOK' && (!rates || !rates.toNOK || !rates.toNOK[c.currency])) warn(where, `ingen kurs for ${c.currency} i «rates.toNOK»; beløpet kommer ikke med i NOK-summen`);
      }
    }

    // pack
    if (it.pack !== undefined && (!Array.isArray(it.pack) || it.pack.some((x) => typeof x !== 'string' || !x.trim()))) err(where, '«pack» skal være en liste med tekst, f.eks. ["Pent antrekk"]');

    // about
    if (!empty(it.about) && typeof it.about === 'string' && !ids.has(it.about)) err(where, `«about» peker på «${it.about}», som ikke finnes`);

    // datoer og tider
    checkDate(where, 'date', it.date);
    checkDate(where, 'end', it.end);
    checkTime(where, 'time', it.time);
    checkTime(where, 'endTime', it.endTime);
    if (!empty(it.date) && !empty(it.end) && validDate(it.date) && validDate(it.end)) {
      if (it.end < it.date) err(where, `«end» (${it.end}) er før «date» (${it.date})`);
      if (it.end === it.date && validTime(it.time || '') && validTime(it.endTime || '') && it.endTime < it.time) {
        warn(where, `«endTime» (${it.endTime}) er før «time» (${it.time}) samme dag. Skal «end» være dagen etter?`);
      }
    }
    if (it.type === 'fly' && empty(it.end) && validTime(it.time || '') && validTime(it.endTime || '') && it.endTime < it.time) {
      warn(where, `ankomst ${it.endTime} er før avgang ${it.time}, men «end» er tom. Lander flyet neste dag? Sett «end»`);
    }
    if (it.type === 'oppgave') {
      if (empty(it.date)) warn(where, 'oppgave uten frist («date»). Den vises nederst i huskelista');
    } else {
      if (empty(it.date) && (!empty(it.time) || !empty(it.end))) warn(where, 'har klokkeslett eller sluttdato, men ingen «date». Den havner på ønskelista');
      if (it.type === 'hotell' && !empty(it.date) && empty(it.end)) warn(where, 'hotell uten utsjekksdato («end»). Appen regner med én natt');
      if (it.status === 'booket' && empty(it.date)) warn(where, 'er booket, men mangler dato');
      if (it.status === 'planlagt' && empty(it.date)) err(where, '«planlagt» krever «date». Uten dato skal status være «ide»');
    }

    // fly: flyplasskoder
    if (it.type === 'fly' && typeof it.place === 'string') {
      const codes = (it.place.match(/\(([A-Z]{3})\)/g) || []).map((x) => x.slice(1, 4));
      if (codes.length < 2) warn(where, '«place» for fly skal ha to flyplasskoder i parentes, f.eks. «Mexico by (MEX), terminal 2 → Oaxaca (OAX)». Da kan appen tegne flyruten');
      else codes.slice(0, 2).forEach((code) => { if (!airports[code]) warn(where, `flyplassen ${code} finnes ikke i data/airports.json. Legg den til (navn, by, lat, lng, tz, country)`); });
    }

    // url
    if (!empty(it.url)) {
      if (typeof it.url !== 'string' || !/^https?:\/\/\S+$/i.test(it.url)) err(where, `«url» skal starte med https:// eller http://, fikk ${JSON.stringify(it.url)}`);
    }

    // koordinater
    const hasLat = !empty(it.lat), hasLng = !empty(it.lng);
    if (hasLat !== hasLng) err(where, '«lat» og «lng» må enten begge være satt eller begge være tomme');
    if (hasLat && hasLng) {
      if (typeof it.lat !== 'number' || typeof it.lng !== 'number') {
        err(where, '«lat» og «lng» skal være tall, ikke tekst');
      } else if (Math.abs(it.lat) > 90 || Math.abs(it.lng) > 180) {
        err(where, `koordinatene (${it.lat}, ${it.lng}) er ugyldige`);
      } else {
        const inMexico = it.lat >= MEXICO.minLat && it.lat <= MEXICO.maxLat && it.lng >= MEXICO.minLng && it.lng <= MEXICO.maxLng;
        if (!inMexico && it.type !== 'fly') {
          const hint = it.lng > 0 ? ' Lengdegrad skal være negativ i Mexico. Har du byttet fortegn?' : (Math.abs(it.lat) > 80 || it.lat < 0 ? ' Har du byttet om lat og lng?' : '');
          err(where, `koordinatene (${it.lat}, ${it.lng}) ligger utenfor Mexico.${hint}`);
        }
      }
    } else if (!['annet', 'fly', 'oppgave'].includes(it.type)) {
      warn(where, 'mangler koordinater, så den vises ikke på kartet');
    }

    // innenfor turen?
    if (it.type !== 'oppgave' && trip && validDate(trip.start || '') && validDate(trip.end || '') && validDate(it.date || '')) {
      if (it.date < trip.start || it.date > trip.end) warn(where, `datoen ${it.date} er utenfor turen (${trip.start}–${trip.end})`);
    }
  });
}

// ---- konflikter og genererte filer (bare når resten er gyldig) ----
if (!errors.length && Array.isArray(items)) {
  const model = core.build(plan, airports);
  core.conflicts(model).forEach((c) => warn('konflikt', c.msg));
  const routes = readJSON(path.join(dataDir, 'routes.json'), null);
  if (routes) {
    const missing = model.legs.filter((l) => !routes.routes || !routes.routes[l.key]);
    if (missing.length) warn('ruter', `${missing.length} etappe(r) mangler i data/routes.json (appen viser anslag). Kjør: node scripts/oppdater.js`);
  }
}

// ---- lenke-innboksen (data/lenker.json): bare advarsler, den stopper aldri planen ----
{
  const lf = path.join(dataDir, 'lenker.json');
  if (fs.existsSync(lf)) {
    let doc = null;
    try { doc = JSON.parse(fs.readFileSync(lf, 'utf8')); } catch (e) { warn('data/lenker.json', 'er ikke gyldig JSON'); }
    if (doc) {
      const r = require(path.join(__dirname, '..', 'js', 'lenker.js')).check(doc);
      r.errors.concat(r.warnings).forEach((m) => warnings.push(m));
    }
  }
}

// ---- rapport ----
const shown = path.relative(process.cwd(), file).startsWith('..') ? file : path.relative(process.cwd(), file);
const n = Array.isArray(items) ? items.length : 0;
if (warnings.length) {
  console.log(`Advarsler (${warnings.length}):`);
  warnings.forEach((w) => console.log(`  - ${w}`));
}
if (errors.length) {
  console.error(`\nFeil (${errors.length}) i ${shown}:`);
  errors.forEach((e) => console.error(`  - ${e}`));
  process.exit(1);
}
console.log(`OK: ${shown} er gyldig (${n} ${n === 1 ? 'oppføring' : 'oppføringer'}).`);
