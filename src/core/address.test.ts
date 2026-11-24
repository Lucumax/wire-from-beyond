import { describe, expect, it } from 'vitest';
import { creditorLastAddressLine, readAddress, townCandidate } from './address';
import { PLACES, placeCandidates } from './places';
import type { ParsedMessage, TagField } from './types';

describe('readAddress', () => {
  it('NEW YORK US derives town and country', () => {
    expect(readAddress(['1 CRYPT LANE', 'NEW YORK US'])).toEqual({
      townName: 'NEW YORK',
      country: 'US',
      adrLines: ['1 CRYPT LANE'],
      settled: true,
    });
  });

  it('4000-001 PORTO stays unsettled and kept in AdrLine', () => {
    expect(readAddress(['RUA DAS FLORES 12', '4000-001 PORTO'])).toEqual({
      townName: null,
      country: null,
      adrLines: ['RUA DAS FLORES 12', '4000-001 PORTO'],
      settled: false,
    });
  });

  it('RUA DAS FLORES 12 alone stays unsettled', () => {
    expect(readAddress(['RUA DAS FLORES 12'])).toEqual({
      townName: null,
      country: null,
      adrLines: ['RUA DAS FLORES 12'],
      settled: false,
    });
  });

  it('PORTO PT derives', () => {
    expect(readAddress(['PORTO PT'])).toEqual({ townName: 'PORTO', country: 'PT', adrLines: [], settled: true });
  });

  it('empty input is unsettled', () => {
    expect(readAddress([])).toEqual({ townName: null, country: null, adrLines: [], settled: false });
  });
});

describe('AdrLine count (mapping.md rules 2 and 3)', () => {
  // MT103 :50K: and :59: carry at most 4 lines after the account line: a name and up to 3 address lines.
  it('derived case leaves at most 2 AdrLine for a full-length field', () => {
    const r = readAddress(['1 CRYPT LANE', 'FLOOR 2', 'NEW YORK US']);
    expect(r.settled).toBe(true);
    expect(r.adrLines).toEqual(['1 CRYPT LANE', 'FLOOR 2']);
  });

  it('unsettled case keeps every line as sent, even 3 (R12.2: never drop a line)', () => {
    const r = readAddress(['RUA DAS FLORES 12', 'APARTAMENTO 3', '4000-001 PORTO']);
    expect(r.settled).toBe(false);
    expect(r.adrLines).toEqual(['RUA DAS FLORES 12', 'APARTAMENTO 3', '4000-001 PORTO']);
  });
});

describe('creditorLastAddressLine (readAddress input)', () => {
  it('creditor last line of F04 is line 13', () => {
    const lines = [
      [10, '/PT21999999990001234567890'],
      [11, 'ALBERTO DAS ALMAS'],
      [12, 'RUA DAS FLORES 12'],
      [13, '4000-001 PORTO'],
    ] as const;
    const field: TagField = { tag: ':59:', lines: lines.map(([lineNo, text]) => ({ lineNo, text })) };
    const msg: ParsedMessage = {
      senderBic: null,
      messageType: '103',
      receiverBic: null,
      uetr: null,
      fields: [field],
      lines: field.lines,
      parseErrors: [],
    };
    expect(creditorLastAddressLine(msg)?.lineNo).toBe(13);
  });
});

describe('A16 townCandidate', () => {
  it('A16 matches and non-matches', () => {
    expect(townCandidate('4000-001 PORTO')).toBe('PORTO');
    expect(townCandidate('4000-001 PORTO ALEGRE')).toBe('PORTO ALEGRE');
    expect(townCandidate('RUA DAS FLORES 12')).toBeNull();
    expect(townCandidate('PORTO 4000-001')).toBeNull();
    expect(townCandidate('PORTO')).toBeNull();
  });
  it('A16 PORTO ALEGRE with PT does not offer Porto', () => {
    const c = townCandidate('4000-001 PORTO ALEGRE');
    expect(placeCandidates(PLACES, 'PT', c)).toEqual([]);
  });
});