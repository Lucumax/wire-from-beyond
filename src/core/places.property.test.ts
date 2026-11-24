import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { PLACES, normalizeName, placeCandidates } from './places';

const countries = [...new Set(PLACES.map((r) => r.country))];
const candidate = fc.oneof(fc.string(), fc.constantFrom(...PLACES.map((r) => r.normalized)), fc.constantFrom(...PLACES.map((r) => r.name.toLowerCase())));

describe('places properties', () => {
  it('PR15 no guessed candidate', () => {
    fc.assert(
      fc.property(fc.constantFrom(...countries), candidate, (country, text) => {
        for (const r of placeCandidates(PLACES, country, text)) {
          expect(r.country).toBe(country);
          expect(r.normalized).toBe(normalizeName(text));
        }
        expect(placeCandidates(PLACES, country, null)).toEqual([]);
      }),
      { numRuns: 200 },
    );
  });
});
