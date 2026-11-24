import { describe, expect, it } from 'vitest';
import { runCase } from '../../core/pipeline';
import { CASES } from '../cases';
import { deskReducer, initialState } from './desk';
import { boxesView, cardView, slipView } from './selectors';

const INSTANT = '2026-11-02T09:00:00Z';

describe('selectors', () => {
  it('card view takes amount, currency, beneficiary, date and reference from the core', () => {
    const s = initialState(INSTANT, 'dark', 'F04');
    const m = runCase(CASES.F04.text, INSTANT).translation!.model;
    expect(cardView(s)).toEqual({
      amount: m['CdtTrfTxInf/IntrBkSttlmAmt'],
      currency: m['CdtTrfTxInf/IntrBkSttlmAmt/@Ccy'],
      beneficiary: m['CdtTrfTxInf/Cdtr/Nm'],
      valueDate: m['CdtTrfTxInf/IntrBkSttlmDt'],
      reference: m['CdtTrfTxInf/RmtInf/Ustrd'],
      reason: 'Returned: beneficiary address incomplete (made-up example)',
      stampOpacity: 1,
      returned: true,
    });
    expect(cardView(s)?.amount).toBe('310.00');
  });

  it("slip highlights only the town finding's line", () => {
    const f04 = slipView(initialState(INSTANT, 'dark', 'F04'));
    expect(f04.map((l) => l.lineNo)).toEqual([11, 12, 13]);
    expect(f04.filter((l) => l.highlighted)).toEqual([{ lineNo: 13, text: '4000-001 PORTO', highlighted: true }]);
    const f08 = slipView(initialState(INSTANT, 'dark', 'F08'));
    expect(f08.some((l) => l.highlighted)).toBe(false);
  });

  it('boxes are empty before the repair and carry the core findings', () => {
    const [town, country] = boxesView(initialState(INSTANT, 'dark', 'F04'))!;
    expect(town).toMatchObject({ label: 'Town', value: null, setByPerson: false, leftUnresolved: false });
    expect(country.hint).toBe('The account number starts with PT: a hint, not a fact.');
  });

  it('confirm through the reducer gives set-by-person values from the core', () => {
    let s = initialState(INSTANT, 'dark', 'F04');
    s = deskReducer(s, { type: 'review' });
    s = deskReducer(s, { type: 'chooseCountry', country: 'PT' });
    s = deskReducer(s, { type: 'chooseTown', placeEntryId: 'pt-porto' });
    s = deskReducer(s, { type: 'confirm' });
    const [town, country] = boxesView(s)!;
    expect([town.value, town.setByPerson, country.value, country.setByPerson]).toEqual(['Porto', true, 'PT', true]);
    expect(cardView(s)?.stampOpacity).toBe(0.25);
  });
});
