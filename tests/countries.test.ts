import { describe, expect, it } from 'vitest';
import data from '../src/data/iso3166-alpha2.json';
import { isAlpha2 } from '../src/core/countries';

describe('countries', () => {
  it('has 249 unique two-letter codes', () => {
    expect(data.codes).toHaveLength(249);
    expect(new Set(data.codes).size).toBe(249);
    for (const c of data.codes) expect(c).toMatch(/^[A-Z]{2}$/);
  });

  it('knows the fixture countries and rejects non-codes', () => {
    expect(isAlpha2('PT')).toBe(true);
    expect(isAlpha2('US')).toBe(true);
    expect(isAlpha2('BR')).toBe(true);
    expect(isAlpha2('pt')).toBe(false);
    expect(isAlpha2('XX')).toBe(false);
    expect(isAlpha2('12')).toBe(false);
  });
});
