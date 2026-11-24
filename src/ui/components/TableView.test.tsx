import { render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { INSTANT } from '../../../tests/ui/helpers';
import { deskReducer, initialState, type DeskAction, type DeskState } from '../state/desk';
import { TableView } from './TableView';

const CLASSES = ['copied', 'derived', 'constant', 'clock', 'absent-default', 'set-by-person'];

function run(actions: DeskAction[]): DeskState {
  return actions.reduce(deskReducer, initialState(INSTANT, 'dark'));
}
const REPAIR: DeskAction[] = [
  { type: 'review' },
  { type: 'chooseCountry', country: 'PT' },
  { type: 'chooseTown', placeEntryId: 'pt-porto' },
  { type: 'confirm' },
];

function renderTable(s: DeskState) {
  return render(<TableView state={{ ...s, tableOpen: true }} dispatch={vi.fn()} />);
}

describe('TableView', () => {
  it('one row per output path with its class', () => {
    renderTable(initialState(INSTANT, 'dark'));
    const table = screen.getAllByRole('table')[screen.getAllByRole('table').length - 1]!;
    const rows = within(table).getAllByRole('row').slice(1);
    expect(rows).toHaveLength(27);
    for (const r of rows) expect(CLASSES).toContain(within(r).getAllByRole('cell')[3]!.textContent);
  });

  it('shows Not checked after an edit', () => {
    const s = run([...REPAIR, { type: 'startEdit' }, { type: 'setDraft', value: '3100.00' }, { type: 'applyEdit' }]);
    renderTable(s);
    expect(screen.getAllByText('Not checked').length).toBe(2);
    const row = screen.getByRole('button', { name: 'Details for CdtTrfTxInf/IntrBkSttlmAmt' }).closest('tr')!;
    expect(row).toHaveClass('is-changed');
  });

  it('after Confirm shows 29 compared, 2 changed, 27 unchanged', () => {
    renderTable(run(REPAIR));
    expect(screen.getByText(/29 compared, 2 changed, 27 unchanged/)).toBeInTheDocument();
  });

  it('F07 shows the refusal', () => {
    renderTable(initialState(INSTANT, 'dark', 'F07'));
    expect(screen.getByText('REFUSED')).toBeInTheDocument();
    expect(screen.getByText('Limitation')).toBeInTheDocument();
    expect(screen.queryByRole('columnheader', { name: 'Before' })).toBeNull();
  });
});
