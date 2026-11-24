// Shown when the message was refused or could not be read: no card, no repair, no check.
import { useEffect, useRef } from 'react';
import { LS, TEXT } from '../../core/strings';
import '../styles/case.css';
import type { SectionProps } from './types';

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
  const title = !refused
    ? 'This message cannot be read'
    : lim.tag === ':71A:'
      ? `Refused: this message has a charges line the app does not read (${lim.text.split(',')[0]})`
      : 'Refused: this message uses something the app does not read';
  const sentence =
    lim.tag !== null && lim.lineNo !== null
      ? `${lim.tag} is on line ${lim.lineNo}. The translation stopped at that line.`
      : lim.lineNo !== null
        ? `The problem is on line ${lim.lineNo}. The translation stopped at that line.`
        : lim.tag !== null
          ? `The problem is in ${lim.tag}. The translation stopped there.`
          : 'The translation stopped.';
  return (
    <section className="refused" data-testid="refused" data-zone="plain" aria-labelledby="refused-title">
      <p className="refused-label">
        <span>{refused ? 'Instruction refused' : 'Message not read'}</span>
        <span className="tag">{LS.madeUpExample}</span>
      </p>
      <h2 id="refused-title" tabIndex={-1} ref={heading}>
        {title}
      </h2>
      <p>{sentence}</p>
      <p data-testid="limitation">{lim.text}</p>
      <button type="button" className="primary" onClick={() => dispatch({ type: 'openCaseList' })}>
        {TEXT.chooseAnotherCase}
      </button>
    </section>
  );
}
