import { describe, expect, it } from 'vitest';
import { jargonIn, plainZoneText, renderApp } from '../../../tests/ui/helpers';

async function toF07() {
  const r = renderApp();
  await r.user.click(r.screen.getByRole('button', { name: 'Change case' }));
  await r.user.click(r.screen.getByTestId('case-option-F07'));
  return r;
}

describe('RefusedScreen', () => {
  it('F07 refused in plain words, Choose another case opens the list, no card, repair or check', async () => {
    const { user, screen, container } = await toF07();
    expect(screen.getByRole('heading', { level: 2, name: 'Refused: this payment uses a charges option the app does not read' })).toBeInTheDocument();
    expect(screen.getByTestId('refused-sentence')).toHaveTextContent('This payment uses a charges option the app does not read, so the translation stopped. Nothing was changed.');
    for (const id of ['card-amount', 'stamp', 'review', 'select-country', 'counts-line']) expect(screen.queryByTestId(id)).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Choose another case' }));
    expect((container.querySelector('dialog.case-dialog') as HTMLDialogElement).open).toBe(true);
  });

  it('technical detail behind a keyboard toggle: tag :71A: on line 16 and the core text', async () => {
    const { user, screen } = await toF07();
    const details = screen.getByTestId('technical-detail') as HTMLDetailsElement;
    expect(details.open).toBe(false);
    const summary = screen.getByText('Technical detail');
    for (let i = 0; i < 40 && document.activeElement !== summary; i++) await user.tab();
    expect(summary).toHaveFocus();
    await user.click(summary);
    expect(details.open).toBe(true);
    expect(screen.getByTestId('limitation-where')).toHaveTextContent(':71A: on line 16');
    expect(screen.getByTestId('limitation')).toHaveTextContent('BEN needs :71F:, outside the core subset');
  });

  it('no empty leather strip under the refused screen', async () => {
    const { screen, container } = await toF07();
    expect(screen.queryByTestId('rail')).toBeNull();
    expect(container.querySelector('.rail')).toBeNull();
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
