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