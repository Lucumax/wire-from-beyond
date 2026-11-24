import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { vi } from 'vitest';
import { INSTANT, renderApp } from '../../../tests/ui/helpers';
import { deskReducer, initialState } from '../state/desk';
import { AddressBoxes } from './AddressBoxes';

describe('AddressBoxes', () => {
  it('both boxes empty and glowing', () => {
    const { screen } = renderApp();
    for (const id of ['box-town', 'box-country']) {
      const box = screen.getByTestId(id);
      expect(box).toHaveClass('is-empty');
      expect(box).toHaveAttribute('data-state', 'empty');
      expect(box).toHaveTextContent('Empty');
    }
  });

  it('findings come from the core', () => {
    const { screen } = renderApp();
    expect(screen.getByTestId('finding-town')).toHaveTextContent(
      'The translation kept this text in an address line and could not find the town to put in its own field.',
    );
    expect(screen.getByTestId('finding-country')).toHaveTextContent('The message never supplied this.');
    expect(screen.getByTestId('finding-country')).toHaveTextContent('The account number starts with PT: a hint, not a fact.');
  });

  it('Review address is the one primary control', () => {
    const { screen } = renderApp();
    expect(screen.getByRole('button', { name: /review address/i })).toBeInTheDocument();
  });

  async function repairF04(u: ReturnType<typeof renderApp>) {
    await u.user.click(u.screen.getByRole('button', { name: /review address/i }));
    await u.user.selectOptions(u.screen.getByTestId('select-country'), 'PT');
  }

  it('Town Porto and Country PT set by a person after Confirm', async () => {
    const u = renderApp();
    await repairF04(u);
    await u.user.selectOptions(u.screen.getByTestId('select-town'), 'Porto');
    await u.user.click(u.screen.getByTestId('confirm'));
    for (const [id, v] of [['box-town', 'Porto'], ['box-country', 'PT']] as const) {
      expect(u.screen.getByTestId(id)).toHaveTextContent(v);
      expect(u.screen.getByTestId(id)).toHaveTextContent('SET BY A PERSON');
    }
  });

  it('glow fades as each box is set', async () => {
    const u = renderApp();
    await repairF04(u);
    await u.user.selectOptions(u.screen.getByTestId('select-town'), 'Porto');
    expect(u.screen.getByTestId('box-town')).toHaveAttribute('data-state', 'empty');
    await u.user.click(u.screen.getByTestId('confirm'));
    for (const id of ['box-town', 'box-country']) {
      expect(u.screen.getByTestId(id)).toHaveAttribute('data-state', 'filled');
      expect(u.screen.getByTestId(id)).not.toHaveClass('is-empty');
    }
  });

  it('F08 town left unresolved', () => {
    let state = deskReducer(initialState(INSTANT, 'dark', 'F08'), { type: 'review' });
    state = deskReducer(state, { type: 'chooseCountry', country: 'PT' });
    state = deskReducer(state, { type: 'confirm' });
    render(<AddressBoxes state={state} dispatch={vi.fn()} />);
    expect(screen.getByTestId('box-town')).toHaveAttribute('data-state', 'unresolved');
    expect(screen.getByTestId('box-town')).toHaveTextContent('left unresolved');
    expect(screen.getByTestId('box-country')).toHaveAttribute('data-state', 'filled');
    expect(screen.getByTestId('box-country')).toHaveTextContent('PT');
  });
});


