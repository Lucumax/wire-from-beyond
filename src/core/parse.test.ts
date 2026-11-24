import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { parseMt103 } from './parse';

const fixture = (n: string): string => readFileSync(resolve(import.meta.dirname, '../../fixtures/mt103', n), 'utf8');

describe('parseMt103', () => {
  it('reads F04 BICs, UETR, tags and line numbers', () => {
    const p = parseMt103(fixture('F04_address_no_country.txt'));
    expect(p.parseErrors).toEqual([]);
    expect(p.senderBic).toBe('GRVYUS30AXXX');
    expect(p.receiverBic).toBe('CRPTPTP0XXXX');
    expect(p.messageType).toBe('103');
    expect(p.uetr).toBe('36f675cc-81e7-4ef5-a8e2-5d940ed90475');
    const f59 = p.fields.find((f) => f.tag === ':59:')!;
    expect(f59.lines).toEqual([
      { lineNo: 10, text: '/PT21999999990001234567890' },
      { lineNo: 11, text: 'ALBERTO DAS ALMAS' },
      { lineNo: 12, text: 'RUA DAS FLORES 12' },
      { lineNo: 13, text: '4000-001 PORTO' },
    ]);
    const f71 = p.fields.find((f) => f.tag === ':71A:')!;
    expect(f71.lines).toEqual([{ lineNo: 15, text: 'SHA' }]);
    expect(p.lines).toHaveLength(16);
    expect(p.lines[15]).toEqual({ lineNo: 16, text: '-}' });
  });

  it('reads F07 :71A: on line 16', () => {
    const p = parseMt103(fixture('F07_ben_without_71F.txt'));
    const f71 = p.fields.find((f) => f.tag === ':71A:')!;
    expect(f71.lines[0]).toEqual({ lineNo: 16, text: 'BEN' });
  });

  it('reports an unparseable line with its number', () => {
    const p = parseMt103('{1:F01GRVYUS30AXXX0000000000}{2:I103CRPTPTP0XXXXN}{3:{121:abc}}{4:\nstray text\n:20:REF\n-}\n');
    expect(p.parseErrors).toHaveLength(1);
    expect(p.parseErrors[0]!.lineNo).toBe(2);
    expect(p.fields.map((f) => f.tag)).toEqual([':20:']);
  });

  it('accepts CRLF line endings', () => {
    const p = parseMt103('{1:F01GRVYUS30AXXX0000000000}{2:I103CRPTPTP0XXXXN}{3:{121:abc}}{4:\r\n:20:REF\r\n-}\r\n');
    expect(p.parseErrors).toEqual([]);
    expect(p.fields[0]!.lines[0]!.text).toBe('REF');
  });

  it('reports a bad line 1 and text after -} without throwing', () => {
    const p = parseMt103('garbage\n:20:REF\n-}\nextra');
    expect(p.senderBic).toBeNull();
    expect(p.messageType).toBeNull();
    expect(p.parseErrors.map((e) => e.lineNo)).toEqual([1, 1, 1, 4]);
    expect(parseMt103('').parseErrors).toHaveLength(1);
  });
});
