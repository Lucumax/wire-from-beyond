import { describe, expect, it } from 'vitest';
import { renderApp } from '../../../tests/ui/helpers';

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
});
