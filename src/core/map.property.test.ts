// PR2 nothing invented, PR5 no guessed country.
import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { isAlpha2 } from './countries';
import { runCase } from './pipeline';
import { RULES } from './rules';

const dir = resolve(import.meta.dirname, '../../fixtures/mt103');
const fixture = (n: string) => readFileSync(resolve(dir, n), 'utf8');
const INSTANT = '2026-11-02T09:00:00Z';
const CLASSES = ['copied', 'derived', 'constant', 'clock', 'absent-default', 'set-by-person'];

describe('map properties', () => {
  it.each(['F01_basic_sha.txt', 'F04_address_no_country.txt', 'F08_address_never_supplied.txt'])('PR2 nothing invented: %s', (name) => {
    const text = fixture(name);
    const r = runCase(text, INSTANT);
    const t = r.translation!;
    for (const [path, value] of Object.entries(t.model)) {
      const recs = t.provenance.filter((p) => p.path === path);
      expect(recs, path).toHaveLength(1);
      const rec = recs[0]!;
      expect(CLASSES, path).toContain(rec.class);
      expect(rec.value, path).toBe(value);
      if (rec.class === 'derived') expect(Object.keys(RULES), path).toContain(rec.rule);
      if (rec.class === 'copied') {
        // A copied record names the tag (or block) and quotes text that is in the message.
        const quoted = rec.from.replace(/^(:[0-9A-Z]+: line [0-9]+ |block 3 \{121:\} )/, '');
        expect(text, path).toContain(quoted);
        expect(text, path).toContain(value);
      }
      if (rec.class === 'clock') expect(value).toBe(INSTANT);
      if (rec.class === 'absent-default') expect(rec.note, path).toMatch(/defaulted to the (receiving|sending) bank \(assumption\)/);
    }
  });

  it('PR5 no guessed country', () => {
    const base = fixture('F04_address_no_country.txt');
    // Address lines whose last token is not a valid alpha-2 code (digits, three letters, or an unassigned pair).
    const word = fc.stringMatching(/^[A-Z]{2,8}$/);
    const badLast = fc.oneof(
      fc.stringMatching(/^[0-9]{1,4}$/),
      fc.stringMatching(/^[A-Z]{3}$/),
      fc.constantFrom('XX', 'ZZ', 'QQ', 'AA'),
      fc.stringMatching(/^[0-9]{4}-[0-9]{3}$/),
    );
    const line = fc.tuple(fc.array(word, { minLength: 1, maxLength: 3 }), badLast).map(([ws, last]) => [...ws, last].join(' '));
    fc.assert(
      fc.property(fc.array(line, { minLength: 1, maxLength: 3 }), (lines) => {
        const text = base.replace('RUA DAS FLORES 12\n4000-001 PORTO\n', `${lines.join('\n')}\n`);
        expect(text).not.toBe(base);
        const r = runCase(text, INSTANT);
        expect(r.translation!.model['CdtTrfTxInf/Cdtr/PstlAdr/AdrLine[0]']).toBe(lines[0]);
        expect(r.outcome.kind).toBe('TRANSLATED');
        const t = r.translation!;
        const ctry = t.model['CdtTrfTxInf/Cdtr/PstlAdr/Ctry'];
        if (ctry !== undefined) {
          // Only a valid code in the recognised last-line position may give a country.
          const rec = t.provenance.find((p) => p.path === 'CdtTrfTxInf/Cdtr/PstlAdr/Ctry')!;
          expect(rec.class).toBe('derived');
          expect(isAlpha2(ctry)).toBe(true);
        }
        expect(ctry).toBeUndefined();
      }),
      { numRuns: 300 },
    );
  });
});
