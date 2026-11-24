// Change case dialog. Cases are named by outcome, never by ID (U1.3).
import { useEffect, useRef } from 'react';
import { LS } from '../../core/strings';
import { CASES, CASE_ORDER } from '../cases';
import { UI } from '../strings';
import '../styles/case.css';
import type { SectionProps } from './types';

export function ChangeCase({ state, dispatch }: SectionProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const open = state.caseListOpen;
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog
      ref={ref}
      className="case-dialog"
      aria-labelledby="picker-title"
      onClose={() => dispatch({ type: 'closeCaseList' })}
      onCancel={() => dispatch({ type: 'closeCaseList' })}
    >
      <div className="case-body" data-zone="plain">
        <div className="case-head">
          <h2 id="picker-title">{UI.changeCase}</h2>
          <button type="button" className="quiet-button" onClick={() => dispatch({ type: 'closeCaseList' })}>
            Close
          </button>
        </div>
        <ul className="case-list">
          {CASE_ORDER.map((key) => (
            <li key={key}>
              <button
                type="button"
                className="case-option"
                data-testid={`case-option-${key}`}
                aria-current={state.caseKey === key ? 'true' : undefined}
                onClick={() => dispatch({ type: 'selectCase', caseKey: key })}
              >
                <span>{CASES[key].label}</span>
                <small>{LS.madeUpExample}</small>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </dialog>
  );
}
