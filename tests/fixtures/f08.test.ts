import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { runCase } from '../../src/core/pipeline';
import { PLACES, placeCandidates } from '../../src/core/places';
import { checkNothingElseChanged } from '../../src/core/preservation';
import { RECEIVER_POLICY_V1, simulateReceiverCheck } from '../../src/core/receiver';
import { afterRepairStatus, confirmRepair, proposeRepair } from '../../src/core/repair';

const root = resolve(import.meta.dirname, '../..');
const INSTANT = '2026-11-02T09:00:00Z';
const ALLOWLIST = ['CdtTrfTxInf/Cdtr/PstlAdr/TwnNm', 'CdtTrfTxInf/Cdtr/PstlAdr/Ctry'];
const fixture = (n: string): string => readFileSync(resolve(root, 'fixtures/mt103', n), 'utf8');
const expectedFile = (n: string) => JSON.parse(readFileSync(resolve(root, 'expected/returns', n), 'utf8'));
const ret = expectedFile('WFB-ABSENT-01.expected_return_and_repair.json');
const co = expectedFile('WFB-ABSENT-01.expected_after_country_only.json');
const exp = co.expectedAfterCountryOnlyRepair;
const unchangedValues: Record<string, string> = exp.unchangedValues;

const result = runCase(fixture('F08_address_never_supplied.txt'), INSTANT);
const before = result.translation!.model;
const proposal = proposeRepair(result.translation!, result.findings, { country: 'PT', placeEntryId: null }, PLACES);
const after = confirmRepair(result.translation!, proposal, PLACES, INSTANT).translation.model;
const townFinding = result.findings.find((f) => f.item === 'town')!;

describe('F08 complete (WFB-ABSENT-01)', () => {
  it('both findings NEVER_SUPPLIED, candidate null, no town candidates', () => {
    const shape = (f: Record<string, unknown>) => ({
      item: f.item,
      kind: f.kind,
      sourceLineNumber: f.sourceLineNumber ?? null,
      sourceText: f.sourceText ?? null,
      candidateText: f.candidateText ?? null,
      hasHint: typeof f.hint === 'string',
    });
    const expectedShape = ret.expectedFindings.map((f: Record<string, unknown>) =>
      shape({ ...f, hint: f.hint }),
    );
    expect(result.findings.map((f) => shape(f as unknown as Record<string, unknown>))).toEqual(expectedShape);
    expect(townFinding.candidateText).toBeNull();
    expect(placeCandidates(PLACES, 'PT', townFinding.candidateText)).toEqual(ret.expectedTownCandidates);
    expect(ret.expectedTownCandidates).toEqual([]);
  });

  it('returned with both failed paths', () => {
    expect(result.receiver).toMatchObject({
      outcome: ret.expectedReturn.outcome,
      reasonText: ret.expectedReturn.reasonText,
      failedPaths: ret.expectedReturn.failedPaths,
      reasonCode: ret.expectedReturn.reasonCode,
    });
  });

  it('before-repair map equals unchangedValues exactly', () => {
    expect({ ...before }).toEqual(unchangedValues);
  });

  it('country-only Confirm of PT gives unchangedValues plus Ctry exactly', () => {
    expect(proposal.ok).toBe(true);
    if (proposal.ok) {
      expect(proposal.kind).toBe('country-only');
      expect(proposal.label).toBe('Confirm country PT only; the town stays unresolved');
    }
    expect({ ...after }).toEqual({ ...unchangedValues, ...exp.changedPaths });
  });

  it('counts 27, 1, 26', () => {
    const nec = checkNothingElseChanged(before, after, ALLOWLIST);
    expect(nec.pass).toBe(true);
    expect({ compared: nec.compared, changed: nec.changed, unchanged: nec.unchanged }).toEqual(exp.counts);
    expect(exp.counts).toEqual({ compared: 27, changed: 1, unchanged: 26 });
  });

  it('still RETURNED naming TwnNm, town left unresolved, next action Ask the sender for the town', () => {
    const r = simulateReceiverCheck(after, RECEIVER_POLICY_V1);
    expect(r.outcome).toBe(exp.receiverOutcome);
    const s = afterRepairStatus(after, r);
    expect(s.stillReturned).toBe(true);
    expect(s.remainingFailedPaths).toEqual(exp.failedPaths);
    expect(s.townStatus).toBe(exp.townStatus);
    expect(s.nextAction).toBe('Ask the sender for the town');
  });

  it('TwnNm absent before and after', () => {
    for (const p of exp.absentBeforeAndAfter) {
      expect(Object.hasOwn(before, p)).toBe(false);
      expect(Object.hasOwn(after, p)).toBe(false);
    }
  });
});
