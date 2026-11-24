// Task 5.1: check session. F04 repaired with Porto and PT.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { runCase } from '../core/pipeline';
import { PLACES } from '../core/places';
import { RECEIVER_POLICY_V1 } from '../core/receiver';
import { confirmRepair, proposeRepair } from '../core/repair';
import { editValue, revert, runCheck, startSession, visibleStatus } from '../core/status';

const root = resolve(import.meta.dirname, '../..');
const INSTANT = '2026-11-02T09:00:00Z';
const result = runCase(readFileSync(resolve(root, 'fixtures/mt103/F04_address_no_country.txt'), 'utf8'), INSTANT);
const before = result.translation!;
const proposal = proposeRepair(before, result.findings, { country: 'PT', placeEntryId: 'pt-porto' }, PLACES);
const repaired = confirmRepair(before, proposal, PLACES, INSTANT).translation;
const AMT = 'CdtTrfTxInf/IntrBkSttlmAmt';
const checked = () => runCheck(startSession(before.model, repaired.model), RECEIVER_POLICY_V1);

describe('status', () => {
  it('edit turns both statuses to Not checked', () => {
    const s = checked();
    expect(visibleStatus(s).nec.kind).toBe('PASS');
    const e = editValue(s, AMT, '3100.00');
    expect(visibleStatus(e)).toEqual({ nec: { kind: 'NOT_CHECKED' }, receiver: { kind: 'NOT_CHECKED' } });
  });

  it('check runs nothing-else-changed first', () => {
    const s = checked();
    const v = visibleStatus(s);
    expect(v.nec.kind).toBe('PASS');
    expect(v.receiver).toEqual({
      kind: 'RESULT',
      result: { outcome: 'ACCEPTED_BY_SIMULATED_CHECK', policyId: RECEIVER_POLICY_V1.id },
    });
    // Receiver would reject a missing required path, but the failed check must come first and skip it.
    const bad = runCheck(editValue(startSession(before.model, repaired.model), AMT, '1.00'), RECEIVER_POLICY_V1);
    expect(visibleStatus(bad).nec.kind).toBe('FAILED');
    expect(visibleStatus(bad).receiver.kind).toBe('SKIPPED');
  });

  it('failed check skips the receiver', () => {
    const s = runCheck(editValue(startSession(before.model, repaired.model), AMT, '3100.00'), RECEIVER_POLICY_V1);
    const v = visibleStatus(s);
    expect(v.nec.kind).toBe('FAILED');
    expect(v.receiver).toEqual({ kind: 'SKIPPED', text: 'Skipped (the nothing-else-changed check failed)' });
  });

  it('revert shows Not checked, not the old pass', () => {
    const s = checked();
    const r = revert(editValue(s, AMT, '3100.00'));
    expect(r.current[AMT]).toBe('310.00');
    expect(visibleStatus(r)).toEqual({ nec: { kind: 'NOT_CHECKED' }, receiver: { kind: 'NOT_CHECKED' } });
  });

  it('a fresh check after revert shows the new result', () => {
    const s = checked();
    const r = runCheck(revert(editValue(s, AMT, '3100.00')), RECEIVER_POLICY_V1);
    expect(visibleStatus(r).nec.kind).toBe('PASS');
    expect(visibleStatus(r).receiver.kind).toBe('RESULT');
  });

  it('visible status requires the same revision and hash', () => {
    const s = checked();
    expect(visibleStatus(s).nec.kind).toBe('PASS');
    // same content, different revision
    expect(visibleStatus({ ...s, revision: s.revision + 1 }).nec.kind).toBe('NOT_CHECKED');
    // same revision, different content
    expect(visibleStatus({ ...s, current: { ...s.current, [AMT]: '1.00' } }).nec.kind).toBe('NOT_CHECKED');
  });
});