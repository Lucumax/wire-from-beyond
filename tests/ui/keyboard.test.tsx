// U34.1: the whole F04 flow by keyboard (Tab to reach, Enter or Space to act).
// jsdom cannot open a native <select> list, so a select is reached by Tab and changed with
// selectOptions; scripts/fit-check.mjs covers the real browser.
import { describe, expect, it } from 'vitest';
import type { UserEvent } from '@testing-library/user-event';
import { renderApp } from './helpers';

async function tabTo(user: UserEvent, el: HTMLElement, max = 80) {
  for (let i = 0; i < max && document.activeElement !== el; i++) await user.tab();
  expect(document.activeElement, `reach ${el.getAttribute('data-testid') ?? el.textContent}`).toBe(el);
}

describe('keyboard', () => {
  it('whole F04 flow by keyboard', async () => {
    const { user, screen } = renderApp();
    await tabTo(user, screen.getByTestId('review'));
    await user.keyboard('{Enter}');
    expect(screen.getByRole('heading', { name: 'Choose the town and country' })).toHaveFocus();

    await tabTo(user, screen.getByTestId('select-country'));
    await user.selectOptions(screen.getByTestId('select-country'), 'PT');
    await tabTo(user, screen.getByTestId('select-town'));
    await user.selectOptions(screen.getByTestId('select-town'), 'pt-porto');
    await tabTo(user, screen.getByTestId('confirm'));
    await user.keyboard('{Enter}');
    expect(screen.getByRole('heading', { name: 'Compared with the original translation' })).toHaveFocus();
    expect(screen.getByTestId('counts-line')).toHaveTextContent('27 unchanged. 2 changed, both by you.');

    await tabTo(user, screen.getByTestId('edit-amount'));
    await user.keyboard('{Enter}');
    await tabTo(user, screen.getByTestId('amount-input'));
    await user.keyboard('{Control>}a{/Control}3100.00');
    await tabTo(user, screen.getByTestId('apply-amount'));
    await user.keyboard('{Enter}');
    expect(screen.getByTestId('counts-line')).toHaveTextContent('Not checked');

    await tabTo(user, screen.getByTestId('run-check'));
    await user.keyboard('{Enter}');
    expect(screen.getByTestId('fail-row')).toHaveTextContent('FAILED. Amount: USD 310.00 to USD 3100.00');

    await tabTo(user, screen.getByTestId('revert'));
    await user.keyboard(' ');
    expect(screen.getByTestId('counts-line')).toHaveTextContent('Not checked');
    await tabTo(user, screen.getByTestId('run-check'));
    await user.keyboard('{Enter}');
    expect(screen.getByTestId('counts-line')).toHaveTextContent('27 unchanged. 2 changed, both by you.');

    await tabTo(user, screen.getByRole('button', { name: 'Table view' }));
    await user.keyboard('{Enter}');
    expect(screen.getByRole('heading', { name: 'Table view' })).toBeInTheDocument();
  });

  it('every control on the first view is reachable by Tab', async () => {
    const { user, screen } = renderApp();
    for (const name of [/theme/i, /table view/i, /change case/i]) {
      await tabTo(user, screen.getByRole('button', { name }));
    }
  });
});
