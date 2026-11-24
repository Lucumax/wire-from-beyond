// U24: no banned phrase in any UI state (wire-core R42 list, with its two exact exceptions).
import { describe, expect, it } from 'vitest';
import { bannedIn } from '../banned';
import { STATE_NAMES, allUiText, reach } from './states';

describe('banned phrases in the UI', () => {
  it.each(STATE_NAMES)('no banned phrase in any UI state: %s', async (name) => {
    const { container } = await reach(name);
    const text = allUiText(container);
    expect(text.length).toBeGreaterThan(100);
    expect(bannedIn(text)).toEqual([]);
  });

  it('Nothing is sent. next to every pass', async () => {
    const { screen } = await reach('f04-repaired');
    expect(screen.getByTestId('receiver-line')).toHaveTextContent('Passes this simulated check. Nothing is sent.');
  });
});
