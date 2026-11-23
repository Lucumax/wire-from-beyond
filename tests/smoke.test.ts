import { describe, expect, it } from 'vitest';
import fc from 'fast-check';

describe('smoke', () => {
  it('suite runs', () => {
    expect(1 + 1).toBe(2);
  });

  it('fast-check is available', () => {
    fc.assert(fc.property(fc.string(), (s) => s.length >= 0));
  });
});
