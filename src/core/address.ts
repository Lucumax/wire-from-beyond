// Task 2c. townCandidate is the only function that reads free text as a town (R33).
// townCandidate and creditorLastAddressLine were written before the parallel group (task 2b step)
// because findings.ts imports them. readAddress is task 2c.
import { RULES } from './rules';
import type { AddressReading, ParsedMessage, SourceLine } from './types';

/** mapping.md rule 7, R33. Applied to the trimmed line. */
export const TOWN_CANDIDATE_PATTERN = /^[0-9]{4}-[0-9]{3} ([A-Z]+( [A-Z]+)*)$/;

/** Address lines of :50K: or :59: after the account and name lines. */
export function readAddress(lines: string[]): AddressReading {
  const last = lines.length > 0 ? RULES['last-line-town-country'](lines[lines.length - 1] as string) : null;
  if (last) {
    return { townName: last.town, country: last.country, adrLines: lines.slice(0, -1), settled: true };
  }
  return { townName: null, country: null, adrLines: [...lines], settled: false };
}

/** R33 pattern on the trimmed line; returns the text after the postcode, or null. */
export function townCandidate(line: string): string | null {
  const m = TOWN_CANDIDATE_PATTERN.exec(line.trim());
  return m ? (m[1] as string) : null;
}

/**
 * Last line of :59: after its account line and name line; null when there is none.
 * The account line is the first line when it starts with "/". The name line follows it.
 */
export function creditorLastAddressLine(msg: ParsedMessage): SourceLine | null {
  const field = msg.fields.find((f) => f.tag === ':59:');
  if (!field) return null;
  const skip = field.lines[0]?.text.startsWith('/') ? 2 : 1;
  const addressLines = field.lines.slice(skip);
  return addressLines.length > 0 ? (addressLines[addressLines.length - 1] as SourceLine) : null;
}
