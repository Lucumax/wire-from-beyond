// U23: no field names or jargon in the plain zone, in any state.
import { describe, expect, it } from 'vitest';
import { firstViewJargonIn, firstViewText, jargonIn, plainZoneText, renderApp } from './helpers';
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

  it.each(STATE_NAMES)('every element of the first view is plain, not only the plain zones: %s', async (name) => {
    const { container } = await reach(name);
    const text = firstViewText(container);
    expect(text.length).toBeGreaterThan(80);
    expect(firstViewJargonIn(text)).toEqual([]);
  });

  it('the evidence strip comes after the task area, and the footer after the strip', async () => {
    const { container } = await reach('f04-returned');
    const main = container.querySelector('main') as HTMLElement;
    const strip = container.querySelector('.evidence-strip') as HTMLElement;
    const footer = container.querySelector('.site-footer') as HTMLElement;
    expect(main.compareDocumentPosition(strip) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(strip.compareDocumentPosition(footer) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    // and the strip is where the technical words are, so the first-view scan above is a real test
    expect(firstViewJargonIn(strip.textContent ?? '')).not.toEqual([]);
  });

  it('the strip says what HK1 is meant to do and points to KIRO_USAGE.md, with no wording that implies a working guard', async () => {
    const { container } = await reach('f04-returned');
    const card = [...container.querySelectorAll('.evidence-card')].find((li) => li.textContent?.includes('HK1')) as HTMLElement;
    const sentence = card.querySelector('p')?.textContent ?? '';
    expect(sentence).toContain('Meant to stop the agent writing');
    expect(card.textContent).toContain('docs/KIRO_USAGE.md');
    expect(sentence).not.toMatch(/\bguards?\b|\bprotects?\b|\bblocks?\b|\benforces?\b|\bkeeps?\b/i);
  });

  it('the jargon check catches a planted path', () => {

    expect(jargonIn('CdtTrfTxInf/Cdtr/PstlAdr/TwnNm')).not.toEqual([]);
    expect(jargonIn('the allowlist')).toEqual(['allowlist']);
    expect(jargonIn(':71A: is on line 16')).not.toEqual([]);
    expect(jargonIn('outside the core subset')).not.toEqual([]);
  });
});
