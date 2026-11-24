// Table view: findings, every output value, and the check results. Outside the plain zone (U23).
import { useEffect, useRef } from 'react';
import { checkView, currentModel, statuses } from '../state/selectors';
import '../styles/detail.css';
import type { SectionProps } from './types';

function show(v: string | null | undefined): string {
  return v === null || v === undefined ? '(absent)' : v;
}

export function TableView({ state, dispatch }: SectionProps) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (state.tableOpen) heading.current?.focus();
  }, [state.tableOpen]);
  if (!state.tableOpen) return null;

  const { outcome, findings, translation } = state.result;
  const before = translation?.model ?? {};
  const after = currentModel(state) ?? {};
  const prov = state.repaired?.translation.provenance ?? translation?.provenance ?? [];
  const classOf = (p: string) => prov.find((r) => r.path === p)?.class ?? 'set-by-person';
  const paths = [...new Set([...Object.keys(before), ...Object.keys(after)])].sort();
  const st = statuses(state);
  const cv = checkView(state);

  return (
    <section id="table-view" aria-labelledby="table-title" className="table-view">
      <div className="table-head">
        <h2 id="table-title" tabIndex={-1} ref={heading}>Table view</h2>
        <button type="button" className="quiet-button" onClick={() => dispatch({ type: 'toggleTable' })}>
          Close table view
        </button>
      </div>

      <h3>Findings</h3>
      {outcome.kind !== 'TRANSLATED' ? (
        <dl className="kv">
          <dt>Outcome</dt>
          <dd>{outcome.kind}</dd>
          <dt>Limitation</dt>
          <dd>{outcome.limitation.text}</dd>
          <dt>Tag</dt>
          <dd className="mono">{outcome.limitation.tag ?? 'none'}</dd>
          <dt>Line</dt>
          <dd className="mono">{outcome.limitation.lineNo ?? 'none'}</dd>
        </dl>
      ) : findings.length === 0 ? (
        <p>No findings.</p>
      ) : (
        <table className="all-values findings-table">
          <thead>
            <tr><th>Item</th><th>Kind</th><th>Source line</th><th>Candidate</th><th>Hint</th></tr>
          </thead>
          <tbody>
            {findings.map((f) => (
              <tr key={f.item}>
                <td>{f.item}</td>
                <td className="mono">{f.kind}</td>
                <td className="mono">{f.sourceLineNumber === null ? 'none' : `${f.sourceLineNumber}: ${f.sourceText ?? ''}`}</td>
                <td className="mono">{f.candidateText ?? 'none'}</td>
                <td>{f.hint ?? 'none'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {translation && (
        <>
          <h3>Every output value</h3>
          <table className="all-values values-table">
            <thead>
              <tr><th>Path</th><th>Before</th><th>After</th><th>Class</th><th>Details</th></tr>
            </thead>
            <tbody>
              {paths.map((p) => {
                const changed = before[p] !== after[p];
                const fail = cv?.failRow?.path === p;
                return (
                  <tr key={p} className={[changed ? 'is-changed' : '', fail ? 'is-fail' : ''].filter(Boolean).join(' ') || undefined}>
                    <td className="mono">{p}</td>
                    <td className="mono">{show(before[p])}</td>
                    <td className="mono">{show(after[p])}</td>
                    <td>{classOf(p)}</td>
                    <td>
                      <button type="button" className="text-button" aria-label={`Details for ${p}`} onClick={() => dispatch({ type: 'openDetail', path: p })}>
                        Details
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          <h3>Results</h3>
          {!st || !cv ? (
            <p>No repair yet.</p>
          ) : cv.notChecked ? (
            <dl className="kv">
              <dt>Nothing else changed</dt>
              <dd>Not checked</dd>
              <dt>Simulated receiver</dt>
              <dd>Not checked</dd>
            </dl>
          ) : (
            <dl className="kv">
              <dt>Nothing else changed</dt>
              <dd>{st.nec.kind === 'PASS' ? 'Pass' : 'Failed'}: {cv.compared} compared, {cv.changed} changed, {cv.unchanged} unchanged</dd>
              {st.nec.kind !== 'NOT_CHECKED' && (
                <>
                  <dt>Changed paths</dt>
                  <dd className="mono">{st.nec.changedPaths.join(', ') || 'none'}</dd>
                  <dt>First offending path</dt>
                  <dd className="mono">
                    {st.nec.firstOffending
                      ? `${st.nec.firstOffending.path}: ${show(st.nec.firstOffending.before)} to ${show(st.nec.firstOffending.after)}`
                      : 'none'}
                  </dd>
                </>
              )}
              <dt>Simulated receiver</dt>
              <dd>{cv.receiverLine}</dd>
            </dl>
          )}
        </>
      )}
    </section>
  );
}
