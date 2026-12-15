#!/usr/bin/env node
// Enkle tester for valideringen og prislogikken. Kjør: node scripts/test.js
'use strict';
const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');
const core = require(path.join(__dirname, '..', 'js', 'core.js'));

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
  'planen i repoet er gyldig': () => {
    const r = spawnSync(process.execPath, [path.join(__dirname, 'validate.js')], { encoding: 'utf8' });
    assert.strictEqual(r.status, 0, r.stdout + r.stderr);
  },
};

let failed = 0;
for (const [name, fn] of Object.entries(tests)) {
  try { fn(); console.log(`ok   ${name}`); } catch (e) { failed++; console.log(`FEIL ${name}\n${e.message}`); }
}
fs.rmSync(dir, { recursive: true, force: true });
if (failed) { console.log(`${failed} test(er) feilet`); process.exit(1); }
console.log('Alle tester OK');
