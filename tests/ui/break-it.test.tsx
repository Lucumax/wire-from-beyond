import { within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderApp } from './helpers';

describe('break it', () => {
  it('Edit, Not checked, Check FAILED 26/3 with both values and Revert beside it, Revert, Not checked, Check pass', async () => {
    const { user, screen } = renderApp();
    await user.click(screen.getByRole('button', { name: /review address/i }));
    await user.selectOptions(screen.getByTestId('select-country'), 'PT');
    await user.selectOptions(screen.getByTestId('select-town'), 'pt-porto');
    await user.click(screen.getByTestId('confirm'));

    await user.click(screen.getByTestId('edit-amount'));
    await user.clear(screen.getByTestId('amount-input'));
    await user.type(screen.getByTestId('amount-input'), '3100.00');
    await user.click(screen.getByTestId('apply-amount'));
    expect(screen.getByTestId('counts-line')).toHaveTextContent('Not checked');
    expect(screen.getByTestId('receiver-line')).toHaveTextContent('Not checked');

    await user.click(screen.getByTestId('run-check'));
    expect(screen.getByTestId('fail-row')).toHaveTextContent('FAILED. Amount: USD 310.00 to USD 3100.00, not on the repair list');
    expect(screen.getByTestId('counts-line')).toHaveTextContent('26 unchanged. 3 changed: 2 by you, 1 not on the repair list.');
    const ticks = screen.getByTestId('ticks');
    expect(ticks.querySelectorAll('li')).toHaveLength(29);
    expect(ticks.querySelectorAll('li.is-offending')).toHaveLength(1);
    expect(screen.getByTestId('receiver-line')).toHaveTextContent('Skipped (the nothing-else-changed check failed)');
    expect(within(screen.getByTestId('fail-row')).getByTestId('revert')).toBeInTheDocument();

    await user.click(screen.getByTestId('revert'));
    expect(screen.getByTestId('counts-line')).toHaveTextContent('Not checked');
    expect(screen.getByTestId('card-amount')).toHaveTextContent('USD 310.00');

    await user.click(screen.getByTestId('run-check'));
    expect(screen.getByTestId('counts-line')).toHaveTextContent('27 unchanged. 2 changed, both by you.');
    expect(screen.getByTestId('receiver-line')).toHaveTextContent('Passes this simulated check. Nothing is sent.');
  });
});
