import { describe, expect, it } from 'vitest';
import { readAmount, readCcyAmount, readDate } from './money';

describe('money', () => {
  it('310,00 becomes 310.00', () => {
    expect(readAmount('310,00')).toBe('310.00');
    expect(readAmount('1250,00')).toBe('1250.00');
    expect(typeof readAmount('310,00')).toBe('string');
  });

  it('keeps digits as given, no rounding', () => {
    expect(readAmount('1250,')).toBe('1250');
    expect(readAmount('0,5')).toBe('0.5');
    expect(readAmount('99999999999,99')).toBe('99999999999.99');
  });

  it('rejects invalid amounts', () => {
    for (const bad of ['310.00', '310', ',00', '31,0,0', '', '1234567890123,45', '-1,00', '1 0,00']) {
      expect(readAmount(bad), bad).toBeNull();
    }
  });

  it('reads currency and amount', () => {
    expect(readCcyAmount('USD310,00')).toEqual({ ccy: 'USD', amount: '310.00' });
    expect(readCcyAmount('usd310,00')).toBeNull();
    expect(readCcyAmount('USD')).toBeNull();
  });

  it('261105 becomes 2026-11-05', () => {
    expect(readDate('261105')).toBe('2026-11-05');
  });

  it('century rule 79 and 80', () => {
    expect(readDate('790101')).toBe('2079-01-01');
    expect(readDate('800101')).toBe('1980-01-01');
    expect(readDate('000101')).toBe('2000-01-01');
    expect(readDate('991231')).toBe('1999-12-31');
  });

  it('rejects 261332 and other impossible dates', () => {
    expect(readDate('261332')).toBeNull();
    expect(readDate('261301')).toBeNull();
    expect(readDate('260000')).toBeNull();
    expect(readDate('260230')).toBeNull();
    expect(readDate('250229')).toBeNull();
    expect(readDate('240229')).toBe('2024-02-29');
    expect(readDate('26110')).toBeNull();
  });
});
