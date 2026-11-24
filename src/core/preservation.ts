// STUB (task 1.3). Signatures are frozen; bodies are filled in by the task named below.
// Task 2e. Nothing-else-changed check (R37).
import type { LeafPath, OutputModel, PreservationResult } from './types';

export function checkNothingElseChanged(
  before: OutputModel,
  after: OutputModel,
  allowlist: readonly LeafPath[],
): PreservationResult {
  void before;
  void after;
  void allowlist;
  throw new Error('not implemented');
}
