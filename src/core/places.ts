// STUB (task 1.3). Signatures are frozen; bodies are filled in by the task named below.
// Task 2c (3 rows), task 5 (about 40 rows).
import type { PlaceRow } from './types';

/** NFD, strip combining marks, uppercase, collapse whitespace, trim. */
export function normalizeName(s: string): string {
  void s;
  throw new Error('not implemented');
}

/** Rows of that country whose normalized name equals normalizeName(candidateText); [] when candidateText is null. */
export function placeCandidates(rows: readonly PlaceRow[], country: string, candidateText: string | null): PlaceRow[] {
  void rows;
  void country;
  void candidateText;
  throw new Error('not implemented');
}

export const PLACES: readonly PlaceRow[] = Object.freeze([]);
