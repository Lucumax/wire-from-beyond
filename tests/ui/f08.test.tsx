// F08: the town was never supplied (U19.2, U22).
import { describe, expect, it } from 'vitest';
import { deskReducer, initialState } from '../../src/ui/state/desk';
import { boxesView, checkView } from '../../src/ui/state/selectors';
import { INSTANT, jargonIn, plainZoneText, renderApp } from './helpers';

async function toF08() {
  const r = renderApp();
  await r.user.click(r.screen.getByRole('button', { name: 'Change case' }));
  await r.user.click(r.screen.getByTestId('case-option-F08'));
  return r;
}

function confirmedF08() {
  let s = initialState(INSTANT, 'dark', 'F08');
  s = deskReducer(s, { type: 'review' });
  s = deskReducer(s, { type: 'chooseCountry', country: 'PT' });
  return deskReducer(s, { type: 'confirm' });
}

describe('F08', () => {
  it('no highlight on the slip', async () => {
    const { container, screen } = await toF08();
    expect(container.querySelector('[data-highlighted="true"]')).toBeNull();
    expect(screen.getByTestId('slip-line-12')).toHaveTextContent('RUA DAS FLORES 12');
  });

  it('no-town lines and no town choice', async () => {
    const { user, screen, container } = await toF08();
    await user.click(screen.getByTestId('review'));
    expect(screen.getByText('The message never supplied a town. There is nothing to restore.')).toBeInTheDocument();
    expect(screen.getByText('The app reads a town only from a line like 4000-001 PORTO. No line here has one.')).toBeInTheDocument();
    expect(screen.queryByTestId('select-town')).toBeNull();
    await user.selectOptions(screen.getByTestId('select-country'), 'PT');
    expect(screen.getByTestId('confirm')).toHaveTextContent('Confirm country PT only; the town stays unresolved');
    expect(jargonIn(plainZoneText(container))).toEqual([]);
  });

  it('country-only Confirm, 26 unchanged. 1 changed, by you.', () => {
    const v = checkView(confirmedF08())!;
    expect(v.countsLine).toBe('26 unchanged. 1 changed, by you.');
    expect(v.compared).toBe(27);
    expect(v.ticks.filter((t) => t.kind === 'byYou')).toHaveLength(1);
  });

  it('still returned with the next action', () => {
    const s = confirmedF08();
    const v = checkView(s)!;
    expect(v.receiverLine).toBe('Still returned: the town is missing.');
    expect(v.nextAction).toBe('Next: ask the sender for the town.');
    expect(boxesView(s)![0].leftUnresolved).toBe(true);
  });

  it('after Confirm the town is left unresolved and the country set by a person on screen', async () => {
    const { user, screen } = await toF08();
    await user.click(screen.getByTestId('review'));
    await user.selectOptions(screen.getByTestId('select-country'), 'PT');
    await user.click(screen.getByTestId('confirm'));
    expect(screen.getByTestId('box-town')).toHaveTextContent('left unresolved');
    expect(screen.getByTestId('box-country')).toHaveTextContent('PT');
    expect(screen.getByTestId('box-country')).toHaveTextContent('SET BY A PERSON');
    expect(screen.getByTestId('counts-line')).toHaveTextContent('26 unchanged. 1 changed, by you.');
    expect(screen.getByTestId('receiver-line')).toHaveTextContent('Still returned: the town is missing.');
    expect(screen.getByTestId('next-action')).toHaveTextContent('Next: ask the sender for the town.');
  });
});
