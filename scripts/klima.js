#!/usr/bin/env node
/*
 * Klimanormaler per hotell og dag i turen (snitt for 2016–2025), lagret i data/klima.json.
 * Appen viser dette når datoen er utenfor værvarselet (16 dager), og bytter til ekte varsel
 * fra Open-Meteo når turen nærmer seg.
 *   node scripts/klima.js
 * Data: Open-Meteo historisk vær (ERA5), CC BY 4.0, https://open-meteo.com/
 */
'use strict';

const { core, p, readJSON, writeJSON, loadPlan, sleep, getJSON } = require('./lib');

const FILE = p('data', 'klima.json');
const YEARS = [2016, 2025];
const WINDOW = 3; // ± dager for utjevning

(async () => {
  const { plan, airports } = loadPlan();
  const model = core.build(plan, airports);
  const old = readJSON(FILE, { places: {} });
  const places = {};
  const hotels = model.hotels.filter((h) => h.hasPos);
  for (const h of hotels) {
    const days = [];
    for (let d = h.date; d <= h.checkout; d = core.addDays(d, 1)) days.push(d.slice(5));
    const key = h.id;
    const prev = old.places && old.places[key];
    if (prev && prev.lat === h.lat && prev.lng === h.lng && days.every((d) => prev.days[d])) { places[key] = prev; continue; }
    const url = 'https://archive-api.open-meteo.com/v1/archive?' + new URLSearchParams({
      latitude: h.lat.toFixed(3), longitude: h.lng.toFixed(3),
      start_date: `${YEARS[0]}-01-01`, end_date: `${YEARS[1]}-12-31`,
      daily: 'temperature_2m_max,temperature_2m_min,precipitation_sum', timezone: core.MX_TZ,
    });
    try {
      const j = await getJSON(url);
      const t = j.daily.time, mx = j.daily.temperature_2m_max, mn = j.daily.temperature_2m_min, pr = j.daily.precipitation_sum;
      const out = {};
      days.forEach((md) => {
        let sMax = 0, sMin = 0, n = 0, wet = 0;
        for (let i = 0; i < t.length; i++) {
          const yy = t[i].slice(0, 4);
          const center = core.utc(`${yy}-${md}`);
          if (isNaN(center)) continue;
          const diff = Math.abs(core.utc(t[i]) - center) / 864e5;
          if (diff > WINDOW || mx[i] == null || mn[i] == null) continue;
          sMax += mx[i]; sMin += mn[i]; n++;
          if ((pr[i] || 0) >= 1) wet++;
        }
        if (n) out[md] = [Math.round(sMax / n), Math.round(sMin / n), Math.round((wet / n) * 100)];
      });
      places[key] = { title: h.title, lat: h.lat, lng: h.lng, days: out };
      console.log(`  ${h.title}: ${Object.keys(out).length} dager`);
      await sleep(1500);
    } catch (e) {
      console.warn(`  Fikk ikke klimadata for ${h.title} (${e.message}).`);
      if (prev) places[key] = prev;
    }
  }
  const changed = writeJSON(FILE, {
    note: 'Generert av scripts/klima.js. Snitt for samme dato ±3 dager, 2016–2025: [maks °C, min °C, % dager med minst 1 mm regn]. Data: Open-Meteo (ERA5), CC BY 4.0.',
    places,
  });
  console.log(`Klima: ${Object.keys(places).length} steder.${changed ? ' data/klima.json oppdatert.' : ''}`);
})().catch((e) => { console.error(e); process.exit(1); });
