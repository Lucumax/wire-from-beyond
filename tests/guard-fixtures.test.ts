// Self-test of the HK1 script with piped hook JSON. It never touches fixtures/ or expected/:
// the payloads only name those paths, and the log goes to a temporary file.
import { describe, expect, it } from 'vitest';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const script = resolve(root, 'scripts/guard-fixtures.mjs');

function run(payload: unknown) {
  const dir = mkdtempSync(join(tmpdir(), 'hk1-'));
  const log = join(dir, 'log.md');
  const r = spawnSync(process.execPath, [script], {
    input: JSON.stringify(payload),
    encoding: 'utf8',
    cwd: root,
    env: { ...process.env, HK1_LOG_FILE: log },
  });
  const logText = readFileSync(log, 'utf8');
  rmSync(dir, { recursive: true, force: true });
  return { code: r.status, stderr: r.stderr, log: logText };
}

describe('HK1 guard script', () => {
  it('blocks a write under fixtures/ with exit 2 and the message', () => {
    const r = run({ hook_event_name: 'PreToolUse', tool_name: 'str_replace', tool_input: { path: 'fixtures/hook-probe.txt', oldStr: 'SECRET', newStr: 'x' } });
    expect(r.code).toBe(2);
    expect(r.stderr).toContain('Fixtures and expected outputs are read-only. Fix the code or the requirement, not the data.');
    expect(r.log).toMatch(/\| HK1 \| str_replace \| keys: path,oldStr,newStr \| blocked\n$/);
  });

  it('blocks an absolute Windows path under expected/', () => {
    const r = run({ tool_name: 'fs_write', tool_input: { path: `${root}\\expected\\returns\\x.json`, text: 'x' } });
    expect(r.code).toBe(2);
  });

  it('allows a write elsewhere, even when its text mentions fixtures/', () => {
    const r = run({ tool_name: 'fs_write', tool_input: { path: 'src/core/x.ts', text: 'see fixtures/mt103' } });
    expect(r.code).toBe(0);
    expect(r.log).toMatch(/\| allowed\n$/);
  });

  it('never logs a value from tool_input', () => {
    const r = run({ tool_name: 'str_replace', tool_input: { path: 'fixtures/a.txt', oldStr: 'SECRET-OLD', newStr: 'SECRET-NEW' } });
    expect(r.log).not.toContain('SECRET');
    expect(r.log).not.toContain('fixtures/a.txt');
  });

  it('allows and logs when stdin is not JSON', () => {
    const dir = mkdtempSync(join(tmpdir(), 'hk1-'));
    const log = join(dir, 'log.md');
    const r = spawnSync(process.execPath, [script], { input: 'not json', encoding: 'utf8', env: { ...process.env, HK1_LOG_FILE: log } });
    expect(r.status).toBe(0);
    expect(readFileSync(log, 'utf8')).toMatch(/\| unknown \| keys: - \| allowed\n$/);
    rmSync(dir, { recursive: true, force: true });
  });
});
