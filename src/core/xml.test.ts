import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { escapeXmlText, writeXml } from './xml';

const idx = (s: string, needle: string): number => {
  const i = s.indexOf(needle);
  expect(i, `missing ${needle}`).toBeGreaterThanOrEqual(0);
  return i;
};

describe('xml', () => {
  it('escapes & < > " \'', () => {
    expect(escapeXmlText(`& < > " '`)).toBe('&amp; &lt; &gt; &quot; &apos;');
    expect(escapeXmlText('&lt;')).toBe('&amp;lt;');
  });

  it('writes elements in schema order', () => {
    const xml = writeXml({
      'CdtTrfTxInf/Cdtr/PstlAdr/AdrLine[1]': 'L1',
      'CdtTrfTxInf/Cdtr/PstlAdr/AdrLine[0]': 'L0',
      'CdtTrfTxInf/Cdtr/PstlAdr/Ctry': 'PT',
      'CdtTrfTxInf/Cdtr/Nm': 'N',
      'CdtTrfTxInf/Cdtr/PstlAdr/TwnNm': 'Porto',
      'CdtTrfTxInf/IntrBkSttlmAmt': '1.00',
      'CdtTrfTxInf/PmtId/UETR': 'u',
      'CdtTrfTxInf/PmtId/InstrId': 'i',
      'GrpHdr/MsgId': 'M',
    });
    const order = ['<GrpHdr>', '<PmtId>', '<InstrId>', '<UETR>', '<IntrBkSttlmAmt>', '<Cdtr>', '<Nm>',
      '<TwnNm>', '<Ctry>', '>L0<', '>L1<'];
    const pos = order.map((o) => idx(xml, o));
    expect([...pos].sort((a, b) => a - b)).toEqual(pos);
    expect(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>\n<Document xmlns=')).toBe(true);
    expect(xml).toContain('\n      <MsgId>M</MsgId>\n');
  });

  it('writes attributes on the parent element', () => {
    const xml = writeXml({
      'CdtTrfTxInf/IntrBkSttlmAmt/@Ccy': 'USD',
      'CdtTrfTxInf/IntrBkSttlmAmt': '310.00',
    });
    expect(xml).toContain('<IntrBkSttlmAmt Ccy="USD">310.00</IntrBkSttlmAmt>');
  });

  it('writes repeated elements in index order', () => {
    const xml = writeXml({
      'CdtTrfTxInf/Dbtr/PstlAdr/AdrLine[2]': 'C',
      'CdtTrfTxInf/Dbtr/PstlAdr/AdrLine[0]': 'A',
      'CdtTrfTxInf/Dbtr/PstlAdr/AdrLine[1]': 'B',
    });
    expect(idx(xml, '>A<')).toBeLessThan(idx(xml, '>B<'));
    expect(idx(xml, '>B<')).toBeLessThan(idx(xml, '>C<'));
  });

  it('throws on a path with no schema order', () => {
    expect(() => writeXml({ 'CdtTrfTxInf/Bogus': 'x' })).toThrow('xml: no schema order for <CdtTrfTxInf>/<Bogus>');
    expect(() => writeXml({ 'Other/X': 'x' })).toThrow('xml: no schema order for <FIToFICstmrCdtTrf>/<Other>');
  });

  it('writes every path of the F04 expected file', () => {
    const json = JSON.parse(
      readFileSync('expected/returns/WFB-RETURN-01.expected_return_and_repair.json', 'utf8'),
    );
    const model: Record<string, string> = {
      ...json.expectedAfterRepair.unchangedValues,
      ...json.expectedAfterRepair.changedPaths,
    };
    const xml = writeXml(model);
    expect(xml).toContain('xmlns="urn:iso:std:iso:20022:tech:xsd:pacs.008.001.08"');
    for (const [path, value] of Object.entries(model)) {
      const v = escapeXmlText(value);
      const asText = xml.split(`>${v}</`).length - 1;
      const asAttr = path.includes('/@') ? xml.split(`="${v}"`).length - 1 : 0;
      const expected = path.includes('/@') ? asAttr : asText;
      expect(expected, `${path} = ${value}`).toBeGreaterThanOrEqual(1);
    }
    // Values that are unique in the model appear exactly once.
    const counts = new Map<string, number>();
    for (const v of Object.values(model)) counts.set(v, (counts.get(v) ?? 0) + 1);
    for (const [path, value] of Object.entries(model)) {
      if (counts.get(value) !== 1 || path.includes('/@')) continue;
      const v = escapeXmlText(value);
      expect(xml.split(`>${v}</`).length - 1, path).toBe(1);
    }
  });

  it('escapes a value with markup', () => {
    const xml = writeXml({ 'CdtTrfTxInf/Cdtr/Nm': 'A & <B>' });
    expect(xml).toContain('<Nm>A &amp; &lt;B&gt;</Nm>');
  });
});
