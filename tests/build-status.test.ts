import { describe, expect, it } from 'vitest';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { parseCoverageOutput, readCoverageRun } from '../scripts/build-status.mjs';

const LINE = '3 of 3 cases match the expected values prepared independently of the translation; 2500 property cases pass';
const script = resolve(import.meta.dirname, '../scripts/build-status.mjs');

describe('build-status', () => {
  it('writes k and the line from the coverage result', () => {
    expect(parseCoverageOutput(`noise\n${LINE}\n`)).toEqual({ k: 3, line: LINE });
    expect(parseCoverageOutput('garbage\nnothing here\n')).toBeNull();
    expect(parseCoverageOutput('')).toBeNull();
  });

  it('a failed suite fails the status, even when the line looks good', () => {
    expect(readCoverageRun({ status: 1, stdout: `${LINE}\n` })).toEqual({
      ok: false,
      reason: 'the test suite failed (coverage script exit code 1)',
    });
    expect(readCoverageRun({ status: null, stdout: LINE, error: new Error('spawn failed') }).ok).toBe(false);
    expect(readCoverageRun({ status: 0, stdout: 'no line here' })).toEqual({ ok: false, reason: 'could not read the coverage line' });
    expect(readCoverageRun({ status: 0, stdout: `${LINE}\n` })).toEqual({ ok: true, parsed: { k: 3, line: LINE } });
  });

  describe('as a build step (prebuild)', () => {
    function run(coverageScriptBody: string) {
      const dir = mkdtempSync(join(tmpdir(), 'build-status-'));
      const fake = join(dir, 'coverage.mjs');
      const out = join(dir, 'status.json');
      writeFileSync(fake, coverageScriptBody);
      const r = spawnSync(process.execPath, [script], {
        encoding: 'utf8',
        env: { ...process.env, BUILD_STATUS_COVERAGE_SCRIPT: fake, BUILD_STATUS_OUT: out },
      });
      const written = existsSync(out) ? readFileSync(out, 'utf8') : null;
      rmSync(dir, { recursive: true, force: true });
      return { code: r.status, stderr: r.stderr, written };
    }

    it('exits non-zero and writes nothing when the coverage script exits 1 after printing a good line', () => {
      const r = run(`console.log(${JSON.stringify(LINE)}); process.exit(1);`);
      expect(r.code).toBe(1);
      expect(r.stderr).toContain('the test suite failed');
      expect(r.written).toBeNull();
    });

    it('exits 0 and writes the status when the coverage script succeeds', () => {
      const r = run(`console.log(${JSON.stringify(LINE)});`);
      expect(r.code).toBe(0);
      expect(JSON.parse(r.written as string)).toMatchObject({ k: 3, line: LINE });
    });
  });
});