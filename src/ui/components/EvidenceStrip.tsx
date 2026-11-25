// How this check was built (U21, U27). Renders for every case and names repo files on purpose, so it is not in the plain zone:
// it sits below the task area, just under the fold at 1440x900 and 390x844 (see app.css, #desk min-height).
import { UI } from '../strings';
import '../styles/evidence.css';
import type { SectionProps } from './types';

export const EVIDENCE_CARDS = [
  {
    label: 'Spec requirement \u00b7 R37',
    sentence: 'Compare every output value with the original translation.',
    paths: ['.kiro/specs/wire-core/requirements.md'],
  },
  {
    label: 'Property test \u00b7 PR12',
    sentence: 'Only the town and the country may change.',
    paths: ['src/core/repair.property.test.ts'],
  },
  {
    label: 'Hook \u00b7 HK1',
    sentence: 'Meant to stop the agent writing to the sample payment files and the prepared answers. What it did when tried live is written up in docs/KIRO_USAGE.md.',
    paths: ['.kiro/hooks/hk1-fixture-guard.json', 'scripts/guard-fixtures.mjs', 'docs/KIRO_USAGE.md'],
  },
] as const;

export function EvidenceStrip(_props: SectionProps) {
  return (
    <section className="evidence-strip" aria-labelledby="evidence-title">
      <div className="evidence-head">
        <h2 id="evidence-title">How this check was built</h2>
        <p className="evidence-line">{UI.provenanceLine}</p>
      </div>
      <ul className="evidence-cards">
        {EVIDENCE_CARDS.map((c) => (
          <li key={c.label} className="evidence-card">
            <span className="evidence-label">{c.label}</span>
            <p>{c.sentence}</p>
            {c.paths.map((p) => (
              <code key={p}>{p}</code>
            ))}
          </li>
        ))}
      </ul>
    </section>
  );
}