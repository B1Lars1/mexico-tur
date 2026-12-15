#!/usr/bin/env node
/*
 * Beregner gang- og kjøreruter mellom stedene i planen og lagrer dem i data/routes.json,
 * så appen kan vise ruter og reisetid uten nett.
 *   node scripts/routes.js          henter bare det som mangler
 *   node scripts/routes.js --alle   beregner alt på nytt
 *
 * Ruter: routing.openstreetmap.de (OSRM, OpenStreetMap-data, © OpenStreetMap-bidragsytere).
 * Få kall (ett i sekundet), egen User-Agent uten personopplysninger.
 * Feiler rutingen, lagres ingenting for den etappen; appen viser da et anslag ut fra luftlinje.
 */
'use strict';

const { core, p, readJSON, writeJSON, loadPlan, sleep, getJSON } = require('./lib');

const FILE = p('data', 'routes.json');
const BASE = { foot: 'https://routing.openstreetmap.de/routed-foot', car: 'https://routing.openstreetmap.de/routed-car' };
const all = process.argv.includes('--alle');

// Douglas–Peucker i meter (grov, men god nok for korte byruter)
function simplify(pts, tolM) {
  if (pts.length < 3) return pts;
  const lat0 = pts[0][1] * Math.PI / 180;
  const xy = pts.map(([lng, lat]) => [lng * 111320 * Math.cos(lat0), lat * 110540]);
  const keep = new Uint8Array(pts.length);
  keep[0] = keep[pts.length - 1] = 1;
  const stack = [[0, pts.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop();
    let best = -1, bi = -1;
    const [x1, y1] = xy[a], [x2, y2] = xy[b];
    const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy) || 1;
    for (let i = a + 1; i < b; i++) {
      const d = Math.abs(dy * xy[i][0] - dx * xy[i][1] + x2 * y1 - y2 * x1) / len;
      if (d > best) { best = d; bi = i; }
    }
    if (best > tolM) { keep[bi] = 1; stack.push([a, bi], [bi, b]); }
  }
  return pts.filter((_, i) => keep[i]);
}

async function route(mode, a, b) {
  const url = `${BASE[mode]}/route/v1/driving/${a.lng},${a.lat};${b.lng},${b.lat}?overview=full&geometries=polyline&steps=false`;
  const j = await getJSON(url);
  if (!j || j.code !== 'Ok' || !j.routes || !j.routes[0]) throw new Error(j && j.code ? j.code : 'ingen rute');
  const r = j.routes[0];
  const pts = simplify(core.decodePolyline(r.geometry), 4);
  return { mode, m: Math.round(r.distance), s: Math.round(r.duration), geom: core.encodePolyline(pts) };
}

(async () => {
  const { plan, airports } = loadPlan();
  const model = core.build(plan, airports);
  const old = readJSON(FILE, { routes: {} });
  const routes = {};
  let fetched = 0, failed = 0, kept = 0;
  for (const leg of model.legs) {
    if (routes[leg.key]) continue;
    const prev = old.routes && old.routes[leg.key];
    if (prev && !all) { routes[leg.key] = prev; kept++; continue; }
    const label = `${leg.day}: ${leg.from.title} → ${leg.to.title}`;
    try {
      let r = null;
      if (leg.kind !== 'car' && leg.straight * 1.3 <= core.WALK_MAX_KM) {
        r = await route('foot', leg.from, leg.to);
        await sleep(1100);
        if (r.m > core.WALK_MAX_KM * 1000) r = null;
      }
      if (!r) { r = await route('car', leg.from, leg.to); await sleep(1100); }
      routes[leg.key] = { from: leg.from.title, to: leg.to.title, ...r };
      fetched++;
      const min = r.mode === 'foot' ? Math.round(r.s / 60) : Math.round((r.s / 60) * core.CAR_FACTOR);
      console.log(`  ${r.mode === 'foot' ? 'gange' : 'bil  '} ${(r.m / 1000).toFixed(1).padStart(5)} km  ca. ${String(min).padStart(3)} min  ${label}`);
    } catch (e) {
      failed++;
      if (prev) routes[leg.key] = prev;
      console.warn(`  Fikk ikke rute (${e.message}): ${label}. Appen bruker et anslag.`);
    }
  }
  const out = {
    note: 'Generert av scripts/routes.js. Ikke rediger for hånd. Ruter: routing.openstreetmap.de, © OpenStreetMap-bidragsytere.',
    routes,
  };
  const changed = writeJSON(FILE, out);
  const dropped = Object.keys(old.routes || {}).filter((k) => !routes[k]).length;
  console.log(`Ruter: ${model.legs.length} etapper, ${fetched} hentet, ${kept} fra før, ${failed} feilet, ${dropped} fjernet.${changed ? ' data/routes.json oppdatert.' : ''}`);
})().catch((e) => { console.error(e); process.exit(1); });
