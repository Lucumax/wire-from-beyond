// U23: no field names or jargon in the plain zone, in any state.
import { describe, expect, it } from 'vitest';
import { jargonIn, plainZoneText, renderApp } from './helpers';
import { STATE_NAMES, reach } from './states';

describe('plain language', () => {
  it('F04 first view has no field names or jargon', () => {
    const { container } = renderApp();
    const text = plainZoneText(container);
    expect(text).toContain('Review address');
    expect(text).toContain('Town');
    expect(text).toContain('Country');
    expect(jargonIn(text)).toEqual([]);
  });

  it.each(STATE_NAMES)('no jargon in any state: %s', async (name) => {
    const { container } = await reach(name);
    expect(container.querySelectorAll('[data-zone="plain"]').length).toBeGreaterThan(0);
    expect(jargonIn(plainZoneText(container))).toEqual([]);
  });

  it('the jargon check catches a planted path', () => {
    expect(jargonIn('CdtTrfTxInf/Cdtr/PstlAdr/TwnNm')).not.toEqual([]);
    expect(jargonIn('the allowlist')).toEqual(['allowlist']);
    expect(jargonIn(':71A: is on line 16')).not.toEqual([]);
    expect(jargonIn('outside the core subset')).not.toEqual([]);
  });
});
