// PR7: the visible status always follows the content that was checked.
import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { contentHash } from './hash';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { runCase } from './pipeline';
import { PLACES } from './places';
import { RECEIVER_POLICY_V1 } from './receiver';
import { confirmRepair, proposeRepair } from './repair';
import { editValue, revert, runCheck, startSession, visibleStatus } from './status';

const root = resolve(import.meta.dirname, '../..');
const INSTANT = '2026-11-02T09:00:00Z';
const result = runCase(readFileSync(resolve(root, 'fixtures/mt103/F04_address_no_country.txt'), 'utf8'), INSTANT);
const before = result.translation!;
const proposal = proposeRepair(before, result.findings, { country: 'PT', placeEntryId: 'pt-porto' }, PLACES);
const repaired = confirmRepair(before, proposal, PLACES, INSTANT).translation;
const AMT = 'CdtTrfTxInf/IntrBkSttlmAmt';
const checked = () => runCheck(startSession(before.model, repaired.model), RECEIVER_POLICY_V1);

const paths = [...Object.keys(repaired.model), 'X/New1', 'X/New2', 'CdtTrfTxInf/Cdtr/PstlAdr/AdrLine[9]'];

describe('PR7', () => {
  it('PR7 status follows content', () => {
    fc.assert(
      fc.property(fc.constantFrom(...paths), fc.string(), (path, value) => {
        const s = checked();
        const cur = Object.prototype.hasOwnProperty.call(s.current, path) ? s.current[path] : null;
        fc.pre(value !== cur);
        const e = editValue(s, path, value);
        expect(visibleStatus(e)).toEqual({ nec: { kind: 'NOT_CHECKED' }, receiver: { kind: 'NOT_CHECKED' } });
        const c = runCheck(e, RECEIVER_POLICY_V1);
        expect(c.checked!.hash).toBe(contentHash(c.current));
        expect(c.checked!.revision).toBe(c.revision);
        expect(visibleStatus(c).nec.kind).not.toBe('NOT_CHECKED');
      }),
      { numRuns: 200 },
    );
  });
});