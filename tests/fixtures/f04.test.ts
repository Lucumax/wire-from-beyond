// Task 3: F04 complete, exact map equality with the independently prepared expected file (R38 b).
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { runCase } from '../../src/core/pipeline';
import { PLACES } from '../../src/core/places';
import { checkNothingElseChanged } from '../../src/core/preservation';
import { RECEIVER_POLICY_V1, simulateReceiverCheck } from '../../src/core/receiver';
import { confirmRepair, proposeRepair } from '../../src/core/repair';

const root = resolve(import.meta.dirname, '../..');
const INSTANT = '2026-11-02T09:00:00Z';
const ALLOWLIST = ['CdtTrfTxInf/Cdtr/PstlAdr/TwnNm', 'CdtTrfTxInf/Cdtr/PstlAdr/Ctry'];

const expected = JSON.parse(readFileSync(resolve(root, 'expected/returns/WFB-RETURN-01.expected_return_and_repair.json'), 'utf8'));
const unchangedValues: Record<string, string> = expected.expectedAfterRepair.unchangedValues;
const changedPaths: Record<string, string> = expected.expectedAfterRepair.changedPaths;

const result = runCase(readFileSync(resolve(root, 'fixtures/mt103/F04_address_no_country.txt'), 'utf8'), INSTANT);
const before = result.translation!.model;
const proposal = proposeRepair(result.translation!, result.findings, { country: 'PT', placeEntryId: 'pt-porto' }, PLACES);
const after = confirmRepair(result.translation!, proposal, PLACES, INSTANT).translation.model;

describe('F04 complete (WFB-RETURN-01)', () => {
  it('outcome is TRANSLATED', () => {
    expect(result.outcome.kind).toBe('TRANSLATED');
  });

  it('before-repair map equals the 27 unchangedValues exactly', () => {
    expect(Object.keys(unchangedValues)).toHaveLength(27);
    expect({ ...before }).toEqual(unchangedValues);
  });

  it('after-repair map equals unchangedValues plus changedPaths exactly', () => {
    expect({ ...after }).toEqual({ ...unchangedValues, ...changedPaths });
  });

  it('counts 29, 2, 27', () => {
    const nec = checkNothingElseChanged(before, after, ALLOWLIST);
    expect(nec.pass).toBe(true);
    expect({ compared: nec.compared, changed: nec.changed, unchanged: nec.unchanged }).toEqual(expected.expectedAfterRepair.counts);
  });

  it('return equals expectedReturn', () => {
    expect(result.receiver).toMatchObject({
      outcome: expected.expectedReturn.outcome,
      reasonText: expected.expectedReturn.reasonText,
      failedPaths: expected.expectedReturn.failedPaths,
      reasonCode: expected.expectedReturn.reasonCode,
    });
  });

  it('findings equal expectedFindings (item, kind, line, source text, candidate text, hint present)', () => {
    const shape = (f: Record<string, unknown>) => ({
      item: f.item,
      kind: f.kind,
      sourceLineNumber: f.sourceLineNumber ?? null,
      sourceText: f.sourceText ?? null,
      candidateText: f.candidateText ?? null,
      hasHint: typeof f.hint === 'string',
    });
    expect(result.findings.map((f) => shape(f as unknown as Record<string, unknown>))).toEqual(expected.expectedFindings.map(shape));
  });

  it('receiver ACCEPTED_BY_SIMULATED_CHECK after repair', () => {
    expect(simulateReceiverCheck(after, RECEIVER_POLICY_V1).outcome).toBe(expected.expectedAfterRepair.receiverOutcome);
  });

  it('CreDtTm equals the injected instant', () => {
    expect(before['GrpHdr/CreDtTm']).toBe(INSTANT);
  });
});
