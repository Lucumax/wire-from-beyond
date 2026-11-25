// Self-review finding: Revert undoes the last edit only, so a second edit before Revert must not be possible
// (otherwise Revert would restore an edited value, and a later Revert would do nothing).
import { describe, expect, it } from 'vitest';
import { deskReducer, initialState } from '../../src/ui/state/desk';
import { INSTANT } from './helpers';
import { reach } from './states';

function edited() {
  let s = initialState(INSTANT, 'dark', 'F04');
  for (const a of [
    { type: 'review' as const },
    { type: 'chooseCountry' as const, country: 'PT' },
    { type: 'chooseTown' as const, placeEntryId: 'pt-porto' },
    { type: 'confirm' as const },
    { type: 'startEdit' as const },
    { type: 'setDraft' as const, value: '3100.00' },
    { type: 'applyEdit' as const },
  ]) s = deskReducer(s, a);
  return s;
}

describe('one edit at a time', () => {
  it('the reducer ignores a second startEdit while the output is edited', () => {
    const s = edited();
    expect(s.session?.current['CdtTrfTxInf/IntrBkSttlmAmt']).toBe('3100.00');
    const again = deskReducer(s, { type: 'startEdit' });
    expect(again).toBe(s);
    expect(again.draftAmount).toBeNull();
  });

  it('there is no Edit button while edited; Revert brings it back with the original amount', async () => {
    const { user, screen } = await reach('f04-failed');
    expect(screen.queryByTestId('edit-amount')).toBeNull();
    await user.click(screen.getByTestId('revert'));
    expect(screen.getByTestId('amount-readout')).toHaveTextContent('USD 310.00');
    expect(screen.getByTestId('edit-amount')).toBeInTheDocument();
    expect(screen.queryByTestId('revert')).toBeNull();
  });

  it('the edit button is also gone while edited and not yet checked', async () => {
    const { screen } = await reach('f04-edited');
    expect(screen.queryByTestId('edit-amount')).toBeNull();
    expect(screen.getByTestId('run-check')).toBeInTheDocument();
  });

  it('edit, check, revert, edit again, check, revert always returns to 310.00', async () => {
    const { user, screen } = await reach('f04-failed');
    await user.click(screen.getByTestId('revert'));
    await user.click(screen.getByTestId('edit-amount'));
    await user.clear(screen.getByTestId('amount-input'));
    await user.type(screen.getByTestId('amount-input'), '5000.00');
    await user.click(screen.getByTestId('apply-amount'));
    await user.click(screen.getByTestId('run-check'));
    expect(screen.getByTestId('fail-row')).toHaveTextContent('USD 310.00 to USD 5000.00');
    await user.click(screen.getByTestId('revert'));
    expect(screen.getByTestId('amount-readout')).toHaveTextContent('USD 310.00');
  });
});
