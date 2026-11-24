import { describe, expect, it } from 'vitest';
import { parseCoverageOutput } from '../scripts/build-status.mjs';

describe('build-status', () => {
  it('writes k and the line from the coverage result', () => {
    const line = '3 of 3 cases match the hand-written expected values; 2500 property cases pass';
    expect(parseCoverageOutput(`noise\n${line}\n`)).toEqual({ k: 3, line });
    expect(parseCoverageOutput('garbage\nnothing here\n')).toBeNull();
    expect(parseCoverageOutput('')).toBeNull();
  });
});