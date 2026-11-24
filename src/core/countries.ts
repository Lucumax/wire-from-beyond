import data from '../data/iso3166-alpha2.json';

const CODES: ReadonlySet<string> = new Set(data.codes);

/** True when code is an officially assigned ISO 3166-1 alpha-2 code (exact, uppercase). */
export function isAlpha2(code: string): boolean {
  return CODES.has(code);
}
