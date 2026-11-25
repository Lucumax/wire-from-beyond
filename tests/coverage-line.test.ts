// Task 7.3: the coverage line counts F04, F08 and F07 only when every oracle assertion passed.
import { describe, expect, it } from 'vitest';
import { resolve } from 'node:path';
import { coverageLine, readPropertyRuns } from '../scripts/coverage-line.mjs';

const passed = (title: string) => ({ title, status: 'passed' });
const failed = (title: string) => ({ title, status: 'failed' });
const report = (f08: { title: string; status: string }[]) => ({
  testResults: [
    { name: 'C:\\repo\\tests\\fixtures\\f04.test.ts', assertionResults: [passed('a'), passed('b')] },
    { name: '/repo/tests/fixtures/f08.test.ts', assertionResults: f08 },
    { name: '/repo/tests/fixtures/f07.test.ts', assertionResults: [passed('c')] },
    { name: '/repo/tests/fixtures/f01.test.ts', assertionResults: [passed('not counted')] },
    { name: '/repo/src/core/x.property.test.ts', assertionResults: [passed('P1'), failed('P2')] },
  ],
});
const runs = { 'src/core/x.property.test.ts': { P1: 200, P2: 300 } };

describe('coverage line', () => {
  it('K is 3 when all oracles pass', () => {
    expect(coverageLine(report([passed('d')]), runs)).toBe('3 of 3 cases match the expected values prepared independently of the translation; 200 property cases pass');
  });

  it('one failed assertion drops its case', () => {
    expect(coverageLine(report([passed('d'), failed('e')]), runs)).toMatch(/^2 of 3 cases/);
  });

  it('a missing oracle file does not count', () => {
    expect(coverageLine({ testResults: [] }, {})).toBe('0 of 3 cases match the expected values prepared independently of the translation; 0 property cases pass');
  });

  it('reads numRuns from the property tests in the repo', () => {
    const r = readPropertyRuns(resolve(import.meta.dirname, '..'));
    expect(r['src/core/repair.property.test.ts']?.['PR12 repair touches only the allowlist']).toBe(300);
  });
});
