// Task 5. Check session (R22, R39). Results are tied to the checked output's hash AND revision,
// so an edit, a revert or a repair always shows "Not checked" until runCheck runs again.
import { REPAIR_ALLOWLIST } from './allowlist';
import { contentHash } from './hash';
import { checkNothingElseChanged } from './preservation';
import { simulateReceiverCheck } from './receiver';
import { TEXT } from './strings';
import type { CheckSession, LeafPath, NecStatus, OutputModel, ReceiverPolicy, ReceiverStatus } from './types';

const NOT_CHECKED = Object.freeze({ kind: 'NOT_CHECKED' as const });

/** base: output before the repair; current: output now (for example right after Confirm). */
export function startSession(base: OutputModel, current: OutputModel): CheckSession {
  return Object.freeze({ base, current, revision: 0, lastEdit: null, checked: null });
}

/** Edit one value. Earlier results stay stored but are no longer visible. */
export function editValue(s: CheckSession, path: LeafPath, value: string): CheckSession {
  const previous = Object.prototype.hasOwnProperty.call(s.current, path) ? (s.current[path] as string) : null;
  const current = Object.freeze({ ...s.current, [path]: value });
  return Object.freeze({ ...s, current, revision: s.revision + 1, lastEdit: { path, previous } });
}

/** Restore the value from before the last edit. Results stay "Not checked" until runCheck. */
export function revert(s: CheckSession): CheckSession {
  if (s.lastEdit === null) return s;
  const { path, previous } = s.lastEdit;
  const next: Record<LeafPath, string> = { ...s.current };
  if (previous === null) delete next[path];
  else next[path] = previous;
  return Object.freeze({ ...s, current: Object.freeze(next), revision: s.revision + 1, lastEdit: null });
}

/** Nothing-else-changed first; the simulated receiver runs only when it passes (R22). */
export function runCheck(s: CheckSession, policy: ReceiverPolicy): CheckSession {
  const result = checkNothingElseChanged(s.base, s.current, REPAIR_ALLOWLIST);
  const nec: NecStatus = { kind: result.pass ? 'PASS' : 'FAILED', ...result };
  const receiver: ReceiverStatus = result.pass
    ? { kind: 'RESULT', result: simulateReceiverCheck(s.current, policy) }
    : { kind: 'SKIPPED', text: TEXT.receiverSkipped };
  return Object.freeze({ ...s, checked: { revision: s.revision, hash: contentHash(s.current), nec, receiver } });
}

/** Results are visible only for the exact output and revision that was checked. */
export function visibleStatus(s: CheckSession): { nec: NecStatus; receiver: ReceiverStatus } {
  const c = s.checked;
  if (c === null || c.revision !== s.revision || c.hash !== contentHash(s.current)) {
    return { nec: NOT_CHECKED, receiver: NOT_CHECKED };
  }
  return { nec: c.nec, receiver: c.receiver };
}
