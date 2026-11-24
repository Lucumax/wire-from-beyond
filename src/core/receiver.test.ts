import { describe, expect, it } from 'vitest';
import { RECEIVER_POLICY_V1, simulateReceiverCheck } from './receiver';

const TWN = 'CdtTrfTxInf/Cdtr/PstlAdr/TwnNm';
const CTRY = 'CdtTrfTxInf/Cdtr/PstlAdr/Ctry';

describe('simulateReceiverCheck', () => {
  it('RETURNED with both failed paths and the exact reason text', () => {
    const r = simulateReceiverCheck({ 'CdtTrfTxInf/Cdtr/Nm': 'X' }, RECEIVER_POLICY_V1);
    expect(r.outcome).toBe('RETURNED');
    if (r.outcome !== 'RETURNED') return;
    expect(r.failedPaths).toEqual([TWN, CTRY]);
    expect(r.reasonText).toBe('Returned: beneficiary address incomplete (made-up example)');
    expect(r.policyId).toBe('receiver-policy.v1');
    expect(r.label).toBe('reported by the simulated receiving bank');
  });

  it('ACCEPTED when town and country present', () => {
    const r = simulateReceiverCheck({ [TWN]: 'Porto', [CTRY]: 'PT' }, RECEIVER_POLICY_V1);
    expect(r).toEqual({ outcome: 'ACCEPTED_BY_SIMULATED_CHECK', policyId: 'receiver-policy.v1' });
  });

  it('reasonCode is null', () => {
    const r = simulateReceiverCheck({}, RECEIVER_POLICY_V1);
    expect(r.outcome === 'RETURNED' && r.reasonCode).toBeNull();
  });

  it('only the missing path fails', () => {
    const a = simulateReceiverCheck({ [TWN]: 'Porto' }, RECEIVER_POLICY_V1);
    expect(a.outcome === 'RETURNED' && a.failedPaths).toEqual([CTRY]);
    const b = simulateReceiverCheck({ [TWN]: '  ', [CTRY]: 'PT' }, RECEIVER_POLICY_V1);
    expect(b.outcome === 'RETURNED' && b.failedPaths).toEqual([TWN]);
  });
});
