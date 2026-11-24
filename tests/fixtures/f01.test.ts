import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { runCase } from '../../src/core/pipeline';

const root = resolve(import.meta.dirname, '../..');
const result = runCase(readFileSync(resolve(root, 'fixtures/mt103/F01_basic_sha.txt'), 'utf8'), '2026-11-02T09:00:00Z');

describe('F01 clean', () => {
  it('F01 is ACCEPTED_BY_SIMULATED_CHECK', () => {
    expect(result.outcome.kind).toBe('TRANSLATED');
    expect(result.receiver?.outcome).toBe('ACCEPTED_BY_SIMULATED_CHECK');
    expect(result.findings).toEqual([]);
  });
});
