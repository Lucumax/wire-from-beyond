import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { runCase } from './pipeline';

const F04 = readFileSync(resolve(import.meta.dirname, '../../fixtures/mt103/F04_address_no_country.txt'), 'utf8').split(/\r?\n/);
const INSTANT = '2026-11-02T09:00:00Z';
const PATTERN = /^[0-9]{4}-[0-9]{3} ([A-Z]+( [A-Z]+)*)$/;

function build(addr: string[]): string {
  const i = F04.findIndex((l) => l.startsWith(':59:'));
  const j = F04.findIndex((l, k) => k > i && l.startsWith(':70:'));
  return [...F04.slice(0, i + 2), ...addr, ...F04.slice(j)].join('\n');
}

const postcodeLine = fc
  .tuple(fc.integer({ min: 0, max: 9999 }), fc.integer({ min: 0, max: 999 }), fc.array(fc.stringMatching(/^[A-Z]{1,8}$/), { minLength: 1, maxLength: 3 }))
  .map(([a, b, w]) => String(a).padStart(4, '0') + '-' + String(b).padStart(3, '0') + ' ' + w.join(' '));
const streetLine = fc.tuple(fc.constantFrom('RUA', 'AV', 'LARGO'), fc.stringMatching(/^[A-Z]{2,8}$/), fc.integer({ min: 1, max: 99 })).map(([a, b, n]) => a + ' ' + b + ' ' + n);
const randomLine = fc.stringMatching(/^[A-Z][A-Z ]{0,20}[A-Z]$/);
const addrLine = fc.oneof(postcodeLine, streetLine, randomLine);

describe('findings properties', () => {
  it('PR16 findings are consistent', () => {
    fc.assert(
      fc.property(fc.array(addrLine, { minLength: 0, maxLength: 3 }), (addr) => {
        const r = runCase(build(addr), INSTANT);
        expect(r.outcome.kind).toBe('TRANSLATED');
        if (r.receiver?.outcome !== 'RETURNED') {
          expect(r.findings).toEqual([]);
          return;
        }
        expect(r.findings.map((f) => f.path)).toEqual(r.receiver.failedPaths);
        const last = addr.length > 0 ? (addr[addr.length - 1] as string) : null;
        const town = r.findings.find((f) => f.item === 'town');
        if (town?.kind === 'IN_MESSAGE_NOT_IN_OWN_FIELD') {
          expect(last).not.toBeNull();
          expect(town.sourceText).toBe(last);
          const lineNo = build(addr).split('\n').findIndex((l, k, all) => l === last && k > all.findIndex((x) => x.startsWith(':59:'))) + 1;
          expect(town.sourceLineNumber).toBe(lineNo);
          const m = PATTERN.exec(last as string);
          expect(m).not.toBeNull();
          expect(town.candidateText).toBe((last as string).slice(9));
        } else if (town?.kind === 'NEVER_SUPPLIED') {
          expect(last === null || !PATTERN.test(last)).toBe(true);
          expect(town.candidateText).toBeNull();
        }
      }),
      { numRuns: 200 },
    );
  });

  it('PR16 earlier pattern-like line with a street line last is NEVER_SUPPLIED', () => {
    const r = runCase(build(['4000-001 PORTO', 'RUA DAS FLORES 12']), INSTANT);
    const town = r.findings.find((f) => f.item === 'town');
    expect(town?.kind).toBe('NEVER_SUPPLIED');
    expect(town?.candidateText).toBeNull();
  });
});
