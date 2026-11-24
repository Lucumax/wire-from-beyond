import { describe, expect, it } from 'vitest';
import { renderApp } from '../../../tests/ui/helpers';

describe('SourceSlip', () => {
  it('line 13 4000-001 PORTO highlighted for F04', () => {
    const { screen } = renderApp();
    const l13 = screen.getByTestId('slip-line-13');
    expect(l13).toHaveTextContent('4000-001 PORTO');
    expect(l13).toHaveAttribute('data-highlighted', 'true');
    expect(screen.getByTestId('slip-line-12')).toHaveAttribute('data-highlighted', 'false');
    expect(screen.getByTestId('slip-line-11')).toHaveTextContent('ALBERTO DAS ALMAS');
  });
});
