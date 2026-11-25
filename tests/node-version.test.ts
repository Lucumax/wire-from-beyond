// The Node range is stated once in package.json (engines) and must match what the README and DEPLOY.md tell people.
// The range comes from the strictest installed tool (jsdom ^22.22.2 || ^24.15.0 || >=26, Vitest ^22.12 || ^24 || >=26).
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const pkg = JSON.parse(readFileSync(resolve(root, 'package.json'), 'utf8')) as { engines?: { node?: string } };
const text = (f: string) => readFileSync(resolve(root, f), 'utf8');

/** Minimal check of the three clauses we use: ">=A <B || >=C <D || >=E". */
function satisfies(version: string, range: string): boolean {
  const v = version.replace(/^v/, '').split('.').map(Number) as [number, number, number];
  const cmp = (a: number[], b: number[]) => a[0]! - b[0]! || a[1]! - b[1]! || a[2]! - b[2]!;
  return range.split('||').some((clause) =>
    clause.trim().split(/\s+/).every((term) => {
      const m = /^(>=|<)(\d+)(?:\.(\d+))?(?:\.(\d+))?$/.exec(term)!;
      const bound = [Number(m[2]), Number(m[3] ?? 0), Number(m[4] ?? 0)];
      return m[1] === '>=' ? cmp(v, bound) >= 0 : cmp(v, bound) < 0;
    }),
  );
}

describe('node version', () => {
  const range = pkg.engines?.node ?? '';

  it('package.json has an engines.node field', () => {
    expect(range).toBe('>=22.22.2 <23 || >=24.15.0 <25 || >=26.0.0');
  });

  it('the range admits the Node that runs this suite, and refuses Node 20 and old 22 and 24', () => {
    expect(satisfies(process.version, range)).toBe(true);
    for (const old of ['20.19.0', '22.12.0', '22.22.1', '24.14.0', '25.0.0']) expect(satisfies(old, range), old).toBe(false);
    for (const ok of ['22.22.2', '22.23.0', '24.15.0', '24.18.0', '26.0.0']) expect(satisfies(ok, range), ok).toBe(true);
  });

  it('README and DEPLOY.md say the same and no longer promise Node 20', () => {
    for (const f of ['README.md', 'docs/DEPLOY.md']) {
      const t = text(f);
      expect(t, f).toContain('22.22.2');
      expect(t, f).toContain('24.15.0');
      expect(t, f).not.toMatch(/Node(\.js)? 20/);
    }
  });
});