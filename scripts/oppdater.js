#!/usr/bin/env node
/*
 * Kjør etter hver endring i data/plan.json:
 *   node scripts/oppdater.js
 * 1. validerer planen, 2. henter ruter som mangler (data/routes.json),
 * 3. henter klimanormaler som mangler (data/klima.json), 4. lager kalender.ics.
 * Steg 2–3 trenger nett; feiler de, går resten videre (appen bruker anslag).
 * GitHub Action «Oppdater plan» kjører det samme ved push til main.
 */
'use strict';

const { spawnSync } = require('child_process');
const path = require('path');

const env = { ...process.env, NODE_USE_ENV_PROXY: process.env.NODE_USE_ENV_PROXY || '1', NODE_NO_WARNINGS: '1' };
const run = (script, args = []) => spawnSync(process.execPath, [path.join(__dirname, script), ...args], { stdio: 'inherit', env }).status;

if (run('validate.js') !== 0) { console.error('\nRett feilene over først.'); process.exit(1); }
run('routes.js');
run('klima.js');
if (run('ics.js') !== 0) process.exit(1);
run('validate.js');
