import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { runCase } from '../../src/core/pipeline';
import { PLACES } from '../../src/core/places';
import { proposeRepair } from '../../src/core/repair';

const root = resolve(import.meta.dirname, '../..');
const INSTANT = '2026-11-02T09:00:00Z';
const fixture = (n: string): string => readFileSync(resolve(root, 'fixtures/mt103', n), 'utf8');
const f04 = runCase(fixture('F04_address_no_country.txt'), INSTANT);
const f07 = runCase(fixture('F07_ben_without_71F.txt'), INSTANT);

describe('edge cases', () => {
  it('A11: F07 REFUSED with exact text, line 16, no model, no XML, no return', () => {
    expect(f07.outcome).toEqual({
      kind: 'REFUSED',
      limitation: { text: 'BEN needs :71F:, outside the core subset', tag: ':71A:', lineNo: 16 },
      nextAction: 'Choose another case',
    });
    expect(f07.translation).toBeNull();
    expect(f07.receiver).toBeNull();
    expect(f07.findings).toEqual([]);
  });

  it('A14 Porto with BR refused, output unchanged', () => {
    const snapshot = JSON.stringify(f04.translation);
    const p = proposeRepair(f04.translation!, f04.findings, { country: 'BR', placeEntryId: 'pt-porto' }, PLACES);
    expect(p.ok).toBe(false);
    if (!p.ok) expect(p.message).toBe('That town is not in the list for this country.');
    expect(JSON.stringify(f04.translation)).toBe(snapshot);
  });

  it('A15 Confirm without a country refused, output unchanged', () => {
    const snapshot = JSON.stringify(f04.translation);
    for (const country of [null, '']) {
      const p = proposeRepair(f04.translation!, f04.findings, { country, placeEntryId: null }, PLACES);
      expect(p.ok).toBe(false);
      if (!p.ok) expect(p.message).toBe('Choose a country first.');
    }
    expect(JSON.stringify(f04.translation)).toBe(snapshot);
  });
});
