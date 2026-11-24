import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { mapToModel } from './map';
import { parseMt103 } from './parse';

const INSTANT = '2026-11-02T09:00:00Z';
const fixture = (name: string) => readFileSync(resolve(import.meta.dirname, '../../fixtures/mt103', name), 'utf8');

const SLICE_PATHS = [
  'CdtTrfTxInf/PmtId/UETR',
  'CdtTrfTxInf/IntrBkSttlmAmt',
  'CdtTrfTxInf/IntrBkSttlmAmt/@Ccy',
  'CdtTrfTxInf/IntrBkSttlmDt',
  'CdtTrfTxInf/InstdAmt',
  'CdtTrfTxInf/InstdAmt/@Ccy',
  'CdtTrfTxInf/InstgAgt/FinInstnId/BICFI',
  'CdtTrfTxInf/InstdAgt/FinInstnId/BICFI',
  'CdtTrfTxInf/Cdtr/Nm',
  'CdtTrfTxInf/Cdtr/PstlAdr/AdrLine[0]',
  'CdtTrfTxInf/Cdtr/PstlAdr/AdrLine[1]',
];

describe('map (slice)', () => {
  const t = mapToModel(parseMt103(fixture('F04_address_no_country.txt')), INSTANT);

  it('maps exactly the 11 slice paths for F04', () => {
    expect(Object.keys(t.model).sort()).toEqual([...SLICE_PATHS].sort());
  });

  it('every slice path has one provenance record', () => {
    for (const p of Object.keys(t.model)) {
      const records = t.provenance.filter((r) => r.path === p);
      expect(records, p).toHaveLength(1);
      expect(records[0]?.value, p).toBe(t.model[p]);
    }
    expect(t.provenance).toHaveLength(Object.keys(t.model).length);
  });

  it('every value is a string', () => {
    for (const v of Object.values(t.model)) expect(typeof v).toBe('string');
  });

  it('derived records name a rule, copied records quote the source line', () => {
    const amt = t.provenance.find((r) => r.path === 'CdtTrfTxInf/IntrBkSttlmAmt');
    expect(amt).toMatchObject({ class: 'derived', rule: 'mt-decimal', from: ':32A: line 4 261105USD310,00' });
    const nm = t.provenance.find((r) => r.path === 'CdtTrfTxInf/Cdtr/Nm');
    expect(nm).toMatchObject({ class: 'copied', from: ':59: line 11 ALBERTO DAS ALMAS' });
    const bic = t.provenance.find((r) => r.path === 'CdtTrfTxInf/InstgAgt/FinInstnId/BICFI');
    expect(bic).toMatchObject({ class: 'derived', rule: 'bic12-to-bic11' });
  });

  it('F04 creditor town and country are not filled (R12)', () => {
    expect(t.model['CdtTrfTxInf/Cdtr/PstlAdr/TwnNm']).toBeUndefined();
    expect(t.model['CdtTrfTxInf/Cdtr/PstlAdr/Ctry']).toBeUndefined();
  });

  it('F01 PORTO PT derives town and country', () => {
    const f01 = mapToModel(parseMt103(fixture('F01_basic_sha.txt')), INSTANT);
    expect(f01.model['CdtTrfTxInf/Cdtr/PstlAdr/TwnNm']).toBe('PORTO');
    expect(f01.model['CdtTrfTxInf/Cdtr/PstlAdr/Ctry']).toBe('PT');
    expect(f01.model['CdtTrfTxInf/Cdtr/PstlAdr/AdrLine[0]']).toBe('RUA DAS FLORES 12');
    expect(f01.model['CdtTrfTxInf/Cdtr/PstlAdr/AdrLine[1]']).toBeUndefined();
  });

  it('the model is frozen', () => {
    expect(Object.isFrozen(t.model)).toBe(true);
  });
});
