import { describe, expect, it } from 'vitest';
import { plainDate } from './format';

describe('plainDate', () => {
  it('shows the ISO value date as day, short month and year', () => {
    expect(plainDate('2026-11-05')).toBe('5 Nov 2026');
    expect(plainDate('2026-11-10')).toBe('10 Nov 2026');
    expect(plainDate('2024-02-29')).toBe('29 Feb 2024');
  });

  it('returns anything else unchanged', () => {
    expect(plainDate('2026-13-05')).toBe('2026-13-05');
    expect(plainDate('')).toBe('');
  });
});
