// Tests for the two address helpers written before the parallel group.
import { describe, expect, it } from 'vitest';
import { creditorLastAddressLine, townCandidate } from './address';
import type { ParsedMessage, TagField } from './types';

function msgWith59(lines: [number, string][]): ParsedMessage {
  const field: TagField = { tag: ':59:', lines: lines.map(([lineNo, text]) => ({ lineNo, text })) };
  return {
    senderBic: null,
    messageType: '103',
    receiverBic: null,
    uetr: null,
    fields: [field],
    lines: field.lines,
    parseErrors: [],
  };
}

describe('townCandidate (R33, A16)', () => {
  it('matches a postcode then capital words', () => {
    expect(townCandidate('4000-001 PORTO')).toBe('PORTO');
    expect(townCandidate('4000-001 PORTO ALEGRE')).toBe('PORTO ALEGRE');
    expect(townCandidate('  4000-001 PORTO  ')).toBe('PORTO');
  });

  it('gives null for anything else', () => {
    for (const s of ['RUA DAS FLORES 12', 'PORTO 4000-001', 'PORTO', '4000-001 Porto', '4000-01 PORTO', '4000-001  PORTO', '4000-001 PORTO 2', '']) {
      expect(townCandidate(s), s).toBeNull();
    }
  });
});

describe('creditorLastAddressLine', () => {
  it('creditor last line of F04 is line 13', () => {
    const msg = msgWith59([
      [10, '/PT21999999990001234567890'],
      [11, 'ALBERTO DAS ALMAS'],
      [12, 'RUA DAS FLORES 12'],
      [13, '4000-001 PORTO'],
    ]);
    expect(creditorLastAddressLine(msg)).toEqual({ lineNo: 13, text: '4000-001 PORTO' });
  });

  it('F08 last line is the street line 12', () => {
    const msg = msgWith59([
      [10, '/PT21999999990001234567890'],
      [11, 'ALBERTO DAS ALMAS'],
      [12, 'RUA DAS FLORES 12'],
    ]);
    expect(creditorLastAddressLine(msg)).toEqual({ lineNo: 12, text: 'RUA DAS FLORES 12' });
  });

  it('null when :59: has only account and name', () => {
    expect(creditorLastAddressLine(msgWith59([[10, '/PT21'], [11, 'NAME']]))).toBeNull();
  });

  it('without an account line the first line is the name', () => {
    expect(creditorLastAddressLine(msgWith59([[10, 'NAME'], [11, 'STREET 1']]))).toEqual({ lineNo: 11, text: 'STREET 1' });
    expect(creditorLastAddressLine(msgWith59([[10, 'NAME']]))).toBeNull();
  });
});
