// Regression tests from the self-review of Nov 24 (inputs the fixtures do not cover).
// Every one of these used to throw, lose data or produce invalid XML. None may throw now (R29).
import { describe, expect, it } from 'vitest';
import { runCase } from './pipeline';
import { PLACES } from './places';
import { confirmRepair, proposeRepair } from './repair';
import { escapeXmlText, writeXml } from './xml';
import type { Proposal } from './types';

const T = '2026-11-02T09:00:00Z';
const HDR = '{1:F01GRVYUS30AXXX0000000000}{2:I103CRPTPTP0XXXXN}{3:{121:36f675cc-81e7-4ef5-a8e2-5d940ed90475}}{4:';
const BASE: Record<string, string> = {
  '20': ':20:REF1',
  '23B': ':23B:CRED',
  '32A': ':32A:261105USD310,00',
  '33B': ':33B:USD310,00',
  '50K': ':50K:/987654321\nMORTIMER GRAVE\n1 CRYPT LANE\nNEW YORK US',
  '59': ':59:/PT21999999990001234567890\nALBERTO\nRUA 12\n4000-001 PORTO',
  '70': ':70:INV',
  '71A': ':71A:SHA',
};
function msg(over: Record<string, string | null> = {}, extra: string[] = [], hdr = HDR): string {
  const parts = Object.keys(BASE).flatMap((k) => {
    const v = k in over ? over[k] : BASE[k];
    return v === null || v === undefined ? [] : [v];
  });
  return [hdr, ...parts, ...extra, '-}'].join('\n') + '\n';
}

describe('no input makes the pipeline throw (R29)', () => {
  const cases: [string, string, 'INVALID' | 'REFUSED'][] = [
    ['invalid :57A: bank code', msg({}, [':57A:12345']), 'INVALID'],
    ['invalid :52A: bank code', msg({}, [':52A:xx']), 'INVALID'],
    ['empty :20:', msg({ '20': ':20:' }), 'INVALID'],
    ['blank :20:', msg({ '20': ':20:   ' }), 'INVALID'],
    ['sender address that is not a bank code', msg({}, [], HDR.replace('GRVYUS30AXXX', '123456789012')), 'INVALID'],
    ['receiver address that is not a bank code', msg({}, [], HDR.replace('CRPTPTP0XXXX', '123456789012')), 'INVALID'],
    ['party identifier line on :57A:', msg({}, [':57A:/D/ACC\nCRPTPTP0']), 'REFUSED'],
    ['party identifier line on :52A:', msg({}, [':52A:/A/123\nGRVYUS30']), 'REFUSED'],
  ];
  it.each(cases)('%s gives %s, never a throw', (_n, text, kind) => {
    const r = runCase(text, T);
    expect(r.outcome.kind).toBe(kind);
    expect(r.translation).toBeNull();
    expect(r.receiver).toBeNull();
  });

  it('valid optional bank codes still translate (8, 11 and 12 characters)', () => {
    for (const code of ['CRPTPTP0', 'CRPTPTP0XXX', 'CRPTPTP0AXXX']) {
      expect(runCase(msg({}, [`:57A:${code}`]), T).outcome.kind, code).toBe('TRANSLATED');
    }
  });

  it('empty text, garbage and null give INVALID', () => {
    for (const t of ['', 'hello\nworld', null as unknown as string]) expect(runCase(t, T).outcome.kind).toBe('INVALID');
  });
});

describe('a repeated core tag is INVALID, not silently ignored (R9, data survival)', () => {
  it.each([':32A:261106USD999,00', ':59:/X\nOTHER', ':71A:OUR', ':70:SECOND', ':20:REF2'])('%s a second time', (extra) => {
    const r = runCase(msg({}, [extra]), T);
    expect(r.outcome.kind).toBe('INVALID');
    if (r.outcome.kind === 'INVALID') {
      expect(r.outcome.limitation.text).toMatch(/appears more than once/);
      expect(r.outcome.limitation.lineNo).toBeGreaterThan(1);
    }
  });

  it('an unsupported tag repeated is still REFUSED by name, as before', () => {
    const r = runCase(msg({}, [':71F:USD1,00', ':71F:USD2,00']), T);
    expect(r.outcome.kind).toBe('REFUSED');
  });
});

describe('control characters never reach the XML (R19)', () => {
  it('a control character in a line makes the message INVALID', () => {
    const r = runCase(msg({ '70': ':70:A\u0001B' }), T);
    expect(r.outcome.kind).toBe('INVALID');
    if (r.outcome.kind === 'INVALID') expect(r.outcome.limitation.text).toMatch(/cannot be read/);
  });

  it('the escaping writer replaces characters XML 1.0 forbids with U+FFFD and still escapes markup', () => {
    expect(escapeXmlText('a\u0001b\u0008c\u000Bd')).toBe('a\uFFFDb\uFFFDc\uFFFDd');
    expect(escapeXmlText('A & <B> "q" \'x\'')).toBe('A &amp; &lt;B&gt; &quot;q&quot; &apos;x&apos;');
    expect(escapeXmlText('tab\tkept \u{1F600}')).toBe('tab\tkept \u{1F600}');
    const model = runCase(msg({ '70': ':70:A & <B> "q"' }), T).translation!.model;
    expect(writeXml(model)).toContain('A &amp; &lt;B&gt; &quot;q&quot;');
    // no forbidden character in any output
    expect(writeXml(model)).not.toMatch(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/);
  });
});

describe('confirmRepair checks what it is given (R13, R34)', () => {
  const t = runCase(msg({ '59': ':59:/A\nN\nRUA 12' }), T).translation!;
  const forged = (values: Record<string, string>, placeEntryId: string | null = null): Proposal => ({
    ok: true,
    kind: 'town-and-country',
    label: 'forged',
    choice: { country: 'PT', placeEntryId },
    values,
  });
  const TWN = 'CdtTrfTxInf/Cdtr/PstlAdr/TwnNm';
  const CTRY = 'CdtTrfTxInf/Cdtr/PstlAdr/Ctry';

  it('refuses an invented town and an invalid country', () => {
    expect(() => confirmRepair(t, forged({ [TWN]: 'ATLANTIS', [CTRY]: 'ZZ' }), PLACES, T)).toThrow(/not a valid country code/);
    expect(() => confirmRepair(t, forged({ [TWN]: 'ATLANTIS', [CTRY]: 'PT' }), PLACES, T)).toThrow(/place-list entry/);
    expect(() => confirmRepair(t, forged({ [TWN]: 'Porto', [CTRY]: 'PT' }, null), PLACES, T)).toThrow(/place-list entry/);
  });

  it('refuses a town whose list entry belongs to another country', () => {
    expect(() => confirmRepair(t, forged({ [TWN]: 'Porto Alegre', [CTRY]: 'PT' }, 'br-porto-alegre'), PLACES, T)).toThrow();
  });

  it('still accepts what proposeRepair produced', () => {
    const r = runCase(msg(), T);
    const p = proposeRepair(r.translation!, r.findings, { country: 'PT', placeEntryId: 'pt-porto' }, PLACES);
    expect(() => confirmRepair(r.translation!, p, PLACES, T)).not.toThrow();
  });
});
