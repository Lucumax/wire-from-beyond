import { describe, expect, it } from 'vitest';
import { jargonIn, plainZoneText, renderApp } from '../../../tests/ui/helpers';

async function toF07() {
  const r = renderApp();
  await r.user.click(r.screen.getByRole('button', { name: 'Change case' }));
  await r.user.click(r.screen.getByTestId('case-option-F07'));
  return r;
}

describe('RefusedScreen', () => {
  it('F07 refused heading, limitation with tag :71A: and line 16, Choose another case opens the list, no card, repair or check', async () => {
    const { user, screen, container } = await toF07();
    expect(screen.getByRole('heading', { level: 2, name: 'Refused: this message has a charges line the app does not read (BEN needs :71F:)' })).toBeInTheDocument();
    expect(screen.getByTestId('refused')).toHaveTextContent(':71A: is on line 16. The translation stopped at that line.');
    expect(screen.getByTestId('limitation')).toHaveTextContent('BEN needs :71F:, outside the core subset');
    for (const id of ['card-amount', 'stamp', 'review', 'select-country', 'counts-line']) expect(screen.queryByTestId(id)).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Choose another case' }));
    expect((container.querySelector('dialog.case-dialog') as HTMLDialogElement).open).toBe(true);
  });

  it('focus moves to the refused heading', async () => {
    const { screen } = await toF07();
    expect(screen.getByRole('heading', { level: 2, name: /Refused:/ })).toHaveFocus();
  });

  it('no jargon in the refused screen', async () => {
    const { container } = await toF07();
    expect(jargonIn(plainZoneText(container))).toEqual([]);
  });
});
