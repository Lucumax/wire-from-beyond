// Task 2i: F04 thin slice against the independently prepared expected file (R38).
// Expected values are read with plain JSON.parse. The allowlist is this file's own literal.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { runCase } from '../../src/core/pipeline';
import { PLACES } from '../../src/core/places';
import { checkNothingElseChanged } from '../../src/core/preservation';
import { RECEIVER_POLICY_V1, simulateReceiverCheck } from '../../src/core/receiver';
import { confirmRepair, proposeRepair } from '../../src/core/repair';
import type { OutputModel } from '../../src/core/types';

const root = resolve(import.meta.dirname, '../..');
const INSTANT = '2026-11-02T09:00:00Z';
const ALLOWLIST = ['CdtTrfTxInf/Cdtr/PstlAdr/TwnNm', 'CdtTrfTxInf/Cdtr/PstlAdr/Ctry'];

const expected = JSON.parse(
  readFileSync(resolve(root, 'expected/returns/WFB-RETURN-01.expected_return_and_repair.json'), 'utf8'),
);
const unchangedValues: Record<string, string> = expected.expectedAfterRepair.unchangedValues;
const expectedChanged: Record<string, string> = expected.expectedAfterRepair.changedPaths;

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

/** The test's own diff: no production code. */
function diff(before: OutputModel, after: OutputModel): Record<string, { before: string | null; after: string | null }> {
  const out: Record<string, { before: string | null; after: string | null }> = {};
  for (const p of new Set([...Object.keys(before), ...Object.keys(after)])) {
    const b = Object.prototype.hasOwnProperty.call(before, p) ? (before[p] as string) : null;
    const a = Object.prototype.hasOwnProperty.call(after, p) ? (after[p] as string) : null;
    if (a !== b) out[p] = { before: b, after: a };
  }
  return out;
}

const text = readFileSync(resolve(root, 'fixtures/mt103/F04_address_no_country.txt'), 'utf8');
const result = runCase(text, INSTANT);
const before = result.translation!.model;

function repairPortoPT() {
  const proposal = proposeRepair(result.translation!, result.findings, { country: 'PT', placeEntryId: 'pt-porto' }, PLACES);
  return confirmRepair(result.translation!, proposal, PLACES, INSTANT).translation.model;
}

describe('F04 slice (WFB-RETURN-01)', () => {
  it('outcome is TRANSLATED', () => {
    expect(result.outcome.kind).toBe('TRANSLATED');
  });

  it('11 slice paths equal the expected values before repair', () => {
    for (const p of SLICE_PATHS) expect(before[p], p).toBe(unchangedValues[p]);
  });

  it('every other path the slice maps equals the expected value', () => {
    for (const p of Object.keys(before)) expect(before[p], p).toBe(unchangedValues[p]);
  });

  it('TwnNm and Ctry absent before repair', () => {
    expect(Object.prototype.hasOwnProperty.call(before, 'CdtTrfTxInf/Cdtr/PstlAdr/TwnNm')).toBe(false);
    expect(Object.prototype.hasOwnProperty.call(before, 'CdtTrfTxInf/Cdtr/PstlAdr/Ctry')).toBe(false);
  });

  it('return equals expectedReturn', () => {
    const r = result.receiver!;
    expect(r.outcome).toBe(expected.expectedReturn.outcome);
    if (r.outcome !== 'RETURNED') throw new Error('not returned');
    expect(r.reasonText).toBe(expected.expectedReturn.reasonText);
    expect(r.failedPaths).toEqual(expected.expectedReturn.failedPaths);
    expect(r.reasonCode).toBe(expected.expectedReturn.reasonCode);
  });

  it('town finding quotes line 13', () => {
    const exp = expected.expectedFindings.find((f: { item: string }) => f.item === 'town');
    const town = result.findings.find((f) => f.item === 'town');
    expect(town).toMatchObject({
      kind: exp.kind,
      sourceLineNumber: exp.sourceLineNumber,
      sourceText: exp.sourceText,
      candidateText: exp.candidateText,
    });
  });

  it('after PT, Porto and Confirm the changed paths are exactly TwnNm Porto and Ctry PT', () => {
    const after = repairPortoPT();
    const expectedDiff = Object.fromEntries(Object.entries(expectedChanged).map(([p, v]) => [p, { before: null, after: v }]));
    expect(diff(before, after)).toEqual(expectedDiff);
    for (const p of Object.keys(diff(before, after))) expect(ALLOWLIST).toContain(p);
  });

  it('11 slice paths equal the expected values after repair', () => {
    const after = repairPortoPT();
    for (const p of SLICE_PATHS) expect(after[p], p).toBe(unchangedValues[p]);
  });

  it('nothing-else-changed check passes, then receiver ACCEPTED after repair', () => {
    const after = repairPortoPT();
    const nec = checkNothingElseChanged(before, after, ALLOWLIST);
    expect(nec.firstOffending).toBeNull();
    expect(nec.pass).toBe(true);
    expect(nec.changedPaths).toEqual([...ALLOWLIST].sort());
    expect(simulateReceiverCheck(after, RECEIVER_POLICY_V1).outcome).toBe('ACCEPTED_BY_SIMULATED_CHECK');
  });
});
