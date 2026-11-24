import { describe, expect, it } from 'vitest';
import { contentHash } from './hash';

describe('contentHash', () => {
  it('same model same hash, any value change changes hash', () => {
    const m = { a: '1', b: '2' };
    expect(contentHash(m)).toBe(contentHash({ ...m }));
    expect(contentHash({ ...m, b: '3' })).not.toBe(contentHash(m));
    expect(contentHash({ ...m, c: '' })).not.toBe(contentHash(m));
  });
  it('key order does not change the hash', () => {
    expect(contentHash({ a: '1', b: '2' })).toBe(contentHash({ b: '2', a: '1' }));
  });
  it('returns 16 hex characters', () => {
    expect(contentHash({})).toMatch(/^[0-9a-f]{16}$/);
    expect(contentHash({ a: 'é' })).toMatch(/^[0-9a-f]{16}$/);
  });
  it('known value', () => {
    let h = 0xcbf29ce484222325n;
    for (const c of '[]') {
      h ^= BigInt(c.charCodeAt(0));
      h = (h * 0x100000001b3n) % 2n ** 64n;
    }
    expect(contentHash({})).toBe(h.toString(16).padStart(16, '0'));
  });
});
