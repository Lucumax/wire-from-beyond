// Shown when the message was refused or could not be read: no card, no repair, no check (U7).
// The first view is plain words only; the exact limitation (tag, line, core text) sits behind "Technical detail".
import { useEffect, useRef } from 'react';
import { LS, TEXT } from '../../core/strings';
import type { Limitation } from '../../core/types';
import { UI } from '../strings';
import '../styles/case.css';
import type { SectionProps } from './types';

const NOTHING_CHANGED = 'Nothing was changed.';

/** Plain heading and sentence for a stop outcome. Chosen by the kind of limitation, never showing its codes. */
export function plainRefusal(kind: 'REFUSED' | 'INVALID', lim: Limitation): { heading: string; sentence: string } {
  if (kind === 'INVALID') {
    return {
      heading: 'This message cannot be read',
      sentence: `A required line is missing or cannot be read, so the translation stopped. ${NOTHING_CHANGED}`,
    };
  }
  if (lim.tag === ':71A:') {
    return {
      heading: 'Refused: this payment uses a charges option the app does not read',
      sentence: `This payment uses a charges option the app does not read, so the translation stopped. ${NOTHING_CHANGED}`,
    };
  }
  return {
    heading: 'Refused: this payment uses something the app does not read',
    sentence: `This payment uses something the app does not read, so the translation stopped. ${NOTHING_CHANGED}`,
  };
}

export function RefusedScreen({ state, dispatch }: SectionProps) {
  const heading = useRef<HTMLHeadingElement>(null);
  const outcome = state.result.outcome;
  const shown = outcome.kind === 'REFUSED' || outcome.kind === 'INVALID';
  useEffect(() => {
    if (shown) heading.current?.focus();
  }, [shown, state.loadId]);
  if (outcome.kind === 'TRANSLATED') return null;

  const lim = outcome.limitation;
  const refused = outcome.kind === 'REFUSED';
  const { heading: title, sentence } = plainRefusal(outcome.kind, lim);
  const where =
    lim.tag !== null && lim.lineNo !== null
      ? `${lim.tag} on line ${lim.lineNo}`
      : lim.lineNo !== null
        ? `line ${lim.lineNo}`
        : lim.tag;

  return (
    <section className="refused" data-testid="refused" aria-labelledby="refused-title">
      <div data-zone="plain">
        <p className="refused-label">
          <span>{refused ? 'Instruction refused' : 'Message not read'}</span>
          <span className="tag">{LS.madeUpExample}</span>
        </p>
        <h2 id="refused-title" tabIndex={-1} ref={heading}>
          {title}
        </h2>
        <p data-testid="refused-sentence">{sentence}</p>
        {state.replay !== null && (
          <p className="replay-tag" data-testid="replay-tag">
            {UI.replayLabel}
          </p>
        )}
        <button type="button" className="primary" onClick={() => dispatch({ type: 'openCaseList' })}>
          {TEXT.chooseAnotherCase}
        </button>
      </div>
      <details className="technical" data-testid="technical-detail">
        <summary>Technical detail</summary>
        <dl>
          {where !== null && (
            <div>
              <dt>Where</dt>
              <dd data-testid="limitation-where">{where}</dd>
            </div>
          )}
          <div>
            <dt>Limitation</dt>
            <dd data-testid="limitation">{lim.text}</dd>
          </div>
          <div>
            <dt>Outcome</dt>
            <dd>{outcome.kind}</dd>
          </div>
        </dl>
      </details>
    </section>
  );
}
