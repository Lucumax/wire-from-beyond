import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import fc from 'fast-check';
import { describe, it } from 'vitest';
import { expect } from 'vitest';
import { runCase } from './pipeline';

const F04 = readFileSync(resolve(import.meta.dirname, '../../fixtures/mt103/F04_address_no_country.txt'), 'utf8');
const INSTANT = '2026-11-02T09:00:00Z';
const lines = F04.split(/\r?\n/);
const join = (ls: string[]): string => ls.join('\n');
const MANDATORY_PREFIX = [':20:', ':23B:', ':32A:', ':50K:', ':59:', ':71A:'];

const mutation = fc.oneof(
  fc.constantFrom(...MANDATORY_PREFIX).map((p) => join(lines.filter((l) => !l.startsWith(p)))),
  fc
    .oneof(
      fc.constant('BEN'),
      fc.stringMatching(/^[A-Z]{3}$/).filter((c) => c !== 'SHA' && c !== 'OUR'),
    )
    .map((c) => join(lines.map((l) => (l.startsWith(':71A:') ? ':71A:' + c : l)))),
  fc.constantFrom(':72:/INS/X', ':71F:USD1,00', ':36:1,2', ':13C:/SNDTIME/0900+0100').map((t) => join([...lines.slice(0, 2), t, ...lines.slice(2)])),
  fc.constant(F04.replace('I103', 'I202')),
  fc.stringMatching(/^[A-Z]{4}$/).filter((v) => v !== 'CRED').map((v) => join(lines.map((l) => (l.startsWith(':23B:') ? ':23B:' + v : l)))),
);

describe('outcome properties', () => {
  it('PR6 stop is final', () => {
    fc.assert(
      fc.property(mutation, (text) => {
        const r = runCase(text, INSTANT);
        expect(r.outcome.kind).not.toBe('TRANSLATED');
        expect(r.translation).toBeNull();
        expect(r.receiver).toBeNull();
        expect(r.findings).toEqual([]);
      }),
      { numRuns: 200 },
    );
  });
});
