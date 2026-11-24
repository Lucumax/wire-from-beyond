// STUB (task 1.3). Signatures are frozen; bodies are filled in by the task named below.
// Task 2h (F04), task 4 (F08, A14, A15).
import type { ConfirmationRecord, Finding, Instant, PlaceRow, Proposal, RepairChoice, Translation } from './types';

/** Validates a choice. Never changes the translation. */
export function proposeRepair(
  translation: Translation,
  findings: readonly Finding[],
  choice: RepairChoice,
  places: readonly PlaceRow[],
): Proposal {
  void translation;
  void findings;
  void choice;
  void places;
  throw new Error('not implemented');
}

/** Applies a valid proposal: only allowlisted paths change, each set-by-person. */
export function confirmRepair(
  translation: Translation,
  proposal: Proposal,
  places: readonly PlaceRow[],
  instant: Instant,
): { translation: Translation; record: ConfirmationRecord } {
  void translation;
  void proposal;
  void places;
  void instant;
  throw new Error('not implemented');
}
