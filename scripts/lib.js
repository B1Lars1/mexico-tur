/* Felles hjelpere for skriptene. Ingen avhengigheter. */
'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const UA = 'mexico-tur-reiseplan (https://github.com/B1Lars1/mexico-tur)';
const core = require(path.join(ROOT, 'js', 'core.js'));

const p = (...a) => path.join(ROOT, ...a);
function readJSON(file, fallback) {
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch (e) {
    if (fallback !== undefined && e.code === 'ENOENT') return fallback;
    throw e;
  }
}
// Samme format som før: 2 mellomrom, UTF-8, linjeskift til slutt
function writeJSON(file, data) {
  const text = JSON.stringify(data, null, 2) + '\n';
  const old = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : null;
  if (old === text) return false;
  fs.writeFileSync(file, text);
  return true;
}
function loadPlan() {
  return { plan: readJSON(p('data', 'plan.json')), airports: readJSON(p('data', 'airports.json'), {}) };
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function getJSON(url, tries = 3) {
  let last;
  for (let i = 0; i < tries; i++) {
    try {
      const res = await fetch(url, { headers: { 'User-Agent': UA, Accept: 'application/json' } });
      if (res.ok) return await res.json();
      last = new Error(`HTTP ${res.status}`);
      if (res.status < 500 && res.status !== 429) break;
    } catch (e) { last = e; }
    await sleep(1500 * (i + 1));
  }
  throw last;
}

module.exports = { ROOT, UA, core, p, readJSON, writeJSON, loadPlan, sleep, getJSON };
