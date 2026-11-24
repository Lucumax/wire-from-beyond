// STUB (task 1.3). Signatures are frozen; bodies are filled in by the task named below.
// Task 5. Check session (R22).
import type { CheckSession, LeafPath, NecStatus, OutputModel, ReceiverPolicy, ReceiverStatus } from './types';

export function startSession(base: OutputModel, current: OutputModel): CheckSession {
  void base;
  void current;
  throw new Error('not implemented');
}

export function editValue(s: CheckSession, path: LeafPath, value: string): CheckSession {
  void s;
  void path;
  void value;
  throw new Error('not implemented');
}

export function revert(s: CheckSession): CheckSession {
  void s;
  throw new Error('not implemented');
}

export function runCheck(s: CheckSession, policy: ReceiverPolicy): CheckSession {
  void s;
  void policy;
  throw new Error('not implemented');
}

export function visibleStatus(s: CheckSession): { nec: NecStatus; receiver: ReceiverStatus } {
  void s;
  throw new Error('not implemented');
}
