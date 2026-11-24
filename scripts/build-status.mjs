#!/usr/bin/env node
// Runs scripts/coverage-line.mjs and writes src/ui/generated/build-status.json = { k, line, ranAt }.
import { spawnSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

/** Parses the last non-empty stdout line of coverage-line.mjs. Returns null when it has the wrong shape. */
export function parseCoverageOutput(stdout) {
  const lines = String(stdout).split(/\r?\n/).map((l) => l.trim()).filter((l) => l !== '');
  const line = lines[lines.length - 1];
  const m = line === undefined ? null : /^(\d) of 3 cases match/.exec(line);
  return m ? { k: Number.parseInt(m[1], 10), line } : null;
}

const self = fileURLToPath(import.meta.url);
if (process.argv[1] && resolve(process.argv[1]) === self) {
  const root = resolve(dirname(self), '..');
  const r = spawnSync(process.execPath, [join(root, 'scripts/coverage-line.mjs')], { cwd: root, encoding: 'utf8' });
  const parsed = parseCoverageOutput(r.stdout ?? '');
  if (!parsed) {
    console.error('build-status: could not read the coverage line.', r.stderr ?? '');
    process.exit(1);
  }
  const out = join(root, 'src/ui/generated/build-status.json');
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, JSON.stringify({ ...parsed, ranAt: new Date().toISOString() }, null, 2) + '\n');
  console.log(parsed.line);
}