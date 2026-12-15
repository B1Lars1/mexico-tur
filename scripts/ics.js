#!/usr/bin/env node
/*
 * Lager kalender.ics fra data/plan.json, til abonnement i Kalender-appen (webcal://).
 *   node scripts/ics.js
 * Tider står i stedets egen tidssone (TZID). Bestillingskoder for fly kommer aldri med.
 */
'use strict';

const fs = require('fs');
const { core, p, loadPlan } = require('./lib');

const FILE = p('kalender.ics');
const APP = 'https://b1lars1.github.io/mexico-tur/';
const STAMP = '20261215T000000Z'; // fast, så filen bare endres når planen endres

// Tidssoner med reglene som gjelder i 2027
const VTZ = {
  'America/Mexico_City': ['BEGIN:STANDARD', 'DTSTART:19700101T000000', 'TZOFFSETFROM:-0600', 'TZOFFSETTO:-0600', 'TZNAME:CST', 'END:STANDARD'],
  'America/Cancun': ['BEGIN:STANDARD', 'DTSTART:19700101T000000', 'TZOFFSETFROM:-0500', 'TZOFFSETTO:-0500', 'TZNAME:EST', 'END:STANDARD'],
  'Europe/Oslo': cet(),
  'Europe/Amsterdam': cet(),
  'Europe/London': [
    'BEGIN:DAYLIGHT', 'DTSTART:19700329T010000', 'TZOFFSETFROM:+0000', 'TZOFFSETTO:+0100', 'TZNAME:BST', 'RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU', 'END:DAYLIGHT',
    'BEGIN:STANDARD', 'DTSTART:19701025T020000', 'TZOFFSETFROM:+0100', 'TZOFFSETTO:+0000', 'TZNAME:GMT', 'RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU', 'END:STANDARD',
  ],
};
function cet() {
  return [
    'BEGIN:DAYLIGHT', 'DTSTART:19700329T020000', 'TZOFFSETFROM:+0100', 'TZOFFSETTO:+0200', 'TZNAME:CEST', 'RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU', 'END:DAYLIGHT',
    'BEGIN:STANDARD', 'DTSTART:19701025T030000', 'TZOFFSETFROM:+0200', 'TZOFFSETTO:+0100', 'TZNAME:CET', 'RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU', 'END:STANDARD',
  ];
}

const esc = (s) => String(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
// Bretting på 75 oktetter, uten å dele UTF-8-tegn
function fold(line) {
  const out = [];
  let cur = '', bytes = 0;
  for (const ch of line) {
    const b = Buffer.byteLength(ch);
    if (bytes + b > (out.length ? 74 : 75)) { out.push(cur); cur = ''; bytes = 0; }
    cur += ch; bytes += b;
  }
  out.push(cur);
  return out.join('\r\n ');
}
const d8 = (d) => d.replace(/-/g, '');
const dt = (d, t) => `${d8(d)}T${t.replace(':', '')}00`;
const used = new Set();
function when(prop, date, time, tz) {
  if (VTZ[tz]) { used.add(tz); return `${prop};TZID=${tz}:${dt(date, time)}`; }
  const e = new Date(core.zoned(date, time, tz)).toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z';
  return `${prop}:${e}`;
}
const plus = (date, time, min) => {
  const m = core.toMin(time) + min;
  return { date: core.addDays(date, Math.floor(m / 1440)), time: core.fromMin(m) };
};

const { plan, airports } = loadPlan();
const model = core.build(plan, airports);
const events = [];

model.items.forEach((it) => {
  if (!it.date || it.status === 'ide') return;
  const ev = ['BEGIN:VEVENT', `UID:${it.id}@mexico-tur`, `DTSTAMP:${STAMP}`];
  const desc = [];
  let summary = it.title;
  if (it.type === 'fly') {
    const f = it.flight;
    if (it.time) {
      ev.push(when('DTSTART', it.date, it.time, it.tz));
      if (it.endTime) ev.push(when('DTEND', it.arrDate, it.endTime, it.endTz));
      else { ev.push(when('DTEND', ...Object.values(plus(it.date, it.time, 60)), it.tz)); desc.push('Ankomsttiden er ikke oppgitt.'); }
    } else {
      ev.push(`DTSTART;VALUE=DATE:${d8(it.date)}`, `DTEND;VALUE=DATE:${d8(core.addDays(it.date, 1))}`);
    }
    if (f && f.no) desc.push(`Flystatus: https://www.flightradar24.com/data/flights/${f.carrier.toLowerCase()}${f.number}`);
  } else if (it.type === 'hotell') {
    summary = `${it.title} (hotell)`;
    ev.push(`DTSTART;VALUE=DATE:${d8(it.date)}`, `DTEND;VALUE=DATE:${d8(it.checkout)}`, 'TRANSP:TRANSPARENT');
    desc.push(`Innsjekk ${it.date}${it.time ? ' kl. ' + it.time : ''}. Utsjekk ${it.checkout}${it.endTime ? ' kl. ' + it.endTime : ''}.`);
  } else if (it.type === 'oppgave') {
    summary = /^(siste|frist)/i.test(it.title) ? it.title : `Frist: ${it.title}`;
    // Fristen gjelder i tidssonen til det den handler om (f.eks. restauranten)
    const rel = model.byId.get(it.about);
    const tz = rel ? rel.tz : (model.range && it.date < model.range.start ? core.HOME_TZ : it.tz);
    if (it.time) ev.push(when('DTSTART', it.date, it.time, tz), 'DURATION:PT15M');
    else ev.push(`DTSTART;VALUE=DATE:${d8(it.date)}`, `DTEND;VALUE=DATE:${d8(core.addDays(it.date, 1))}`, 'TRANSP:TRANSPARENT');
    if (it.status === 'gjort') summary += ' (gjort)';
  } else {
    if (it.time) {
      ev.push(when('DTSTART', it.date, it.time, it.tz));
      if (it.endTime) ev.push(when('DTEND', it.end || it.date, it.endTime, it.tz));
      else ev.push('DURATION:PT2H');
    } else {
      const last = it.end && it.end > it.date ? core.addDays(it.end, 1) : core.addDays(it.date, 1);
      ev.push(`DTSTART;VALUE=DATE:${d8(it.date)}`, `DTEND;VALUE=DATE:${d8(last)}`);
    }
  }
  ev.splice(3, 0, `SUMMARY:${esc(summary)}`);
  if (it.place) ev.push(`LOCATION:${esc(it.place)}`);
  if (it.hasPos && it.type !== 'fly') ev.push(`GEO:${it.lat};${it.lng}`);
  if (it.ref && it.type !== 'fly') desc.push(`Ref. ${it.ref}`);
  if (it.note) desc.push(it.note);
  if (it.pack.length) desc.push(`Husk: ${it.pack.join(', ')}`);
  desc.push(`${APP}#${it.id}`);
  ev.push(`DESCRIPTION:${esc(desc.join('\n\n'))}`);
  ev.push(`URL:${APP}#${it.id}`, 'END:VEVENT');
  events.push(ev);
});

const tzBlocks = [...used].sort().map((tz) => ['BEGIN:VTIMEZONE', `TZID:${tz}`, ...VTZ[tz], 'END:VTIMEZONE']);
const lines = [
  'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//mexico-tur//reiseplan//NO', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
  `X-WR-CALNAME:${esc(model.trip.name || 'Mexico-tur')}`, 'X-WR-TIMEZONE:America/Mexico_City',
  'REFRESH-INTERVAL;VALUE=DURATION:PT6H', 'X-PUBLISHED-TTL:PT6H',
  ...tzBlocks.flat(), ...events.flat(), 'END:VCALENDAR',
];
const text = lines.map(fold).join('\r\n') + '\r\n';
const old = fs.existsSync(FILE) ? fs.readFileSync(FILE, 'utf8') : '';
if (old !== text) fs.writeFileSync(FILE, text);
console.log(`Kalender: ${events.length} hendelser.${old !== text ? ' kalender.ics oppdatert.' : ''}`);
