// Task 2d. Simulated receiving bank (R31). Pure: no I/O.
import { LS, TEXT } from './strings';
import type { OutputModel, ReceiverPolicy, ReceiverResult } from './types';

export const RECEIVER_POLICY_V1: ReceiverPolicy = Object.freeze({
  id: 'receiver-policy.v1',
  requiredPaths: Object.freeze(['CdtTrfTxInf/Cdtr/PstlAdr/TwnNm', 'CdtTrfTxInf/Cdtr/PstlAdr/Ctry']),
});

export function simulateReceiverCheck(output: OutputModel, policy: ReceiverPolicy): ReceiverResult {
  const failedPaths = policy.requiredPaths.filter((p) => {
    const v = Object.prototype.hasOwnProperty.call(output, p) ? output[p] : undefined;
    return v === undefined || v.trim() === '';
  });
  if (failedPaths.length === 0) {
    return { outcome: 'ACCEPTED_BY_SIMULATED_CHECK', policyId: policy.id };
  }
  return {
    outcome: 'RETURNED',
    policyId: policy.id,
    reasonText: LS.returnReason,
    failedPaths,
    reasonCode: null,
    label: TEXT.receiverLabel,
  };
}
