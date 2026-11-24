import { describe, expect, it } from 'vitest';
import { LS } from '../../core/strings';
import { bannedIn } from '../../../tests/banned';
import { renderApp } from '../../../tests/ui/helpers';
import { NOT_AFFILIATED } from './Footer';

describe('Footer', () => {
  it('LS-20 exact text', () => {
    const { container } = renderApp();
    const paras = [...container.querySelectorAll('footer.site-footer p')].map((p) => p.textContent);
    expect(paras).toContain(LS.returnedGlossary);
  });

  it('LS-03 and LS-10 shown', () => {
    const { container } = renderApp();
    const text = container.querySelector('footer.site-footer')?.textContent ?? '';
    expect(text).toContain(LS.notSchemaValidated);
    expect(text).toContain(LS.instructionNotOutcome);
    expect(text).toContain(NOT_AFFILIATED);
  });

  it('footer strings pass the banned-phrase check', () => {
    for (const s of [LS.returnedGlossary, LS.notSchemaValidated, LS.instructionNotOutcome, NOT_AFFILIATED]) expect(bannedIn(s), s).toEqual([]);
  });
});