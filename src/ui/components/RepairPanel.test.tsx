import { render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { INSTANT, jargonIn, plainZoneText, renderApp } from '../../../tests/ui/helpers';
import { deskReducer, initialState } from '../state/desk';
import { RepairPanel } from './RepairPanel';

async function open(utils: ReturnType<typeof renderApp>) {
  await utils.user.click(utils.screen.getByRole('button', { name: /review address/i }));
}

describe('RepairPanel', () => {
  it('nothing preselected and the PT hint shown', async () => {
    const u = renderApp();
    await open(u);
    expect(u.screen.getByTestId('select-country')).toHaveValue('');
    expect(u.screen.getByTestId('select-town')).toBeDisabled();
    expect(u.screen.getByTestId('confirm')).toBeDisabled();
    expect(within(u.screen.getByRole('region', { name: /choose the town and country/i })).getByText(/starts with PT/)).toBeInTheDocument();
  });

  it('PT offers Porto only', async () => {
    const u = renderApp();
    await open(u);
    await u.user.selectOptions(u.screen.getByTestId('select-country'), 'PT');
    const opts = within(u.screen.getByTestId('select-town')).getAllByRole('option').map((o) => o.textContent);
    expect(opts).toEqual(['Choose a town', 'Porto']);
  });

  it('BR offers no town and says so', async () => {
    const u = renderApp();
    await open(u);
    await u.user.selectOptions(u.screen.getByTestId('select-country'), 'BR');
    expect(within(u.screen.getByTestId('select-town')).getAllByRole('option')).toHaveLength(1);
    expect(u.screen.getByTestId('no-candidate')).toHaveTextContent('No town in the list matches the text in the message for this country.');
    expect(u.screen.getByTestId('confirm')).toHaveTextContent('Confirm country BR only; the town stays unresolved');
  });

  it('Confirm reads Confirm Porto and PT', async () => {
    const u = renderApp();
    await open(u);
    await u.user.selectOptions(u.screen.getByTestId('select-country'), 'PT');
    await u.user.selectOptions(u.screen.getByTestId('select-town'), 'Porto');
    expect(u.screen.getByTestId('confirm')).toHaveTextContent('Confirm Porto and PT');
    expect(u.screen.getByTestId('confirm')).toBeEnabled();
  });

  it('Cancel leaves the output unchanged', async () => {
    const u = renderApp();
    const before = u.screen.getByTestId('card-amount').textContent;
    await open(u);
    await u.user.selectOptions(u.screen.getByTestId('select-country'), 'PT');
    await u.user.click(u.screen.getByTestId('cancel'));
    expect(u.screen.queryByTestId('select-country')).toBeNull();
    expect(u.screen.getByTestId('card-amount').textContent).toBe(before);
    expect(u.screen.getByTestId('box-town')).toHaveTextContent('Empty');
    expect(u.screen.getByTestId('box-country')).toHaveTextContent('Empty');
    expect(u.screen.getByRole('button', { name: /review address/i })).toBeInTheDocument();
  });

  it("F08 offers country only with the core's label", () => {
    let state = deskReducer(initialState(INSTANT, 'dark', 'F08'), { type: 'review' });
    state = deskReducer(state, { type: 'chooseCountry', country: 'PT' });
    render(<RepairPanel state={state} dispatch={vi.fn()} />);
    expect(screen.getByRole('heading', { name: 'Choose the country' })).toBeInTheDocument();
    expect(screen.queryByTestId('select-town')).toBeNull();
    expect(screen.getByTestId('confirm')).toHaveTextContent('Confirm country PT only; the town stays unresolved');
    expect(screen.getByTestId('confirm')).toBeEnabled();
    const lines = document.querySelectorAll('.repair-field p');
    expect(lines.length).toBeGreaterThanOrEqual(2);
  });

  it('focus moves to the repair heading', async () => {
    const u = renderApp();
    await open(u);
    expect(u.screen.getByRole('heading', { name: 'Choose the town and country' })).toHaveFocus();
  });

  it('no jargon in the repair panel', async () => {
    const u = renderApp();
    await open(u);
    await u.user.selectOptions(u.screen.getByTestId('select-country'), 'PT');
    expect(jargonIn(plainZoneText(u.container))).toEqual([]);
  });
});


