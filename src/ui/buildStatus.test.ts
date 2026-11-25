import { describe, expect, it } from 'vitest';
import { buildStatusLine, formatBuildStatus } from './buildStatus';

describe('buildStatusLine', () => {
  it('says not checked when there is no build status', () => {
    expect(formatBuildStatus(undefined)).toBe('Hand-written expected values: not checked in this build');
    expect(formatBuildStatus({ k: 7 })).toBe('Hand-written expected values: not checked in this build');
  });

  it('says K of 3 when the build wrote a status', () => {
    expect(formatBuildStatus({ k: 3 })).toBe('Hand-written expected values: checked in the build, 3 of 3 cases');
    expect(formatBuildStatus({ k: 2 })).toBe('Hand-written expected values: checked in the build, 2 of 3 cases');
  });

  it('reads one of the two forms in this checkout, whether or not a build has run', () => {
    expect(buildStatusLine()).toMatch(/^Hand-written expected values: (not checked in this build|checked in the build, [0-3] of 3 cases)$/);
  });
});
