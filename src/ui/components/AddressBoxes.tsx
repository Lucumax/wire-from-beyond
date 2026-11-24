import { UI } from '../strings';
import { boxesView, type BoxView } from '../state/selectors';
import type { SectionProps } from './types';

function boxClass(b: BoxView): string {
  if (b.value !== null) return 'box is-filled';
  return b.leftUnresolved ? 'box is-empty is-unresolved' : 'box is-empty';
}

/** Town and Country of the new format. Empty boxes glow cold blue-green until filled (U30). */
export function AddressBoxes({ state }: SectionProps) {
  const boxes = boxesView(state);
  if (!boxes) return null;
  return (
    <>
      <h2 className="sr-only">{UI.newFormat}</h2>
      <dl className="boxes" data-zone="plain">
        {boxes.map((b) => (
          <div key={b.label} className={boxClass(b)} data-testid={`box-${b.label.toLowerCase()}`} data-state={b.value !== null ? 'filled' : b.leftUnresolved ? 'unresolved' : 'empty'}>
            <dt>{b.label}</dt>
            <dd>
              {b.value !== null ? (
                <>
                  <span>{b.value}</span>
                  {b.setByPerson && <span className="person-chip">{UI.setByPerson}</span>}
                </>
              ) : (
                <span>{b.leftUnresolved ? UI.leftUnresolved : UI.empty}</span>
              )}
            </dd>
          </div>
        ))}
      </dl>
    </>
  );
}

/** One finding per empty box, in the core's words (U5). Hidden once a box is filled. */
export function Findings({ state }: SectionProps) {
  const boxes = boxesView(state);
  // Shown on the returned screen only: the repair panel restates the hint and the no-town lines.
  if (!boxes || state.stage !== 'returned') return null;
  return (
    <div className="findings" data-zone="plain" data-testid="findings">
      {boxes.map((b) => (
        <div key={b.label} data-testid={`finding-${b.label.toLowerCase()}`}>
          {b.findingText.map((t) => (
            <p key={t}>{t}</p>
          ))}
          {b.hint && <p className="hint">{b.hint}</p>}
        </div>
      ))}
    </div>
  );
}
