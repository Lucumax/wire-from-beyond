import { UI } from '../strings';
import type { SectionProps } from './types';

/** The one primary control of the returned screen. */
export function ReviewAction({ state, dispatch }: SectionProps) {
  if (state.stage !== 'returned' || !state.result.translation || state.result.receiver?.outcome !== 'RETURNED') return null;
  return (
    <div className="return-action" data-zone="plain">
      <button type="button" className="primary review" data-testid="review" onClick={() => dispatch({ type: 'review' })}>
        {UI.reviewAddress}
        <svg viewBox="0 0 18 14" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M1 7h15m-5-5 5 5-5 5" />
        </svg>
      </button>
      <p>{UI.reviewNote}</p>
    </div>
  );
}
