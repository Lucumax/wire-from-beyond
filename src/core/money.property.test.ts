// PR1 money survives, PR3 decimal round trip (optional).
import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { DOMParser } from '@xmldom/xmldom';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { runCase } from './pipeline';
import { writeXml } from './xml';

const f04 = readFileSync(resolve(import.meta.dirname, '../../fixtures/mt103/F04_address_no_country.txt'), 'utf8');

/** MT amount: 1-12 digits, a comma, 0-2 decimals (at most 15 characters). */
const mtAmount = fc
  .tuple(fc.stringMatching(/^[0-9]{1,12}$/), fc.stringMatching(/^[0-9]{0,2}$/))
  .map(([w, d]) => `${w},${d}`);
const currency = fc.constantFrom('USD', 'EUR', 'GBP', 'JPY', 'CHF');

/** The test's own expectation: comma to point, no rounding, no float. */
const expectedDecimal = (mt: string) => (mt.endsWith(',') ? mt.slice(0, -1) : mt.replace(',', '.'));

function withAmount(ccy: string, amount: string): string {
  return f04.replace(':32A:261105USD310,00', `:32A:261105${ccy}${amount}`).replace(':33B:USD310,00', `:33B:${ccy}${amount}`);
}

describe('money properties', () => {
  it('PR1 money survives', () => {
    fc.assert(
      fc.property(mtAmount, currency, (amount, ccy) => {
        const r = runCase(withAmount(ccy, amount), '2026-11-02T09:00:00Z');
        expect(r.outcome.kind).toBe('TRANSLATED');
        const m = r.translation!.model;
        for (const p of ['CdtTrfTxInf/IntrBkSttlmAmt', 'CdtTrfTxInf/InstdAmt']) {
          expect(typeof m[p]).toBe('string');
          expect(m[p]).toBe(expectedDecimal(amount));
          expect(m[`${p}/@Ccy`]).toBe(ccy);
          // Same digits in the same order.
          expect((m[p] as string).replace('.', '')).toBe(amount.replace(',', ''));
        }
      }),
      { numRuns: 300 },
    );
  });

  it('PR3 decimal round trip', () => {
    fc.assert(
      fc.property(mtAmount, (amount) => {
        const r = runCase(withAmount('USD', amount), '2026-11-02T09:00:00Z');
        const doc = new DOMParser().parseFromString(writeXml(r.translation!.model), 'text/xml');
        const text = doc.getElementsByTagName('IntrBkSttlmAmt')[0]?.textContent ?? '';
        const backToMt = text.includes('.') ? text.replace('.', ',') : `${text},`;
        expect(backToMt).toBe(amount);
      }),
      { numRuns: 200 },
    );
  });
});
