// The one repair allowlist (R35). Tests never import this except allowlist.test.ts.
import type { LeafPath } from './types';
export const REPAIR_ALLOWLIST: readonly LeafPath[] = Object.freeze([
  'CdtTrfTxInf/Cdtr/PstlAdr/TwnNm',
  'CdtTrfTxInf/Cdtr/PstlAdr/Ctry',
]);
