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

describe('map', () => {
  const t = mapToModel(parseMt103(fixture('F04_address_no_country.txt')), INSTANT);

  it('maps the 11 slice paths and 27 paths in all for F04', () => {
    for (const p of SLICE_PATHS) expect(Object.keys(t.model), p).toContain(p);
    expect(Object.keys(t.model)).toHaveLength(27);
  });

  it('constants labelled constant, CreDtTm labelled clock', () => {
    const cls = (p: string) => t.provenance.find((r) => r.path === p);
    expect(cls('GrpHdr/NbOfTxs')).toMatchObject({ class: 'constant', value: '1' });
    expect(cls('GrpHdr/SttlmInf/SttlmMtd')).toMatchObject({ class: 'constant', value: 'INDA', note: 'assumption, flagged in mapping.md' });
    expect(cls('CdtTrfTxInf/PmtId/EndToEndId')).toMatchObject({ class: 'constant', value: 'NOTPROVIDED' });
    expect(cls('GrpHdr/CreDtTm')).toMatchObject({ class: 'clock', value: INSTANT, from: `injected instant ${INSTANT}` });
  });

  it('absent :52A: and :57A: carry their default texts', () => {
    const dbtrAgt = t.provenance.find((r) => r.path === 'CdtTrfTxInf/DbtrAgt/FinInstnId/BICFI');
    const cdtrAgt = t.provenance.find((r) => r.path === 'CdtTrfTxInf/CdtrAgt/FinInstnId/BICFI');
    expect(dbtrAgt).toMatchObject({ class: 'absent-default', from: 'GRVYUS30XXX', note: 'defaulted to the sending bank (assumption)' });
    expect(cdtrAgt).toMatchObject({ class: 'absent-default', from: 'CRPTPTP0XXX', note: 'defaulted to the receiving bank (assumption)' });
  });

  it('present :57A: is copied (F01)', () => {
    const f01 = mapToModel(parseMt103(fixture('F01_basic_sha.txt')), INSTANT);
    expect(f01.provenance.find((r) => r.path === 'CdtTrfTxInf/CdtrAgt/FinInstnId/BICFI')).toMatchObject({ class: 'copied', value: 'CRPTPTP0' });
  });

  it('accounts follow account-iban-or-other', () => {
    expect(t.model['CdtTrfTxInf/CdtrAcct/Id/IBAN']).toBe('PT21999999990001234567890');
    expect(t.model['CdtTrfTxInf/DbtrAcct/Id/Othr/Id']).toBe('987654321');
    expect(t.provenance.find((r) => r.path === 'CdtTrfTxInf/CdtrAcct/Id/IBAN')?.rule).toBe('account-iban-or-other');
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
