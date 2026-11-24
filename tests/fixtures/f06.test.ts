import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { runCase } from '../../src/core/pipeline';

const root = resolve(import.meta.dirname, '../..');
const result = runCase(readFileSync(resolve(root, 'fixtures/mt103/F06_missing_32A.txt'), 'utf8'), '2026-11-02T09:00:00Z');

describe('F06 invalid', () => {
  it('INVALID naming :32A:', () => {
    expect(result.outcome.kind).toBe('INVALID');
    if (result.outcome.kind === 'INVALID') {
      expect(result.outcome.limitation.tag).toBe(':32A:');
      expect(result.outcome.limitation.text).toContain(':32A:');
      expect(result.outcome.nextAction).toBe('Choose another case');
    }
    expect(result.translation).toBeNull();
    expect(result.receiver).toBeNull();
  });
});
