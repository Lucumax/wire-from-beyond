import { describe, expect, it } from 'vitest';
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

  it('every row has normalized = normalizeName(name)', () => {
    expect(PLACES).toHaveLength(3);
    for (const r of PLACES) expect(r.normalized).toBe(normalizeName(r.name));
  });
});
