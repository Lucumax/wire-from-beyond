// Field details for one output path. Outside the plain zone: paths and provenance words are allowed (U23).
import { useEffect, useRef } from 'react';
import { currentModel } from '../state/selectors';
import '../styles/detail.css';
import type { SectionProps } from './types';

export function DetailPanel({ state, dispatch }: SectionProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const path = state.detailPath;

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (path !== null && !d.open) d.showModal();
    if (path === null && d.open) d.close();
  }, [path]);

  const prov = state.repaired?.translation.provenance ?? state.result.translation?.provenance ?? [];
  const record = path === null ? undefined : prov.find((p) => p.path === path);
  const value = path === null ? null : (currentModel(state)?.[path] ?? null);

  return (
    <dialog
      ref={ref}
      className="detail-dialog"
      aria-labelledby="detail-title"
      onClose={() => dispatch({ type: 'closeDetail' })}
      onCancel={() => dispatch({ type: 'closeDetail' })}
    >
      {path !== null && (
        <div className="detail-body">
          <h2 id="detail-title">Field details</h2>
          <dl>
            <dt>Path</dt>
            <dd className="mono">{path}</dd>
            <dt>Value</dt>
            <dd className="mono">{value ?? '(absent)'}</dd>
            {record ? (
              <>
                <dt>Provenance class</dt>
                <dd>{record.class}</dd>
                {record.rule && (
                  <>
                    <dt>Rule</dt>
                    <dd className="mono">{record.rule}</dd>
                  </>
                )}
                <dt>Source</dt>
                <dd className="mono">{record.from}</dd>
                {record.note && (
                  <>
                    <dt>Note</dt>
                    <dd>{record.note}</dd>
                  </>
                )}
                {record.placeEntryId && (
                  <>
                    <dt>Place list entry</dt>
                    <dd className="mono">{record.placeEntryId}</dd>
                  </>
                )}
              </>
            ) : (
              <>
                <dt>Provenance</dt>
                <dd>Edited by a person in this session; not part of the translation.</dd>
              </>
            )}
          </dl>
          <button type="button" className="quiet-button" autoFocus onClick={() => dispatch({ type: 'closeDetail' })}>
            Close
          </button>
        </div>
      )}
    </dialog>
  );
}
