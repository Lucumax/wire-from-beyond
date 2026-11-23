#!/usr/bin/env node
// check-preservation.mjs: compare two path-to-string-value maps against an allowlist.
// Usage: node check-preservation.mjs <before.json> <after.json> <allowed.json>
// Exit 0: every changed path is allowed. Exit 1: a changed path is not allowed,
// or a value is not a string. Exit 2: wrong usage or unreadable input.
// No dependencies. Evidence, not proof.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export function readMap(label, data) {
  if (data === null || typeof data !== 'object' || Array.isArray(data)) {
    return { error: `${label}: expected a JSON object mapping paths to string values` };
  }
  for (const [path, value] of Object.entries(data)) {
    if (typeof value !== 'string') {
      return { error: `${label}: value at ${path} is a JSON ${value === null ? 'null' : typeof value}, expected a string`, path };
    }
  }
  return { map: data };
}

export function compare(before, after, allowed) {
  const allowedSet = new Set(allowed);
  const paths = [...new Set([...Object.keys(before), ...Object.keys(after)])].sort();
  const has = (m, p) => Object.prototype.hasOwnProperty.call(m, p);
  const changed = paths.filter((p) => !has(before, p) || !has(after, p) || before[p] !== after[p]);
  const firstBad = changed.find((p) => !allowedSet.has(p));
  return {
    changed,
    compared: paths.length,
    unchanged: paths.length - changed.length,
    violation: firstBad === undefined
      ? null
      : { path: firstBad, before: has(before, firstBad) ? before[firstBad] : null, after: has(after, firstBad) ? after[firstBad] : null },
  };
}

function load(file) {
  return JSON.parse(readFileSync(file, 'utf8'));
}

function show(v) {
  return v === null ? '(absent)' : JSON.stringify(v);
}

function main(argv) {
  if (argv.length !== 3) {
    console.error('Usage: node check-preservation.mjs <before.json> <after.json> <allowed.json>');
    return 2;
  }
  let raw;
  try {
    raw = argv.map(load);
  } catch (e) {
    console.error(`Cannot read input: ${e.message}`);
    return 2;
  }
  const [b, a, allowed] = raw;
  if (!Array.isArray(allowed) || !allowed.every((x) => typeof x === 'string')) {
    console.error('allowed: expected a JSON list of path strings');
    return 2;
  }
  const before = readMap('before', b);
  const after = readMap('after', a);
  for (const r of [before, after]) {
    if (r.error) {
      console.log(`FAIL ${r.error}`);
      return 1;
    }
  }
  const result = compare(before.map, after.map, allowed);
  console.log('Changed paths:');
  for (const p of result.changed) console.log(`  ${p}`);
  if (result.changed.length === 0) console.log('  (none)');
  console.log(`Compared: ${result.compared}, changed: ${result.changed.length}, unchanged: ${result.unchanged}`);
  if (result.violation) {
    const v = result.violation;
    console.log(`FAIL changed outside the allowed list: ${v.path} before ${show(v.before)} after ${show(v.after)}`);
    return 1;
  }
  console.log('PASS every changed path is in the allowed list');
  return 0;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exit(main(process.argv.slice(2)));
}
