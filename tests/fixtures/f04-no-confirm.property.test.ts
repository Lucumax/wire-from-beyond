// PR14: no repair without Confirm. Any sequence of propose, change-choice and cancel
// leaves the F04 output byte for byte as it was (model JSON and XML text).
import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { runCase } from '../../src/core/pipeline';
import { PLACES } from '../../src/core/places';
import { proposeRepair } from '../../src/core/repair';
import { writeXml } from '../../src/core/xml';

const root = resolve(import.meta.dirname, '../..');
const result = runCase(readFileSync(resolve(root, 'fixtures/mt103/F04_address_no_country.txt'), 'utf8'), '2026-11-02T09:00:00Z');
const translation = result.translation!;
const jsonBefore = JSON.stringify(translation);
const xmlBefore = writeXml(translation.model);

const action = fc.oneof(
  fc.record({
    kind: fc.constant('propose' as const),
    country: fc.option(fc.constantFrom('PT', 'BR', 'US', 'XX', ''), { nil: null }),
    placeEntryId: fc.option(fc.constantFrom(...PLACES.map((r) => r.id), 'unknown'), { nil: null }),
  }),
  fc.record({ kind: fc.constant('cancel' as const) }),
);

describe('PR14', () => {
  it('PR14 no change without Confirm', () => {
    fc.assert(
      fc.property(fc.array(action, { maxLength: 12 }), (actions) => {
        for (const a of actions) {
          if (a.kind === 'propose') {
            proposeRepair(translation, result.findings, { country: a.country, placeEntryId: a.placeEntryId }, PLACES);
          }
          // cancel: the caller drops the proposal; nothing to call.
        }
        expect(JSON.stringify(translation)).toBe(jsonBefore);
        expect(writeXml(translation.model)).toBe(xmlBefore);
      }),
      { numRuns: 200 },
    );
  });
});
