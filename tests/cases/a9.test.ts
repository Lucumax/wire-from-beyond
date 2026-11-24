// A9: edit the amount, check fails with counts 29/3/26, revert, check passes with 29/2/27.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { runCase } from '../../src/core/pipeline';
import { PLACES } from '../../src/core/places';
import { RECEIVER_POLICY_V1 } from '../../src/core/receiver';
import { confirmRepair, proposeRepair } from '../../src/core/repair';
import { editValue, revert, runCheck, startSession, visibleStatus } from '../../src/core/status';

const root = resolve(import.meta.dirname, '../..');
const INSTANT = '2026-11-02T09:00:00Z';
const result = runCase(readFileSync(resolve(root, 'fixtures/mt103/F04_address_no_country.txt'), 'utf8'), INSTANT);
const before = result.translation!;
const proposal = proposeRepair(before, result.findings, { country: 'PT', placeEntryId: 'pt-porto' }, PLACES);
const repaired = confirmRepair(before, proposal, PLACES, INSTANT).translation;
const AMT = 'CdtTrfTxInf/IntrBkSttlmAmt';
const checked = () => runCheck(startSession(before.model, repaired.model), RECEIVER_POLICY_V1);

describe('A9', () => {
  it('A9 full sequence with counts 29/3/26 then 29/2/27', () => {
    const s0 = checked();
    expect(visibleStatus(s0).nec).toMatchObject({ kind: 'PASS', compared: 29, changed: 2, unchanged: 27 });
    expect(visibleStatus(s0).receiver).toMatchObject({ kind: 'RESULT', result: { outcome: 'ACCEPTED_BY_SIMULATED_CHECK' } });

    const s1 = editValue(s0, AMT, '3100.00');
    expect(visibleStatus(s1)).toEqual({ nec: { kind: 'NOT_CHECKED' }, receiver: { kind: 'NOT_CHECKED' } });

    const s2 = runCheck(s1, RECEIVER_POLICY_V1);
    const v2 = visibleStatus(s2);
    expect(v2.nec).toMatchObject({
      kind: 'FAILED',
      pass: false,
      compared: 29,
      changed: 3,
      unchanged: 26,
      firstOffending: { path: AMT, before: '310.00', after: '3100.00' },
    });
    if (v2.nec.kind !== 'FAILED') throw new Error('unreachable');
    expect(v2.nec.changedPaths).toContain(AMT);
    expect(v2.nec.changedPaths).not.toContain('CdtTrfTxInf/InstdAmt');
    expect(v2.nec.changedPaths).not.toContain('CdtTrfTxInf/IntrBkSttlmAmt/@Ccy');
    expect(v2.nec.changedPaths).not.toContain('CdtTrfTxInf/InstdAmt/@Ccy');
    expect(v2.receiver).toEqual({ kind: 'SKIPPED', text: 'Skipped (the nothing-else-changed check failed)' });

    const s3 = revert(s2);
    expect(s3.current[AMT]).toBe('310.00');
    expect(visibleStatus(s3)).toEqual({ nec: { kind: 'NOT_CHECKED' }, receiver: { kind: 'NOT_CHECKED' } });

    const v4 = visibleStatus(runCheck(s3, RECEIVER_POLICY_V1));
    expect(v4.nec).toMatchObject({ kind: 'PASS', compared: 29, changed: 2, unchanged: 27 });
    expect(v4.receiver).toMatchObject({ kind: 'RESULT', result: { outcome: 'ACCEPTED_BY_SIMULATED_CHECK' } });
  });
});