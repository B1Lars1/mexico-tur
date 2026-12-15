#!/usr/bin/env node
/*
 * Validerer data/plan.json. Ingen avhengigheter.
 *   node scripts/validate.js [sti]
 * Avslutter med kode 1 ved feil. Advarsler stopper ikke.
 */
'use strict';

const fs = require('fs');
const path = require('path');

const file = process.argv[2] || path.join(__dirname, '..', 'data', 'plan.json');
const errors = [];
const warnings = [];
const err = (where, msg) => errors.push(`${where}: ${msg}`);
const warn = (where, msg) => warnings.push(`${where}: ${msg}`);

const TRIP_FIELDS = ['name', 'start', 'end'];
const ITEM_FIELDS = ['id', 'type', 'status', 'title', 'date', 'time', 'end', 'endTime', 'place', 'lat', 'lng', 'ref', 'url', 'cost', 'note'];
const TYPES = ['fly', 'hotell', 'restaurant', 'aktivitet', 'transport', 'annet'];
const STATUSES = ['booket', 'ide'];
// Romslig boks rundt Mexico (inkl. Isla Guadalupe og Cozumel)
const MEXICO = { minLat: 14.3, maxLat: 32.8, minLng: -118.5, maxLng: -86.5 };

const empty = (v) => v === undefined || v === null || v === '';

function validDate(s) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  if (!m) return false;
  const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  return d.getUTCFullYear() === +m[1] && d.getUTCMonth() === +m[2] - 1 && d.getUTCDate() === +m[3];
}
const validTime = (s) => /^([01]\d|2[0-3]):[0-5]\d$/.test(s);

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
  console.error('Toppnivået skal være et objekt med «trip» og «items».');
  process.exit(1);
}

for (const k of Object.keys(plan)) {
  if (k !== 'trip' && k !== 'items') err('toppnivå', `ukjent felt «${k}» (bare «trip» og «items» er lov)`);
}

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

// ---- items ----
const items = plan.items;
if (!Array.isArray(items)) {
  err('items', 'mangler eller er ikke en liste');
} else {
  const ids = new Map();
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
    else if (ids.has(it.id)) err(where, `«id» er brukt før (items[${ids.get(it.id)}])`);
    else ids.set(it.id, i);

    // type, status, tittel
    if (!TYPES.includes(it.type)) err(where, `«type» må være én av ${TYPES.join(', ')}, fikk ${JSON.stringify(it.type)}`);
    if (!STATUSES.includes(it.status)) err(where, `«status» må være «booket» eller «ide», fikk ${JSON.stringify(it.status)}`);
    if (empty(it.title) || typeof it.title !== 'string') err(where, '«title» mangler');

    // tekstfelt
    for (const f of ['place', 'ref', 'note']) checkString(where, f, it[f]);
    if (!empty(it.cost) && typeof it.cost !== 'string' && typeof it.cost !== 'number') err(where, '«cost» skal være tekst eller tall');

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
    if (empty(it.date) && (!empty(it.time) || !empty(it.end))) warn(where, 'har klokkeslett eller sluttdato, men ingen «date». Den havner på ønskelista');
    if (it.type === 'hotell' && !empty(it.date) && empty(it.end)) warn(where, 'hotell uten utsjekksdato («end»). Appen regner med én natt');
    if (it.status === 'booket' && empty(it.date)) warn(where, 'er booket, men mangler dato');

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
    } else if (it.type !== 'annet' && it.type !== 'fly') {
      warn(where, 'mangler koordinater, så den vises ikke på kartet');
    }

    // innenfor turen?
    if (trip && validDate(trip.start || '') && validDate(trip.end || '') && validDate(it.date || '')) {
      if (it.date < trip.start || it.date > trip.end) warn(where, `datoen ${it.date} er utenfor turen (${trip.start}–${trip.end})`);
    }
  });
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
console.log(`OK: ${shown} er gyldig (${n} ${n === 1 ? 'avtale' : 'avtaler'}).`);
