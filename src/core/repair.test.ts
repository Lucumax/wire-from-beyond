import { describe, expect, it } from 'vitest';
import { confirmRepair, proposeRepair } from './repair';
import type { Finding, PlaceRow, Translation } from './types';

// Test's own literal allowlist (R38): never import the production constant here.
const ALLOWED = ['CdtTrfTxInf/Cdtr/PstlAdr/TwnNm', 'CdtTrfTxInf/Cdtr/PstlAdr/Ctry'];
const TWN = 'CdtTrfTxInf/Cdtr/PstlAdr/TwnNm';
const CTRY = 'CdtTrfTxInf/Cdtr/PstlAdr/Ctry';
const AT = '2026-11-02T09:00:00Z';

const PLACES: PlaceRow[] = [
  { id: 'pt-porto', country: 'PT', name: 'Porto', normalized: 'PORTO' },
  { id: 'pt-lisboa', country: 'PT', name: 'Lisboa', normalized: 'LISBOA' },
  { id: 'br-porto-alegre', country: 'BR', name: 'Porto Alegre', normalized: 'PORTO ALEGRE' },
];

const before: Translation = {
  model: Object.freeze({
    'CdtTrfTxInf/IntrBkSttlmAmt': '310.00',
    'CdtTrfTxInf/Cdtr/Nm': 'ALBERTO DAS ALMAS',
    'CdtTrfTxInf/Cdtr/PstlAdr/AdrLine[0]': 'RUA DAS FLORES 12',
    'CdtTrfTxInf/Cdtr/PstlAdr/AdrLine[1]': '4000-001 PORTO',
  }),
  provenance: [],
};

const townInMessage: Finding = {
  item: 'town',
  path: TWN,
  kind: 'IN_MESSAGE_NOT_IN_OWN_FIELD',
  sourceLineNumber: 13,
  sourceText: '4000-001 PORTO',
  candidateText: 'PORTO',
  text: [],
};
const townNever: Finding = { ...townInMessage, kind: 'NEVER_SUPPLIED', sourceLineNumber: null, sourceText: null, candidateText: null };
const country: Finding = { item: 'country', path: CTRY, kind: 'NEVER_SUPPLIED', sourceLineNumber: null, sourceText: null, candidateText: null, text: [] };

function changed(a: Record<string, string>, b: Record<string, string>): string[] {
  return [...new Set([...Object.keys(a), ...Object.keys(b)])].filter((p) => a[p] !== b[p]).sort();
}

describe('repair', () => {
  it('Confirm Porto and PT writes only TwnNm and Ctry as set-by-person', () => {
    const p = proposeRepair(before, [townInMessage, country], { country: 'PT', placeEntryId: 'pt-porto' }, PLACES);
    expect(p).toMatchObject({ ok: true, kind: 'town-and-country', label: 'Confirm Porto and PT' });
    const { translation: after, record } = confirmRepair(before, p, PLACES, AT);
    expect(changed(before.model, after.model)).toEqual([...ALLOWED].sort());
    for (const path of ALLOWED) {
      expect(after.provenance.find((r) => r.path === path)?.class).toBe('set-by-person');
    }
    expect(after.provenance.find((r) => r.path === TWN)?.placeEntryId).toBe('pt-porto');
    expect(record).toEqual({ values: { [TWN]: 'Porto', [CTRY]: 'PT' }, placeEntryId: 'pt-porto', at: AT });
  });

  it('stored town is the row name Porto', () => {
    const p = proposeRepair(before, [townInMessage, country], { country: 'PT', placeEntryId: 'pt-porto' }, PLACES);
    const { translation: after } = confirmRepair(before, p, PLACES, AT);
    expect(after.model[TWN]).toBe('Porto');
    expect(after.model['CdtTrfTxInf/Cdtr/PstlAdr/AdrLine[1]']).toBe('4000-001 PORTO');
  });

  it('propose never changes the translation', () => {
    const snapshot = JSON.stringify(before);
    proposeRepair(before, [townInMessage, country], { country: 'PT', placeEntryId: 'pt-porto' }, PLACES);
    proposeRepair(before, [townInMessage, country], { country: null, placeEntryId: null }, PLACES);
    expect(JSON.stringify(before)).toBe(snapshot);
  });

  it('refuses a town not in the list for the country (A14) and no country (A15)', () => {
    expect(proposeRepair(before, [townInMessage, country], { country: 'BR', placeEntryId: 'pt-porto' }, PLACES)).toEqual({
      ok: false,
      message: 'That town is not in the list for this country.',
    });
    expect(proposeRepair(before, [townInMessage, country], { country: null, placeEntryId: null }, PLACES)).toEqual({
      ok: false,
      message: 'Choose a country first.',
    });
    expect(proposeRepair(before, [townInMessage, country], { country: 'XX', placeEntryId: null }, PLACES).ok).toBe(false);
  });

  it('country-only when the town was never supplied', () => {
    const p = proposeRepair(before, [townNever, country], { country: 'PT', placeEntryId: null }, PLACES);
    expect(p).toMatchObject({ ok: true, kind: 'country-only', label: 'Confirm country PT only; the town stays unresolved' });
    const { translation: after } = confirmRepair(before, p, PLACES, AT);
    expect(changed(before.model, after.model)).toEqual([CTRY]);
    expect(after.model[TWN]).toBeUndefined();
  });

  it('a town candidate exists but none chosen: refused', () => {
    expect(proposeRepair(before, [townInMessage, country], { country: 'PT', placeEntryId: null }, PLACES).ok).toBe(false);
  });

  it('confirm refuses a refused proposal', () => {
    expect(() => confirmRepair(before, { ok: false, message: 'x' }, PLACES, AT)).toThrow();
  });
});
