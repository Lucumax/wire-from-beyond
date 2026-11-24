import { describe, expect, it } from 'vitest';
import { renderApp } from './helpers';

describe('ui setup', () => {
  it('renders in jsdom', () => {
    const { screen } = renderApp();
    expect(screen.getByRole('heading', { level: 1, name: 'Wire from Beyond' })).toBeInTheDocument();
  });
});
