#!/usr/bin/env node
// Task 7.3: prints "K of 3 cases match the expected values prepared independently of the translation; N property cases pass".
// K counts F04, F08 and F07 only, each only when every test in its oracle file passed (R38).
// N is the number of generated property cases that ran in passing property tests (numRuns per test).
// Usage: node scripts/coverage-line.mjs   (runs Vitest once with the JSON reporter)
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

export const ORACLES = {
  F04: ['tests/fixtures/f04.test.ts'],
  F08: ['tests/fixtures/f08.test.ts'],
  F07: ['tests/fixtures/f07.test.ts'],
};

const norm = (p) => p.replace(/\\/g, '/');

/** results: Vitest JSON report. propertyRuns: { [file]: { [testTitle]: numRuns } } */
export function coverageLine(results, propertyRuns) {
  const files = results.testResults ?? [];
  const byFile = (suffix) => files.find((f) => norm(f.name).endsWith(suffix));
  let k = 0;
  for (const oracleFiles of Object.values(ORACLES)) {
    const ok = oracleFiles.every((suffix) => {
      const f = byFile(suffix);
      const tests = f?.assertionResults ?? [];
      return f !== undefined && tests.length > 0 && tests.every((t) => t.status === 'passed');
    });
    if (ok) k += 1;
  }
  let n = 0;
  for (const [suffix, titles] of Object.entries(propertyRuns)) {
    const f = byFile(suffix);
    for (const t of f?.assertionResults ?? []) {
      if (t.status === 'passed' && titles[t.title] !== undefined) n += titles[t.title];
    }
  }
  return `${k} of 3 cases match the expected values prepared independently of the translation; ${n} property cases pass`;
}

/** Reads numRuns per property test from the test sources (it('<title>' ... { numRuns: N })). */
export function readPropertyRuns(root) {
  const out = {};
  const walk = (dir) => {
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      const p = join(dir, e.name);
      if (e.isDirectory()) walk(p);
      else if (e.name.endsWith('.property.test.ts')) {
        const src = readFileSync(p, 'utf8');
        const titles = {};
        for (const m of src.matchAll(/it\('([^']+)'[\s\S]*?numRuns:\s*([0-9]+)/g)) titles[m[1]] = Number.parseInt(m[2], 10);
        out[norm(p).slice(norm(root).length + 1)] = titles;
      }
    }
  };
  walk(join(root, 'src'));
  walk(join(root, 'tests'));
  return out;
}

const here = dirname(fileURLToPath(import.meta.url));
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const root = resolve(here, '..');
  const dir = mkdtempSync(join(tmpdir(), 'coverage-line-'));
  const out = join(dir, 'report.json');
  const r = spawnSync(process.execPath, [join(root, 'node_modules/vitest/vitest.mjs'), 'run', '--reporter=json', `--outputFile=${out}`], {
    cwd: root,
    encoding: 'utf8',
  });
  let results;
  try {
    results = JSON.parse(readFileSync(out, 'utf8'));
  } catch {
    console.error('Could not read the Vitest report.', r.stderr);
    process.exit(2);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
  console.log(coverageLine(results, readPropertyRuns(root)));
  process.exit(results.success ? 0 : 1);
}
