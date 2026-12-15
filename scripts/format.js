#!/usr/bin/env node
/* Formaterer data/plan.json likt hver gang: 2 mellomrom, UTF-8, linjeskift til slutt. */
'use strict';
const { p, readJSON, writeJSON } = require('./lib');
const f = p('data', 'plan.json');
console.log(writeJSON(f, readJSON(f)) ? 'data/plan.json formatert.' : 'data/plan.json var allerede riktig formatert.');
