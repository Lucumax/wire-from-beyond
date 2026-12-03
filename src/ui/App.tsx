// The return desk. Layout slots are FROZEN after wire-desk task 1; sections are filled in by later tasks.
import { useEffect, useReducer } from 'react';
import type { Instant } from '../core/types';
import { preferredTheme, useReducedMotion } from './hooks';
import { deskReducer, initialState } from './state/desk';
import { sceneState, type SceneName } from './state/scenes';
import { AddressBoxes, Findings } from './components/AddressBoxes';
import { ChangeCase } from './components/ChangeCase';
import { CheckPanel } from './components/CheckPanel';
import { DetailPanel } from './components/DetailPanel';
import { EvidenceStrip } from './components/EvidenceStrip';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { PaymentCard } from './components/PaymentCard';
import { QuietLine } from './components/QuietLine';
import { PrintReceipt } from './components/ReceiptView';
import { RefusedScreen } from './components/RefusedScreen';
import { RepairPanel } from './components/RepairPanel';
import { ReviewAction } from './components/ReviewAction';
import { SourceSlip } from './components/SourceSlip';
import { TableView } from './components/TableView';

/** scene: a capture scene from ?scene=... (null or absent: the normal app). */
export function App({ instant, scene = null }: { instant: Instant; scene?: SceneName | null }) {
  const [state, dispatch] = useReducer(deskReducer, undefined, () =>
    scene ? sceneState(instant, preferredTheme(), scene) : initialState(instant, preferredTheme()),
  );
  const reduced = useReducedMotion();
  const props = { state, dispatch };

  useEffect(() => {
    document.documentElement.dataset.theme = state.theme;
  }, [state.theme]);

  const translated = state.result.translation !== null;

  return (
    <div className={reduced ? 'app' : 'app motion'} data-stage={state.stage}>
      <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true" focusable="false">
        <defs>
          {/* Keys the stamp texture: paper becomes transparent, red ink stays. */}
          <filter id="stamp-key" colorInterpolationFilters="sRGB" x="0" y="0" width="100%" height="100%">
            <feColorMatrix type="matrix" values="0 0 0 0 .52  0 0 0 0 .11  0 0 0 0 .09  0 -4.1 0 0 2.15" />
          </filter>
        </defs>
      </svg>
      <div className="desk-bg" aria-hidden="true" />
      <div className="candle-light" aria-hidden="true" />
      <div className="candle" aria-hidden="true" />
      <div className="shell">
        <Header {...props} />
        <main id="desk">
          {translated ? (
            <>
              <PaymentCard {...props} />
              <QuietLine replay={state.replay !== null} />
              <div className="workbench">
                <SourceSlip {...props} />
                <section className="panel" aria-label="New format, address repair and check">
                  <div className="panel-body">
                    <AddressBoxes {...props} />
                    <ReviewAction {...props} />
                    <Findings {...props} />
                  </div>
                  <RepairPanel {...props} />
                  <CheckPanel {...props} />
                </section>
              </div>
            </>
          ) : (
            <RefusedScreen {...props} />
          )}
        </main>
        <PrintReceipt {...props} />
        <EvidenceStrip {...props} />
        <Footer {...props} />
        {translated && <div className="rail" data-testid="rail" aria-hidden="true" />}
      </div>
      <ChangeCase {...props} />
      <DetailPanel {...props} />
      <TableView {...props} />
    </div>
  );
}
