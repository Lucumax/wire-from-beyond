import { describe, expect, it } from 'vitest';
import { buildStatusLine } from './buildStatus';

describe('buildStatusLine', () => {
  it('says not checked when no build status file', () => {
    expect(buildStatusLine()).toBe('Hand-written expected values: not checked in this build');
  });
});