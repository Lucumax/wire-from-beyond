// PR12: repair touches only the allowlist (the headline property).
// The test holds its own literal allowlist and computes its own diff; it never imports REPAIR_ALLOWLIST.
import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { PLACES } from './places';
import { checkNothingElseChanged } from './preservation';
import { confirmRepair, proposeRepair } from './repair';
import type { Finding, OutputModel, PlaceRow, Translation } from './types';

const ALLOWLIST = ['CdtTrfTxInf/Cdtr/PstlAdr/TwnNm', 'CdtTrfTxInf/Cdtr/PstlAdr/Ctry'];
const TWN = 'CdtTrfTxInf/Cdtr/PstlAdr/TwnNm';
const CTRY = 'CdtTrfTxInf/Cdtr/PstlAdr/Ctry';
const NM = 'CdtTrfTxInf/Cdtr/Nm';
const AT = '2026-11-02T09:00:00Z';

/** One to four words of two or more capital letters, so title case always changes it. */
const capitalName = fc
  .array(fc.stringMatching(/^[A-Z]{2,12}$/), { minLength: 1, maxLength: 4 })
  .map((ws) => ws.join(' '));

const SEGMENTS = ['PmtId', 'UETR', 'Dbtr', 'Nm', 'PstlAdr', 'AdrLine[0]', 'AdrLine[1]', 'IntrBkSttlmAmt', '@Ccy', 'RmtInf', 'Ustrd', 'MsgId', 'Id', 'IBAN'];
const otherPath = fc
  .tuple(fc.constantFrom('GrpHdr', 'CdtTrfTxInf'), fc.array(fc.constantFrom(...SEGMENTS), { minLength: 1, maxLength: 4 }))
  .map(([top, segs]) => [top, ...segs].join('/'))
  .filter((p) => !ALLOWLIST.includes(p) && p !== NM);

const countries = [...new Set(PLACES.map((r) => r.country))];

const scenario = fc
  .record({
    others: fc.dictionary(otherPath, fc.string({ maxLength: 20 }), { maxKeys: 25 }),
    name: capitalName,
    absent: fc.constantFrom('town', 'country', 'both'),
    existingTown: fc.stringMatching(/^[A-Z]{3,10}$/),
    existingCountry: fc.constantFrom('PT', 'US', 'BR'),
    country: fc.constantFrom(...countries),
    pickTown: fc.boolean(),
    townIndex: fc.nat(),
  })
  .map((s) => {
    const model: Record<string, string> = { ...s.others, [NM]: s.name };
    if (s.absent === 'country') model[TWN] = s.existingTown;
    if (s.absent === 'town') model[CTRY] = s.existingCountry;
    const rows = PLACES.filter((r) => r.country === s.country);
    const row: PlaceRow | null = s.pickTown && rows.length > 0 ? (rows[s.townIndex % rows.length] as PlaceRow) : null;
    return { model: Object.freeze(model) as OutputModel, country: s.country, row };
  });

function testDiff(before: OutputModel, after: OutputModel): string[] {
  const keys = new Set([...Object.keys(before), ...Object.keys(after)]);
  const out: string[] = [];
  for (const k of keys) {
    const inB = Object.prototype.hasOwnProperty.call(before, k);
    const inA = Object.prototype.hasOwnProperty.call(after, k);
    if (inB !== inA || before[k] !== after[k]) out.push(k);
  }
  return out.sort();
}

function findingsFor(row: PlaceRow | null): Finding[] {
  const town: Finding = row
    ? { item: 'town', path: TWN, kind: 'IN_MESSAGE_NOT_IN_OWN_FIELD', sourceLineNumber: 13, sourceText: `4000-001 ${row.normalized}`, candidateText: row.normalized, text: [] }
    : { item: 'town', path: TWN, kind: 'NEVER_SUPPLIED', sourceLineNumber: null, sourceText: null, candidateText: null, text: [] };
  const country: Finding = { item: 'country', path: CTRY, kind: 'NEVER_SUPPLIED', sourceLineNumber: null, sourceText: null, candidateText: null, text: [] };
  return [town, country];
}

const MONEY_PATHS = [
  'CdtTrfTxInf/IntrBkSttlmAmt',
  'CdtTrfTxInf/IntrBkSttlmAmt/@Ccy',
  'CdtTrfTxInf/IntrBkSttlmDt',
  'CdtTrfTxInf/InstdAmt',
  'CdtTrfTxInf/InstdAmt/@Ccy',
  'CdtTrfTxInf/InstgAgt/FinInstnId/BICFI',
  'CdtTrfTxInf/InstdAgt/FinInstnId/BICFI',
  'CdtTrfTxInf/DbtrAgt/FinInstnId/BICFI',
  'CdtTrfTxInf/CdtrAgt/FinInstnId/BICFI',
  'CdtTrfTxInf/PmtId/UETR',
];

const moneyValues = fc.record(
  Object.fromEntries(MONEY_PATHS.map((p) => [p, fc.stringMatching(/^[A-Z0-9.:-]{1,20}$/)])) as Record<string, fc.Arbitrary<string>>,
);

describe('PR13', () => {
  it('PR13 money, dates, BICs and UETR survive repair', () => {
    fc.assert(
      fc.property(scenario, moneyValues, ({ model, country, row }, money) => {
        const withMoney = Object.freeze({ ...model, ...money }) as OutputModel;
        const translation: Translation = { model: withMoney, provenance: [] };
        const proposal = proposeRepair(translation, findingsFor(row), { country, placeEntryId: row ? row.id : null }, PLACES);
        const after = confirmRepair(translation, proposal, PLACES, AT).translation.model;
        for (const p of MONEY_PATHS) expect(after[p], p).toBe(withMoney[p]);
      }),
      { numRuns: 200 },
    );
  });
});

describe('PR12', () => {
  it('PR12 repair touches only the allowlist', () => {
    fc.assert(
      fc.property(scenario, ({ model, country, row }) => {
        const translation: Translation = { model, provenance: [] };
        const proposal = proposeRepair(translation, findingsFor(row), { country, placeEntryId: row ? row.id : null }, PLACES);
        expect(proposal.ok).toBe(true);
        const after = confirmRepair(translation, proposal, PLACES, AT).translation.model;

        const changed = testDiff(model, after);
        // (a) changed paths are a subset of the test's own allowlist.
        expect(changed.filter((p) => !ALLOWLIST.includes(p))).toEqual([]);
        // (b) every other path is equal before and after.
        for (const p of Object.keys(model)) {
          if (!ALLOWLIST.includes(p)) expect(after[p], p).toBe(model[p]);
        }
        // (c) the chosen values were written.
        expect(after[CTRY]).toBe(country);
        if (row) expect(after[TWN]).toBe(row.name);
        else expect(after[TWN]).toBe(model[TWN]);
        // (d) the production check agrees with the test's own diff.
        const nec = checkNothingElseChanged(model, after, ALLOWLIST);
        const compared = new Set([...Object.keys(model), ...Object.keys(after)]).size;
        expect(nec.changedPaths).toEqual(changed);
        expect([nec.compared, nec.changed, nec.unchanged]).toEqual([compared, changed.length, compared - changed.length]);
      }),
      { numRuns: 300 },
    );
  });
});
