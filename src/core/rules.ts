// Task 2b. The rule table (R28). Every derived provenance record names one of these keys.
import { isAlpha2 } from './countries';
import { readAmount, readDate } from './money';
import type { AccountTarget, RuleTable, TownCountry } from './types';

const BIC8_OR_11 = /^[A-Z]{6}[A-Z0-9]{2}([A-Z0-9]{3})?$/;
const LT_ADDRESS = /^[A-Z]{6}[A-Z0-9]{2}[A-Z0-9][A-Z0-9]{3}$/;
const TOWN_CC = /^([A-Za-z]+(?: [A-Za-z]+)*) ([A-Z]{2})$/;
const IBAN_SHAPE = /^[A-Z]{2}[0-9]{2}[A-Z0-9]{11,30}$/;

function bic12ToBic11(bic: string): string | null {
  if (BIC8_OR_11.test(bic)) return bic;
  if (LT_ADDRESS.test(bic)) return bic.slice(0, 8) + bic.slice(9);
  return null;
}

function lastLineTownCountry(line: string): TownCountry | null {
  const m = TOWN_CC.exec(line.trim());
  if (!m) return null;
  const country = m[2] as string;
  if (!isAlpha2(country)) return null;
  return { town: m[1] as string, country };
}

function accountIbanOrOther(account: string): AccountTarget | null {
  const id = account.trim();
  if (id.length === 0) return null;
  return { kind: IBAN_SHAPE.test(id) ? 'IBAN' : 'Othr', id };
}

export const RULES: Readonly<RuleTable> = Object.freeze({
  'bic12-to-bic11': bic12ToBic11,
  'mt-decimal': readAmount,
  'yymmdd-century': readDate,
  'sha-to-shar': (code: string) => (code === 'SHA' ? 'SHAR' : null),
  'our-to-debt': (code: string) => (code === 'OUR' ? 'DEBT' : null),
  'msgid-from-20': (ref: string) => (ref.trim().length > 0 ? ref.trim() : null),
  'last-line-town-country': lastLineTownCountry,
  'account-iban-or-other': accountIbanOrOther,
});
