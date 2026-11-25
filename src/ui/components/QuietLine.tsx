import { LS } from '../../core/strings';
import { UI } from '../strings';

/** LS-21 under the payment card (U1.2). While a capture scene is shown, the frame says RUN: REPLAY itself (U9.3). */
export function QuietLine({ replay = false }: { replay?: boolean }) {
  return (
    <>
      <p className="quiet-line" data-zone="plain" data-testid="quiet-line">
        {LS.quietLine}
      </p>
      {replay && (
        <p className="quiet-line replay-tag" data-zone="plain" data-testid="replay-tag">
          {UI.replayLabel}
        </p>
      )}
    </>
  );
}
