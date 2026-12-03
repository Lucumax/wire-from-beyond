// Printable repair receipt (U14 to U16). Built only from the core's buildReceipt; the text is plain and React escapes it.
// It is mounted into document.body while printing, so the screen and the other tests never contain it.
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { buildReceipt } from '../../core/receipt';
import type { ReceiptContent } from '../../core/types';
import { CASES } from '../cases';
import type { DeskState } from '../state/desk';
import { PATHS } from '../state/selectors';
import '../styles/receipt.css';
import type { SectionProps } from './types';

/** The core's receipt for the state on screen, or null before a repair. */
export function receiptFor(state: DeskState): ReceiptContent | null {
  const { repaired, session } = state;
  const { receiver, parsed, findings } = state.result;
  if (!repaired || !session || !receiver) return null;
  return buildReceipt({
    caseId: CASES[state.caseKey].caseId,
    parsed,
    receiverBefore: receiver,
    findings,
    confirmations: [repaired.record],
    session,
    townStatus: Object.hasOwn(repaired.translation.model, PATHS.town) ? 'resolved' : 'left unresolved',
  });
}

export function ReceiptView({ state }: { state: DeskState }) {
  const receipt = receiptFor(state);
  if (!receipt) return null;
  return (
    <section className="receipt" aria-label="Repair receipt">
      <h1>{receipt.firstLine}</h1>
      {receipt.sections.map((s) => (
        <section key={s.title}>
          <h2>{s.title}</h2>
          <ul>
            {s.lines.map((l, i) => (
              <li key={i}>{l}</li>
            ))}
          </ul>
        </section>
      ))}
    </section>
  );
}

/** "Print repair receipt": opens the browser's print dialog. Nothing is saved or downloaded. */
export function PrintReceipt({ state }: SectionProps) {
  const [printing, setPrinting] = useState(false);
  useEffect(() => {
    if (!printing) return;
    const done = () => setPrinting(false);
    window.addEventListener('afterprint', done, { once: true });
    window.print();
    return () => window.removeEventListener('afterprint', done);
  }, [printing]);

  if (state.stage !== 'repaired' || !state.session) return null;
  return (
    <div className="print-control">
      <button type="button" className="quiet-button" data-testid="print-receipt" onClick={() => setPrinting(true)}>
        Print repair receipt
      </button>
      {printing && createPortal(<ReceiptView state={state} />, document.body)}
    </div>
  );
}
