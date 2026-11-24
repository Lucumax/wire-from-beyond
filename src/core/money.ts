// STUB (task 1.3). Signatures are frozen; bodies are filled in by the task named below.
// Task 2b. Amounts are strings; never a JS number.
import type { DecimalString } from './types';

/** "310,00" to "310.00"; null when not a valid MT amount. */
export function readAmount(mt: string): DecimalString | null {
  void mt;
  throw new Error('not implemented');
}

/** "USD310,00" to { ccy: "USD", amount: "310.00" }; null when invalid. */
export function readCcyAmount(value: string): { ccy: string; amount: DecimalString } | null {
  void value;
  throw new Error('not implemented');
}

/** "261105" to "2026-11-05"; YY 00-79 is 20YY, 80-99 is 19YY; null for an impossible date. */
export function readDate(yymmdd: string): string | null {
  void yymmdd;
  throw new Error('not implemented');
}
