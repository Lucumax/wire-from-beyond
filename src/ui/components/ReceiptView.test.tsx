import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { INSTANT } from '../../../tests/ui/helpers';
import { deskReducer, initialState, type DeskAction, type DeskState } from '../state/desk';
import { PrintReceipt, ReceiptView } from './ReceiptView';

function run(actions: DeskAction[], start: DeskState = initialState(INSTANT, 'dark')): DeskState {
  return actions.reduce(deskReducer, start);
}
const REPAIR_F04: DeskAction[] = [
  { type: 'review' },
  { type: 'chooseCountry', country: 'PT' },
  { type: 'chooseTown', placeEntryId: 'pt-porto' },
  { type: 'confirm' },
];
const EDIT: DeskAction[] = [{ type: 'startEdit' }, { type: 'setDraft', value: '3100.00' }, { type: 'applyEdit' }];

describe('ReceiptView', () => {
  it('F04 receipt after a pass', () => {
    render(<ReceiptView state={run(REPAIR_F04)} />);
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Repair receipt: WFB-RETURN-01');
    const text = document.body.textContent ?? '';
    expect(text).toContain('Compared: 29, changed: 2, unchanged: 27');
    expect(text).toContain('Nothing-else-changed: pass');
    expect(text).toContain('Simulated receiver: passes this simulated check. Nothing is sent.');
    expect(text).toContain('line 13: 4000-001 PORTO');
  });

  it('edited output shows Not checked', () => {
    render(<ReceiptView state={run([...REPAIR_F04, ...EDIT])} />);
    const text = document.body.textContent ?? '';
    expect(text).toContain('Nothing-else-changed: Not checked');
    expect(text).toContain('Simulated receiver: Not checked');
    expect(text.toLowerCase()).not.toContain('pass');
  });

  it('failed check shows FAILED with values, counts and the receiver skipped', () => {
    render(<ReceiptView state={run([...REPAIR_F04, ...EDIT, { type: 'check' }])} />);
    const text = document.body.textContent ?? '';
    expect(text).toContain('Nothing-else-changed: FAILED at CdtTrfTxInf/IntrBkSttlmAmt, before 310.00, after 3100.00; compared 29, changed 3, unchanged 26');
    expect(text).toContain('Simulated receiver: Skipped');
  });

  it('F08 first line says the town is left unresolved', () => {
    const f08 = initialState(INSTANT, 'dark', 'F08');
    const s = run([{ type: 'review' }, { type: 'chooseCountry', country: 'PT' }, { type: 'confirm' }], f08);
    render(<ReceiptView state={s} />);
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Town left unresolved: the simulated instruction is still returned.');
  });

  it('the print control opens the print dialog and mounts the receipt only then', async () => {
    const print = vi.spyOn(window, 'print').mockImplementation(() => {});
    render(<PrintReceipt state={run(REPAIR_F04)} dispatch={vi.fn()} />);
    expect(screen.queryByRole('heading', { level: 1 })).toBeNull();
    await userEvent.click(screen.getByRole('button', { name: 'Print repair receipt' }));
    expect(print).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument();
    print.mockRestore();
  });
});
