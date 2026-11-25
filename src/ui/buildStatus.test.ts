import { describe, expect, it } from 'vitest';
import { buildStatusLine, formatBuildStatus } from './buildStatus';

describe('buildStatusLine', () => {
  it('says not checked when there is no build status', () => {
    expect(formatBuildStatus(undefined)).toBe('Expected values prepared independently of the translation: not checked in this build');
    expect(formatBuildStatus({ k: 7 })).toBe('Expected values prepared independently of the translation: not checked in this build');
  });

  it('says K of 3 when the build wrote a status', () => {
    expect(formatBuildStatus({ k: 3 })).toBe('Expected values prepared independently of the translation: 3 of 3 cases match, checked in the build');
    expect(formatBuildStatus({ k: 2 })).toBe('Expected values prepared independently of the translation: 2 of 3 cases match, checked in the build');
  });

  it('reads one of the two forms in this checkout, whether or not a build has run', () => {
    expect(buildStatusLine()).toMatch(/^Expected values prepared independently of the translation: (not checked in this build|[0-3] of 3 cases match, checked in the build)$/);
  });
});
