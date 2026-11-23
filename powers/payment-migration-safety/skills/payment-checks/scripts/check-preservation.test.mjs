// Tests for check-preservation.mjs on tiny synthetic data. No dependencies.
// Run: node check-preservation.test.mjs
import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';

const script = join(dirname(fileURLToPath(import.meta.url)), 'check-preservation.mjs');
const dir = mkdtempSync(join(tmpdir(), 'check-preservation-'));

const ALLOWED = ['Cdtr/TwnNm', 'Cdtr/Ctry'];
const BEFORE = { 'Amt': '10.00', 'Amt/@Ccy': 'EUR', 'Cdtr/Nm': 'MADE UP NAME', 'Cdtr/AdrLine[0]': '1 MADE UP ST' };
const GOOD_AFTER = { ...BEFORE, 'Cdtr/TwnNm': 'Faketown', 'Cdtr/Ctry': 'PT' };

let n = 0;
function run(name, before, after, allowed = ALLOWED) {
  n += 1;
  const files = ['before', 'after', 'allowed'].map((k) => join(dir, `${n}-${k}.json`));
  writeFileSync(files[0], JSON.stringify(before));
  writeFileSync(files[1], JSON.stringify(after));
  writeFileSync(files[2], JSON.stringify(allowed));
  const r = spawnSync(process.execPath, [script, ...files], { encoding: 'utf8' });
  return { name, code: r.status, out: r.stdout + r.stderr };
}

const results = [];
function test(name, fn) {
  try {
    fn();
    results.push(`ok   ${name}`);
  } catch (e) {
    results.push(`FAIL ${name}: ${e.message}`);
  }
}

test('passes on good data (only allowed paths added)', () => {
  const r = run('good', BEFORE, GOOD_AFTER);
  assert.equal(r.code, 0, r.out);
  assert.match(r.out, /Compared: 6, changed: 2, unchanged: 4/);
  assert.match(r.out, /Cdtr\/TwnNm/);
  assert.match(r.out, /PASS/);
});

test('passes when nothing changed', () => {
  const r = run('same', BEFORE, BEFORE);
  assert.equal(r.code, 0, r.out);
  assert.match(r.out, /Compared: 4, changed: 0, unchanged: 4/);
});

test('(a) fails and names the path when a path is deleted', () => {
  const after = { ...GOOD_AFTER };
  delete after['Cdtr/AdrLine[0]'];
  const r = run('deleted', BEFORE, after);
  assert.equal(r.code, 1, r.out);
  assert.match(r.out, /Compared: 6, changed: 3, unchanged: 3/);
  assert.match(r.out, /FAIL changed outside the allowed list: Cdtr\/AdrLine\[0\] before "1 MADE UP ST" after \(absent\)/);
});

test('(b) fails and names the path when a value changes outside the allowed list', () => {
  const r = run('changed', BEFORE, { ...GOOD_AFTER, 'Amt': '100.00' });
  assert.equal(r.code, 1, r.out);
  assert.match(r.out, /FAIL changed outside the allowed list: Amt before "10.00" after "100.00"/);
});

test('(c) fails and names the path when an amount is a JSON number', () => {
  const r = run('number', BEFORE, { ...GOOD_AFTER, 'Amt': 10 });
  assert.equal(r.code, 1, r.out);
  assert.match(r.out, /FAIL after: value at Amt is a JSON number, expected a string/);
});

test('fails on a path added outside the allowed list', () => {
  const r = run('added', BEFORE, { ...GOOD_AFTER, 'Dbtr/Nm': 'EXTRA' });
  assert.equal(r.code, 1, r.out);
  assert.match(r.out, /Dbtr\/Nm before \(absent\) after "EXTRA"/);
});

rmSync(dir, { recursive: true, force: true });
console.log(results.join('\n'));
const failed = results.filter((l) => l.startsWith('FAIL')).length;
console.log(`${results.length - failed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
