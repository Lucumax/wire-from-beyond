import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { runCase } from '../../src/core/pipeline';

const root = resolve(import.meta.dirname, '../..');
const stop = JSON.parse(readFileSync(resolve(root, 'expected/returns/WFB-REFUSED-01.expected_stop.json'), 'utf8')).expectedStop;
const result = runCase(readFileSync(resolve(root, 'fixtures/mt103/F07_ben_without_71F.txt'), 'utf8'), '2026-11-02T09:00:00Z');

describe('F07 refused (WFB-REFUSED-01)', () => {
  it('REFUSED with the exact BEN limitation on line 16, tag :71A:, no model, no XML, no return, no repair', () => {
    expect(result.outcome.kind).toBe('REFUSED');
    if (result.outcome.kind !== 'TRANSLATED') {
      expect(result.outcome.limitation.text).toBe(stop.limitation);
      expect(result.outcome.limitation.lineNo).toBe(stop.namesLine);
      expect(result.outcome.limitation.tag).toBe(stop.namesTag);
      expect(result.outcome.nextAction).toBe('Choose another case');
    }
    expect(result.translation).toBeNull();
    expect(result.receiver).toBeNull();
    expect(result.findings).toEqual([]);
    // Nothing to offer: no core-only translation, no XML source, no simulated return.
    expect(stop.coreOnlyOffered).toBe(false);
    expect(stop.xmlProduced).toBe(false);
    expect(stop.returnSimulated).toBe(false);
    expect(result.translation === null && result.receiver === null).toBe(true);
  });
});
