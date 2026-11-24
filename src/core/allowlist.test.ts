import { describe, expect, it } from 'vitest';
import { REPAIR_ALLOWLIST } from './allowlist';

describe('allowlist', () => {
  it("production allowlist equals the test's literal two paths", () => {
    expect([...REPAIR_ALLOWLIST]).toEqual([
      'CdtTrfTxInf/Cdtr/PstlAdr/TwnNm',
      'CdtTrfTxInf/Cdtr/PstlAdr/Ctry',
    ]);
  });
  it('allowlist is frozen', () => {
    expect(Object.isFrozen(REPAIR_ALLOWLIST)).toBe(true);
  });
});
