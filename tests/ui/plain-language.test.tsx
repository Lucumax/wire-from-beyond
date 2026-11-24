// U23: no field names or jargon in the plain zone.
import { describe, expect, it } from 'vitest';
import { jargonIn, plainZoneText, renderApp } from './helpers';

describe('plain language', () => {
  it('F04 first view has no field names or jargon', () => {
    const { container } = renderApp();
    const text = plainZoneText(container);
    expect(text).toContain('Review address');
    expect(text).toContain('Town');
    expect(text).toContain('Country');
    expect(jargonIn(text)).toEqual([]);
  });

  it('the jargon check catches a planted path', () => {
    expect(jargonIn('CdtTrfTxInf/Cdtr/PstlAdr/TwnNm')).not.toEqual([]);
    expect(jargonIn('the allowlist')).toEqual(['allowlist']);
  });
});
