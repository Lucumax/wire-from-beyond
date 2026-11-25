#!/usr/bin/env node
// Runs scripts/coverage-line.mjs and writes src/ui/generated/build-status.json = { k, line, ranAt }.
// The build must not pass after a failed suite: a non-zero exit from coverage-line.mjs fails this script,
// whatever its output says (it can print a good-looking line and still exit 1 when any test fails).
// Test hooks (environment): BUILD_STATUS_COVERAGE_SCRIPT, BUILD_STATUS_OUT.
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

/** Decides from a finished coverage run: { ok: true, parsed } or { ok: false, reason }. */
export function readCoverageRun(run) {
  if (run.error) return { ok: false, reason: `could not run the coverage script: ${run.error.message}` };
  if (run.status !== 0) return { ok: false, reason: `the test suite failed (coverage script exit code ${run.status})` };
  const parsed = parseCoverageOutput(run.stdout ?? '');
  if (!parsed) return { ok: false, reason: 'could not read the coverage line' };
  return { ok: true, parsed };
}

const self = fileURLToPath(import.meta.url);
if (process.argv[1] && resolve(process.argv[1]) === self) {
  const root = resolve(dirname(self), '..');
  const script = process.env.BUILD_STATUS_COVERAGE_SCRIPT ?? join(root, 'scripts/coverage-line.mjs');
  const run = spawnSync(process.execPath, [script], { cwd: root, encoding: 'utf8' });
  const result = readCoverageRun(run);
  if (!result.ok) {
    console.error(`build-status: ${result.reason}.`, run.stderr ?? '');
    process.exit(1);
  }
  const out = process.env.BUILD_STATUS_OUT ?? join(root, 'src/ui/generated/build-status.json');
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, JSON.stringify({ ...result.parsed, ranAt: new Date().toISOString() }, null, 2) + '\n');
  console.log(result.parsed.line);
}