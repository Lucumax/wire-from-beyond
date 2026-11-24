// Task 2b. Amounts are strings; never a JS number (R4, tech.md).
import type { DecimalString } from './types';

/** MT amount: digits, one decimal comma, optional decimals, at most 15 characters. */
const MT_AMOUNT = /^([0-9]+),([0-9]*)$/;

/** "310,00" to "310.00"; "1250," to "1250". Text operations only. Null when not a valid MT amount. */
export function readAmount(mt: string): DecimalString | null {
  if (mt.length > 15) return null;
  const m = MT_AMOUNT.exec(mt);
  if (!m) return null;
  const [, whole, decimals] = m as unknown as [string, string, string];
  return decimals.length > 0 ? `${whole}.${decimals}` : whole;
}

/** "USD310,00" to { ccy: "USD", amount: "310.00" }; null when invalid. */
export function readCcyAmount(value: string): { ccy: string; amount: DecimalString } | null {
  const m = /^([A-Z]{3})(.+)$/.exec(value);
  if (!m) return null;
  const amount = readAmount(m[2] as string);
  return amount === null ? null : { ccy: m[1] as string, amount };
}

function isLeapYear(y: number): boolean {
  return (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
}

/** "261105" to "2026-11-05". Century rule: YY 00-79 is 20YY, 80-99 is 19YY. Null for an impossible date. No time zone. */
export function readDate(yymmdd: string): string | null {
  const m = /^([0-9]{2})([0-9]{2})([0-9]{2})$/.exec(yymmdd);
  if (!m) return null;
  const [, yy, mm, dd] = m as unknown as [string, string, string, string];
  const yyNum = Number.parseInt(yy, 10);
  const year = yyNum <= 79 ? 2000 + yyNum : 1900 + yyNum;
  const month = Number.parseInt(mm, 10);
  const day = Number.parseInt(dd, 10);
  if (month < 1 || month > 12 || day < 1) return null;
  const daysInMonth = [31, isLeapYear(year) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][month - 1] as number;
  if (day > daysInMonth) return null;
  return `${year}-${mm}-${dd}`;
}
