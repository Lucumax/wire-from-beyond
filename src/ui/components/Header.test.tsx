import { describe, expect, it } from 'vitest';
import { renderApp } from '../../../tests/ui/helpers';

describe('ThemeToggle', () => {
  it('starts from prefers-color-scheme and toggles by keyboard', async () => {
    const { user, screen } = renderApp({ dark: false });
    expect(document.documentElement.dataset.theme).toBe('light');
    const toggle = screen.getByRole('button', { name: /dark theme/i });
    toggle.focus();
    await user.keyboard('{Enter}');
    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(screen.getByRole('button', { name: /light theme/i })).toHaveFocus();
  });

  it('starts dark when the system prefers dark', () => {
    renderApp({ dark: true });
    expect(document.documentElement.dataset.theme).toBe('dark');
  });
});

describe('AboutRun', () => {
  it('details holds the four labels and opens by keyboard', async () => {
    const { user, screen, container } = renderApp();
    const details = container.querySelector('details.about') as HTMLDetailsElement;
    expect(details.open).toBe(false);
    const summary = screen.getByText('About this run');
    // Reachable by Tab (native summary). jsdom does not map Enter on a summary to a toggle;
    // scripts/fit-check.mjs presses Enter on it in real Edge.
    await user.tab();
    await user.tab();
    expect(summary).toHaveFocus();
    await user.click(summary);
    expect(details.open).toBe(true);
    for (const label of ['WORLD: SYNTHETIC', 'RUN: LIVE', 'READER: RULE-BASED', 'RECEIVER: SIMULATED']) {
      expect(details).toHaveTextContent(label);
    }
    expect(details).toHaveTextContent('The receiving bank here is simulated. Nothing is sent.');
  });

  it('shows the subtitle, and Made-up example once (in the quiet line)', () => {
    const { screen, container } = renderApp();
    expect(screen.getByText('Repair a returned payment instruction, and check that nothing else changed.')).toBeInTheDocument();
    expect(container.querySelector('.subhead')?.textContent).not.toContain('Made-up example');
    const main = container.querySelector('main') as HTMLElement;
    expect(main.textContent?.match(/Made-up example/g)).toHaveLength(1); // the quiet line (the reason text says "made-up example" in lower case)
  });
});
