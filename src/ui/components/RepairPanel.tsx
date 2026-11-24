import { useEffect, useRef } from 'react';
import { repairView } from '../state/selectors';
import '../styles/repair.css';
import type { SectionProps } from './types';

/** Town and country choice. Shown only while reviewing (U20, U22, U34). */
export function RepairPanel({ state, dispatch }: SectionProps) {
  const view = state.stage === 'reviewing' ? repairView(state) : null;
  const heading = useRef<HTMLHeadingElement>(null);
  const shown = view !== null;
  useEffect(() => {
    if (shown) heading.current?.focus();
  }, [shown]);
  if (!view) return null;
  const country = state.choice.country;
  const full = view.mode === 'town-and-country';
  return (
    <section className="repair" data-zone="plain" aria-labelledby="repair-title">
      <h3 id="repair-title" tabIndex={-1} ref={heading}>
        {full ? 'Choose the town and country' : 'Choose the country'}
      </h3>
      <div className="repair-grid">
        <div className="repair-field">
          <label htmlFor="repair-country">Country</label>
          <select
            id="repair-country"
            data-testid="select-country"
            value={country ?? ''}
            onChange={(e) => dispatch({ type: 'chooseCountry', country: e.target.value === '' ? null : e.target.value })}
          >
            <option value="">Choose a country</option>
            {view.countries.map((c) => (
              <option key={c.code} value={c.code}>
                {c.name} ({c.code})
              </option>
            ))}
          </select>
          {view.hint && <p className="hint">{view.hint}</p>}
        </div>
        {full ? (
          <div className="repair-field">
            <label htmlFor="repair-town">Town · place-name list</label>
            <select
              id="repair-town"
              data-testid="select-town"
              disabled={!country}
              value={state.choice.placeEntryId ?? ''}
              onChange={(e) => dispatch({ type: 'chooseTown', placeEntryId: e.target.value === '' ? null : e.target.value })}
            >
              <option value="">Choose a town</option>
              {view.candidates.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>
            {view.noCandidateText && <p data-testid="no-candidate">{view.noCandidateText}</p>}
          </div>
        ) : (
          <div className="repair-field">
            {view.noTownLines.map((l) => (
              <p key={l}>{l}</p>
            ))}
          </div>
        )}
      </div>
      {country && !view.proposal.ok && (
        <p role="status" data-testid="proposal-message">
          {view.proposal.message}
        </p>
      )}
      <div className="repair-actions">
        <button type="button" className="primary" data-testid="confirm" disabled={!view.canConfirm} onClick={() => dispatch({ type: 'confirm' })}>
          {view.confirmLabel}
        </button>
        <button type="button" className="quiet-button" data-testid="cancel" onClick={() => dispatch({ type: 'cancel' })}>
          Cancel
        </button>
      </div>
    </section>
  );
}
