import { describe, expect, it } from 'vitest';
import { INSTANT, jargonIn, plainZoneText, renderApp } from '../../../tests/ui/helpers';
import { deskReducer, initialState } from '../state/desk';
import { checkView } from '../state/selectors';

async function toRepaired(u: ReturnType<typeof renderApp>) {
  await u.user.click(u.screen.getByRole('button', { name: /review address/i }));
  await u.user.selectOptions(u.screen.getByTestId('select-country'), 'PT');
  await u.user.selectOptions(u.screen.getByTestId('select-town'), 'pt-porto');
  await u.user.click(u.screen.getByTestId('confirm'));
}

describe('Revert button', () => {
  it('is a real secondary button inside the FAILED row, reachable by keyboard and not hidden', async () => {
    const { reach } = await import('../../../tests/ui/states');
    const { user, screen } = await reach('f04-failed');
    const revert = screen.getByTestId('revert');
    expect(revert.tagName).toBe('BUTTON');
    expect(revert).toHaveClass('secondary');
    expect(revert).not.toBeDisabled();
    expect(revert).toBeVisible();
    expect(screen.getByTestId('fail-row')).toContainElement(revert);
    revert.focus();
    expect(revert).toHaveFocus();
    await user.keyboard('{Enter}');
    expect(screen.queryByTestId('fail-row')).toBeNull();
    expect(screen.getByTestId('counts-line')).toHaveTextContent('Not checked');
  });

  it('the failed state keeps the amount row after the receiver line', async () => {
    const { reach } = await import('../../../tests/ui/states');
    const { screen } = await reach('f04-failed');
    const order = ['fail-row', 'counts-line', 'ticks', 'receiver-line', 'amount-row'].map((id) => screen.getByTestId(id));
    for (let i = 1; i < order.length; i++) {
      expect(order[i - 1]!.compareDocumentPosition(order[i]!) & Node.DOCUMENT_POSITION_FOLLOWING, `element ${i}`).toBeTruthy();
    }
  });
});

describe('CheckPanel', () => {
  it('27 unchanged. 2 changed, both by you. from the core', async () => {
    const u = renderApp();
    await toRepaired(u);
    let state = deskReducer(initialState(INSTANT, 'dark'), { type: 'review' });
    state = deskReducer(state, { type: 'chooseCountry', country: 'PT' });
    state = deskReducer(state, { type: 'chooseTown', placeEntryId: 'pt-porto' });
    state = deskReducer(state, { type: 'confirm' });
    const v = checkView(state)!;
    expect(v.countsLine).toBe('27 unchanged. 2 changed, both by you.');
    expect(u.screen.getByTestId('counts-line')).toHaveTextContent(v.countsLine);
  });

  it('29 ticks, 2 marked by you', async () => {
    const u = renderApp();
    await toRepaired(u);
    const ticks = u.screen.getByTestId('ticks');
    expect(ticks.querySelectorAll('li')).toHaveLength(29);
    expect(ticks.querySelectorAll('li.is-byYou')).toHaveLength(2);
    expect(ticks).toHaveAttribute('aria-label', '29 values compared');
  });

  it('passes this simulated check, Nothing is sent, seal shown', async () => {
    const u = renderApp();
    await toRepaired(u);
    expect(u.screen.getByTestId('receiver-line')).toHaveTextContent('Passes this simulated check. Nothing is sent.');
    expect(u.screen.getByTestId('seal')).toBeInTheDocument();
    expect(u.screen.queryByTestId('fail-row')).toBeNull();
    expect(u.screen.getByTestId('build-line')).toBeInTheDocument();
  });

  it('build line hidden for an edited output', async () => {
    const u = renderApp();
    await toRepaired(u);
    await u.user.click(u.screen.getByTestId('edit-amount'));
    await u.user.clear(u.screen.getByTestId('amount-input'));
    await u.user.type(u.screen.getByTestId('amount-input'), '3100.00');
    await u.user.click(u.screen.getByTestId('apply-amount'));
    expect(u.screen.queryByTestId('build-line')).toBeNull();
    expect(u.screen.queryByTestId('seal')).toBeNull();
  });

  it('ticks fill only without reduced motion', async () => {
    const a = renderApp();
    await toRepaired(a);
    expect(a.screen.getByTestId('ticks')).toHaveClass('is-filling');
    a.unmount();
    const b = renderApp({ reducedMotion: true });
    await toRepaired(b);
    expect(b.screen.getByTestId('ticks')).not.toHaveClass('is-filling');
    expect(b.screen.getByTestId('seal')).not.toHaveClass('is-pressing');
  });

  it('focus moves to the check heading', async () => {
    const u = renderApp();
    await toRepaired(u);
    expect(u.screen.getByRole('heading', { name: 'Compared with the original translation' })).toHaveFocus();
  });

  it('no jargon in the visible check', async () => {
    const u = renderApp();
    await toRepaired(u);
    expect(jargonIn(plainZoneText(u.container))).toEqual([]);
    await u.user.click(u.screen.getByTestId('edit-amount'));
    await u.user.clear(u.screen.getByTestId('amount-input'));
    await u.user.type(u.screen.getByTestId('amount-input'), '3100.00');
    await u.user.click(u.screen.getByTestId('apply-amount'));
    await u.user.click(u.screen.getByTestId('run-check'));
    expect(jargonIn(plainZoneText(u.container))).toEqual([]);
  });
});
