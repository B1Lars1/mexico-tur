#!/usr/bin/env node
/*
 * Henter dagens valutakurser fra Norges Bank og lagrer dem i data/plan.json (rates).
 *   node scripts/kurser.js
 * Kilde: https://data.norges-bank.no (Norges Banks valutakurser, midtkurs).
 */
'use strict';
const { p, readJSON, writeJSON, getJSON } = require('./lib');

(async () => {
  const url = 'https://data.norges-bank.no/api/data/EXR/B.USD+MXN+EUR.NOK.SP?format=sdmx-json&lastNObservations=1&locale=no';
  const j = await getJSON(url);
  const s = j.data.structure;
  const curDim = s.dimensions.series.find((d) => d.id === 'BASE_CUR');
  const dates = s.dimensions.observation[0].values;
  const toNOK = {};
  let date = '';
  for (const [key, ser] of Object.entries(j.data.dataSets[0].series)) {
    const cur = curDim.values[+key.split(':')[curDim.keyPosition]].id;
    const mult = Number((ser.attributes && s.attributes.series.find((a) => a.id === 'UNIT_MULT').values[ser.attributes[s.attributes.series.findIndex((a) => a.id === 'UNIT_MULT')]].id) || 0);
    const [idx, [v]] = Object.entries(ser.observations)[0];
    toNOK[cur] = +(Number(v) / 10 ** mult).toFixed(6);
    date = dates[+idx].id;
  }
  const f = p('data', 'plan.json');
  const plan = readJSON(f);
  const out = { trip: plan.trip, rates: { date, source: 'Norges Bank', toNOK }, items: plan.items };
  for (const k of Object.keys(plan)) if (!(k in out)) out[k] = plan[k];
  writeJSON(f, out);
  console.log(`Kurser per ${date}: ${Object.entries(toNOK).map(([c, v]) => `1 ${c} = ${v} NOK`).join(', ')}`);
})().catch((e) => { console.error(`Fikk ikke hentet kurser: ${e.message}`); process.exit(1); });
