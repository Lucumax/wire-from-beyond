// Nothing-else-changed check (R37). Pure.
import type { LeafPath, OutputModel, PreservationResult } from './types';

const has = (m: OutputModel, k: string): boolean => Object.prototype.hasOwnProperty.call(m, k);

export function checkNothingElseChanged(
  before: OutputModel,
  after: OutputModel,
  allowlist: readonly LeafPath[],
): PreservationResult {
  const set = new Set<string>([...Object.keys(before), ...Object.keys(after)]);
  const paths = [...set].sort();
  const changedPaths = paths.filter((p) => {
    const b = has(before, p);
    const a = has(after, p);
    return b !== a || before[p] !== after[p];
  });
  const offending = changedPaths.find((p) => !allowlist.includes(p));
  const firstOffending =
    offending === undefined
      ? null
      : {
          path: offending,
          before: has(before, offending) ? before[offending]! : null,
          after: has(after, offending) ? after[offending]! : null,
        };
  return {
    pass: firstOffending === null,
    changedPaths,
    compared: paths.length,
    changed: changedPaths.length,
    unchanged: paths.length - changedPaths.length,
    firstOffending,
  };
}
