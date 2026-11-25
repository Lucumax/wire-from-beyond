import { useEffect, useRef } from 'react';
import { LS } from '../../core/strings';
import { buildStatusLine } from '../buildStatus';
import { useReducedMotion } from '../hooks';
import { AMOUNT_TEXT, AMOUNT_PATH } from '../state/desk';
import { PATHS, checkView, currentModel } from '../state/selectors';
import { UI } from '../strings';
import '../styles/check.css';
import type { SectionProps } from './types';

/** The comparison with the original translation, the simulated receiver result and the amount edit (U6, U21, U31 to U34). */
export function CheckPanel({ state, dispatch }: SectionProps) {
  const reduced = useReducedMotion();
  const view = state.stage === 'repaired' ? checkView(state) : null;
  const heading = useRef<HTMLHeadingElement>(null);
  const shown = view !== null;
  useEffect(() => {
    if (shown) heading.current?.focus();
  }, [shown]);
  if (!view || !state.session) return null;

  const model = currentModel(state);
  const amount = model?.[AMOUNT_PATH] ?? '';
  const ccy = model?.[PATHS.ccy] ?? '';
  const draft = state.draftAmount;
  const { base, current } = state.session;
  const dash = '(absent)';

  return (
    <section className={view.failed ? 'check is-failed' : 'check'} aria-labelledby="check-title">
      <h3 id="check-title" tabIndex={-1} ref={heading} data-zone="plain">
        Compared with the original translation
      </h3>
      <p className="provenance" data-zone="plain">
        {UI.provenanceLine}
      </p>
      {view.failRow && (
        <div className="fail-row" data-testid="fail-row" role="status" data-zone="plain">
          <strong>{view.failRow.text}</strong>
          <button type="button" className="secondary" data-testid="revert" onClick={() => dispatch({ type: 'revert' })}>
            Revert
          </button>
        </div>
      )}
      <div className="verdict">
        <div className="verdict-text">
          <p className="comparison" data-testid="counts-line" data-zone="plain">
            {view.countsLine}
          </p>
          {!view.notChecked && (
            <ol className={reduced ? 'ticks' : 'ticks is-filling'} data-testid="ticks" aria-label={`${view.compared} values compared`}>
              {view.ticks.map((t, i) => (
                <li key={t.path} className={`tick is-${t.kind}`} style={{ '--i': i } as React.CSSProperties} />
              ))}
            </ol>
          )}
          <p className={`receiver is-${view.receiverKind}`} data-testid="receiver-line" data-zone="plain">
            <span className="receiver-label">Simulated receiver</span> {view.receiverLine}
          </p>
          {view.nextAction && (
            <p className="next-action" data-testid="next-action" data-zone="plain">
              {view.nextAction}
            </p>
          )}
        </div>
        {view.pass && (
          <img className={reduced ? 'seal' : 'seal is-pressing'} src="/assets/seal_wax_C3.webp" alt="" data-testid="seal" />
        )}
      </div>

      <div className="amount-row" data-testid="amount-row" data-zone="plain">
        <span className="amount-label">Amount</span>
        {draft === null ? (
          <>
            <span className="amount-readout" data-testid="amount-readout">
              {ccy} {amount}
            </span>
            {/* One edit at a time: after an edit the way back is Check, then Revert (Revert undoes the last edit only). */}
            {!view.edited && (
              <button type="button" className="quiet-button" data-testid="edit-amount" onClick={() => dispatch({ type: 'startEdit' })}>
                Edit
              </button>
            )}
          </>
        ) : (
          <>
            <span>{ccy}</span>
            <input
              data-testid="amount-input"
              inputMode="decimal"
              aria-label="New amount"
              value={draft}
              onChange={(e) => dispatch({ type: 'setDraft', value: e.target.value })}
            />
            <button type="button" className="quiet-button" data-testid="apply-amount" disabled={!AMOUNT_TEXT.test(draft)} onClick={() => dispatch({ type: 'applyEdit' })}>
              Done
            </button>
            <button type="button" className="quiet-button" data-testid="cancel-amount" onClick={() => dispatch({ type: 'cancelEdit' })}>
              Cancel
            </button>
            <p className="hint">Digits with an optional decimal point, for example 3100.00.</p>
          </>
        )}
      </div>

      {view.notChecked && (
        <button
          type="button"
          className="primary"
          data-testid="run-check"
          onClick={() => {
            dispatch({ type: 'check' });
            heading.current?.focus();
          }}
        >
          Check
        </button>
      )}

      <p className="note" data-zone="plain">
        {LS.keptAddressLines}
      </p>
      {view.pass && !view.edited && (
        <p className="note" data-testid="build-line" data-zone="plain">
          {buildStatusLine()}
        </p>
      )}
      {!view.notChecked && (
        <details className="all-values">
          <summary>View full comparison</summary>
          <table>
            <thead>
              <tr>
                <th scope="col">Path</th>
                <th scope="col">Before</th>
                <th scope="col">After</th>
                <th scope="col" />
              </tr>
            </thead>
            <tbody>
              {view.ticks.map((t) => (
                <tr key={t.path} className={t.kind === 'unchanged' ? undefined : t.kind === 'byYou' ? 'is-repaired' : 'is-offending'}>
                  <td>{t.path}</td>
                  <td>{base[t.path] ?? dash}</td>
                  <td>{current[t.path] ?? dash}</td>
                  <td>
                    <button type="button" className="quiet-button" onClick={() => dispatch({ type: 'openDetail', path: t.path })}>
                      Details
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </details>
      )}
    </section>
  );
}
