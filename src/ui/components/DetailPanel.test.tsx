import { describe, expect, it } from 'vitest';
import { renderApp } from '../../../tests/ui/helpers';

describe('DetailPanel', () => {
  it("opens from a row by keyboard and shows the creditor agent's absent-default note", async () => {
    const { user, screen } = renderApp();
    await user.click(screen.getByRole('button', { name: 'Table view' }));
    const details = screen.getByRole('button', { name: 'Details for CdtTrfTxInf/CdtrAgt/FinInstnId/BICFI' });
    details.focus();
    await user.keyboard('{Enter}');
    const dialog = screen.getByRole('dialog', { name: 'Field details' });
    expect(dialog).toHaveAttribute('open');
    expect(dialog).toHaveTextContent('absent-default');
    expect(dialog).toHaveTextContent('CRPTPTP0XXX');
    expect(dialog).toHaveTextContent('defaulted to the receiving bank (assumption)');
  });

  it('Close returns to the table', async () => {
    const { user, screen } = renderApp();
    await user.click(screen.getByRole('button', { name: 'Table view' }));
    await user.click(screen.getByRole('button', { name: 'Details for CdtTrfTxInf/CdtrAgt/FinInstnId/BICFI' }));
    await user.click(screen.getByRole('button', { name: 'Close' }));
    expect(screen.queryByRole('dialog', { name: 'Field details' })).toBeNull();
    expect(screen.getByRole('heading', { name: 'Table view' })).toBeInTheDocument();
  });
});
