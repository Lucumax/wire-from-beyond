import { LS } from '../../core/strings';

/** LS-21 under the payment card (U1.2). */
export function QuietLine() {
  return (
    <p className="quiet-line" data-zone="plain" data-testid="quiet-line">
      {LS.quietLine}
    </p>
  );
}
