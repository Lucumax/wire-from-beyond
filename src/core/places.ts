// Task 2c (3 rows), task 5 (about 40 rows).
import type { PlaceRow } from './types';
import placesData from '../data/places.json';

/** NFD, strip combining marks, uppercase, collapse whitespace, trim. */
export function normalizeName(s: string): string {
  return s.normalize('NFD').replace(/\p{M}/gu, '').toUpperCase().replace(/\s+/g, ' ').trim();
}

/** Rows of that country whose normalized name equals normalizeName(candidateText); [] when candidateText is null. */
export function placeCandidates(rows: readonly PlaceRow[], country: string, candidateText: string | null): PlaceRow[] {
  if (candidateText === null) return [];
  const wanted = normalizeName(candidateText);
  return rows.filter((r) => r.country === country && r.normalized === wanted);
}

export const PLACES: readonly PlaceRow[] = Object.freeze(
  (placesData.rows as PlaceRow[]).map((r) => Object.freeze({ ...r })),
);
