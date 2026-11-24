import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import fc from 'fast-check';
import { describe, it } from 'vitest';
import { contentHash } from './hash';
import { runCase } from './pipeline';
import { PLACES } from './places';
import { buildReceipt } from './receipt';
import { RECEIVER_POLICY_V1 } from './receiver';
import { confirmRepair, proposeRepair } from './repair';
import { editValue, revert, runCheck, startSession } from './status';

const root = resolve(import.meta.dirname, '../..');
const INSTANT = '2026-11-02T09:00:00Z';
const r = runCase(readFileSync(resolve(root, 'fixtures/mt103/F04_address_no_country.txt'), 'utf8'), INSTANT);
const proposal = proposeRepair(r.translation!, r.findings, { country: 'PT', placeEntryId: 'pt-porto' }, PLACES);
const { translation, record } = confirmRepair(r.translation!, proposal, PLACES, INSTANT);
const checked = runCheck(startSession(r.translation!.model, translation.model), RECEIVER_POLICY_V1);
const keys = Object.keys(translation.model);

const step = fc.oneof(
  fc.record({ kind: fc.constant('edit' as const), path: fc.constantFrom(...keys), value: fc.string() }),
  fc.record({ kind: fc.constant('revert' as const) }),
);

describe('PR8', () => {
  it('PR8 receipt never lies', () => {
    fc.assert(
      fc.property(fc.array(step, { maxLength: 5 }), (steps) => {
        let s = checked;
        for (const st of steps) s = st.kind === 'edit' ? editValue(s, st.path, st.value) : revert(s);
        const c = buildReceipt({
          caseId: 'WFB-RETURN-01',
          parsed: r.parsed,
          receiverBefore: r.receiver!,
          findings: r.findings,
          confirmations: [record],
          session: s,
          townStatus: 'resolved',
        });
        const t = [c.firstLine, ...c.sections.flatMap((x) => x.lines)].join('\n');
        const claims = t.includes('Nothing-else-changed: pass') || t.includes('passes this simulated check');
        const current = s.checked !== null && contentHash(s.current) === s.checked.hash && s.checked.revision === s.revision;
        if (claims && !current) throw new Error('receipt claims a pass for an unchecked output');
      }),
      { numRuns: 200 },
    );
  });
});
