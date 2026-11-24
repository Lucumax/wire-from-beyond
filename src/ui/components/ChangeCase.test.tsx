import { describe, expect, it } from 'vitest';
import { within } from '@testing-library/react';
import { renderApp } from '../../../tests/ui/helpers';

async function openList() {
  const r = renderApp();
  await r.user.click(r.screen.getByRole('button', { name: 'Change case' }));
  return r;
}

describe('ChangeCase', () => {
  it('three cases named by outcome, no IDs', async () => {
    const { container } = await openList();
    const dialog = container.querySelector('dialog.case-dialog') as HTMLDialogElement;
    expect(dialog.open).toBe(true);
    const names = within(dialog).getAllByRole('button').map((b) => b.textContent ?? '');
    expect(names.some((n) => n.startsWith('Returned: no town or country'))).toBe(true);
    expect(names.some((n) => n.startsWith('Returned: the town was never supplied'))).toBe(true);
    expect(names.some((n) => n.startsWith('Refused: a charges line the app does not read'))).toBe(true);
    expect(dialog.textContent).not.toMatch(/WFB-|F0[0-9]/);
    expect(within(dialog).getByTestId('case-option-F04')).toHaveAttribute('aria-current', 'true');
  });

  it('choosing F08 shows its returned screen', async () => {
    const { user, screen, container } = await openList();
    await user.click(screen.getByTestId('case-option-F08'));
    expect((container.querySelector('dialog.case-dialog') as HTMLDialogElement).open).toBe(false);
    expect(screen.getByTestId('card-amount')).toHaveTextContent('USD 275.00');
    expect(screen.getByTestId('stamp')).toBeInTheDocument();
    expect(container.querySelector('[data-highlighted="true"]')).toBeNull();
  });

  it('choosing F07 shows the refused screen', async () => {
    const { user, screen } = await openList();
    await user.click(screen.getByTestId('case-option-F07'));
    expect(screen.getByTestId('refused')).toBeInTheDocument();
    expect(screen.queryByTestId('card-amount')).toBeNull();
  });
});
