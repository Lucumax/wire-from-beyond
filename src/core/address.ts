// STUB (task 1.3). Signatures are frozen; bodies are filled in by the task named below.
// Task 2c. townCandidate is the only function that reads free text as a town (R33).
import type { AddressReading, ParsedMessage, SourceLine } from './types';

/** Address lines of :50K: or :59: after the account and name lines. */
export function readAddress(lines: string[]): AddressReading {
  void lines;
  throw new Error('not implemented');
}

/** R33 pattern on the trimmed line; returns the text after the postcode, or null. */
export function townCandidate(line: string): string | null {
  void line;
  throw new Error('not implemented');
}

/** Last line of :59: after its account line and name line; null when there is none. */
export function creditorLastAddressLine(msg: ParsedMessage): SourceLine | null {
  void msg;
  throw new Error('not implemented');
}
