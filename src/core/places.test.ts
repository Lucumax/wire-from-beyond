import { describe, expect, it } from 'vitest';
import { isAlpha2 } from './countries';
import { PLACES, normalizeName, placeCandidates } from './places';

describe('places', () => {
  it('normalizeName strips accents and collapses spaces', () => {
    expect(normalizeName('  São   Paulo ')).toBe('SAO PAULO');
    expect(normalizeName('Porto')).toBe('PORTO');
  });

  it('candidates only for the chosen country', () => {
    expect(placeCandidates(PLACES, 'PT', 'PORTO').map((r) => r.id)).toEqual(['pt-porto']);
    expect(placeCandidates(PLACES, 'BR', 'PORTO')).toEqual([]);
    expect(placeCandidates(PLACES, 'PT', 'PORTO ALEGRE')).toEqual([]);
    expect(placeCandidates(PLACES, 'BR', 'PORTO ALEGRE').map((r) => r.id)).toEqual(['br-porto-alegre']);
    expect(placeCandidates(PLACES, 'PT', null)).toEqual([]);
  });

  it('every row has id, country, name, normalized = normalizeName(name)', () => {
    for (const r of PLACES) {
      expect(r.id).toMatch(/^[a-z]{2}-[a-z0-9-]+$/);
      expect(r.name.length).toBeGreaterThan(0);
      expect(r.country).toMatch(/^[A-Z]{2}$/);
      expect(r.normalized).toBe(normalizeName(r.name));
    }
  });
  it('countries are valid alpha-2', () => {
    for (const r of PLACES) expect(isAlpha2(r.country), r.id).toBe(true);
  });
  it('ids are unique', () => {
    expect(new Set(PLACES.map((r) => r.id)).size).toBe(PLACES.length);
  });
  it('about 40 rows', () => {
    expect(PLACES.length).toBeGreaterThanOrEqual(35);
    expect(PLACES.length).toBeLessThanOrEqual(45);
  });
  it('no duplicate (country, normalized) pair', () => {
    expect(new Set(PLACES.map((r) => r.country + '|' + r.normalized)).size).toBe(PLACES.length);
  });
});
