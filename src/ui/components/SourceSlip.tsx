import { UI } from '../strings';
import { slipView } from '../state/selectors';
import type { SectionProps } from './types';

/** The old message's beneficiary lines, pinned beside the new format's boxes (U19). */
export function SourceSlip({ state }: SectionProps) {
  const lines = slipView(state);
  return (
    <section className="source" aria-labelledby="source-title" data-zone="plain">
      <div className="slip torn">
        <div className="paper" aria-hidden="true" />
        <span className="pin" aria-hidden="true" />
        <p className="slip-title">
          <span id="source-title">{UI.oldMessage}</span> · {UI.beneficiaryLines}
        </p>
        <ol className="slip-lines" style={{ listStyle: 'none', padding: 0 }}>
          {lines.map((l) => (
            <li key={l.lineNo} className={l.highlighted ? 'slip-line is-clue' : 'slip-line'} data-testid={`slip-line-${l.lineNo}`} data-highlighted={l.highlighted}>
              <span className="line-number" aria-label={`line ${l.lineNo}`}>
                {l.lineNo}
              </span>
              {l.highlighted ? <strong>{l.text}</strong> : <span>{l.text}</span>}
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
