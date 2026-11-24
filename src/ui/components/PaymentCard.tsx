import { plainDate } from '../format';
import { useReducedMotion } from '../hooks';
import { cardView } from '../state/selectors';
import type { SectionProps } from './types';

/** The RETURNED stamp. Lands once per case load (U29), fades to a quarter on a pass (U33). */
export function Stamp({ opacity, loadId }: { opacity: number; loadId: number }) {
  const reduced = useReducedMotion();
  return (
    <img
      key={loadId}
      className={reduced ? 'stamp' : 'stamp is-landing'}
      src="/assets/stamp_returned_C3.webp"
      alt="Returned"
      width={430}
      height={185}
      data-testid="stamp"
      style={{ opacity }}
    />
  );
}

export function PaymentCard({ state }: SectionProps) {
  const v = cardView(state);
  if (!v) return null;
  return (
    <article className="ledger torn" aria-labelledby="payment-title" data-zone="plain">
      <div className="paper" aria-hidden="true" />
      <div className="money">
        <h2 className="sr-only" id="payment-title">Payment instruction</h2>
        <p className="payment-amount" data-testid="card-amount">
          <span>{v.currency}</span> <span>{v.amount}</span>
        </p>
        <p className="to-line">
          <span className="to">to</span> <strong data-testid="card-beneficiary">{v.beneficiary}</strong>
        </p>
        <dl className="payment-meta">
          <div>
            <dt>Value date</dt>
            <dd data-testid="card-date">
              <time dateTime={v.valueDate}>{plainDate(v.valueDate)}</time>
            </dd>
          </div>
          {v.reference !== null && (
            <div>
              <dt>Reference</dt>
              <dd data-testid="card-reference">{v.reference}</dd>
            </div>
          )}
        </dl>
      </div>
      {v.returned && (
        <div className="stamp-block">
          <Stamp opacity={v.stampOpacity} loadId={state.loadId} />
          {v.reason && (
            <p className="reason" data-testid="card-reason">
              {v.reason}
            </p>
          )}
        </div>
      )}
    </article>
  );
}
