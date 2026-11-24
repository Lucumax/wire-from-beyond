import { describe, expect, it } from 'vitest';
import { renderApp } from '../../../tests/ui/helpers';

describe('QuietLine', () => {
  it('LS-21 exact text', () => {
    const { screen } = renderApp();
    expect(screen.getByTestId('quiet-line').textContent).toBe('Made-up example \u00b7 Simulated receiver \u00b7 Nothing is sent.');
  });

  it('no row of chips on the first view', () => {
    const { container } = renderApp();
    const plain = [...container.querySelectorAll('[data-zone="plain"]')].map((e) => e.textContent).join(' ');
    expect(plain).not.toContain('WORLD: SYNTHETIC');
    expect(plain).not.toContain('RUN: LIVE');
  });
});
