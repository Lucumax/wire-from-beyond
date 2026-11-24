import { describe, expect, it } from 'vitest';
import { RULES } from './rules';

describe('rules', () => {
  it('bic12-to-bic11 drops only the 9th character', () => {
    expect(RULES['bic12-to-bic11']('GRVYUS30AXXX')).toBe('GRVYUS30XXX');
    expect(RULES['bic12-to-bic11']('CRPTPTP0XXXX')).toBe('CRPTPTP0XXX');
    expect(RULES['bic12-to-bic11']('CRPTPTP0')).toBe('CRPTPTP0');
    expect(RULES['bic12-to-bic11']('CRPTPTP0XXX')).toBe('CRPTPTP0XXX');
    expect(RULES['bic12-to-bic11']('CRPT')).toBeNull();
    expect(RULES['bic12-to-bic11']('crptptp0xxx')).toBeNull();
  });

  it('sha-to-shar', () => {
    expect(RULES['sha-to-shar']('SHA')).toBe('SHAR');
    expect(RULES['sha-to-shar']('BEN')).toBeNull();
  });

  it('our-to-debt', () => {
    expect(RULES['our-to-debt']('OUR')).toBe('DEBT');
    expect(RULES['our-to-debt']('SHA')).toBeNull();
  });

  it('msgid-from-20', () => {
    expect(RULES['msgid-from-20']('WFB-RETURN-01')).toBe('WFB-RETURN-01');
    expect(RULES['msgid-from-20']('  ')).toBeNull();
  });

  it('last-line-town-country', () => {
    expect(RULES['last-line-town-country']('NEW YORK US')).toEqual({ town: 'NEW YORK', country: 'US' });
    expect(RULES['last-line-town-country']('PORTO PT')).toEqual({ town: 'PORTO', country: 'PT' });
    expect(RULES['last-line-town-country']('4000-001 PORTO')).toBeNull();
    expect(RULES['last-line-town-country']('RUA DAS FLORES 12')).toBeNull();
    expect(RULES['last-line-town-country']('PORTO XX')).toBeNull();
    expect(RULES['last-line-town-country']('1 CRYPT LANE')).toBeNull();
  });

  it('account-iban-or-other', () => {
    expect(RULES['account-iban-or-other']('PT21999999990001234567890')).toEqual({
      kind: 'IBAN',
      id: 'PT21999999990001234567890',
    });
    expect(RULES['account-iban-or-other']('987654321')).toEqual({ kind: 'Othr', id: '987654321' });
    expect(RULES['account-iban-or-other']('')).toBeNull();
  });
});
