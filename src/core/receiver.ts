// STUB (task 1.3). Signatures are frozen; bodies are filled in by the task named below.
// Task 2d. Simulated receiving bank (R31).
import type { OutputModel, ReceiverPolicy, ReceiverResult } from './types';

export const RECEIVER_POLICY_V1: ReceiverPolicy = Object.freeze({
  id: 'receiver-policy.v1',
  requiredPaths: Object.freeze(['CdtTrfTxInf/Cdtr/PstlAdr/TwnNm', 'CdtTrfTxInf/Cdtr/PstlAdr/Ctry']),
});

export function simulateReceiverCheck(output: OutputModel, policy: ReceiverPolicy): ReceiverResult {
  void output;
  void policy;
  throw new Error('not implemented');
}
