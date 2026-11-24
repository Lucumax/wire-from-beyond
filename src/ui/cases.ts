// The three shipped cases. Texts are the read-only fixtures, imported as strings at build time.
import f04 from '../../fixtures/mt103/F04_address_no_country.txt?raw';
import f07 from '../../fixtures/mt103/F07_ben_without_71F.txt?raw';
import f08 from '../../fixtures/mt103/F08_address_never_supplied.txt?raw';

export type CaseKey = 'F04' | 'F08' | 'F07';

export interface CaseEntry {
  key: CaseKey;
  /** Named by outcome (U1.3), never by an ID. */
  label: string;
  text: string;
  /** Reference ID, used only in the receipt and the table view. */
  caseId: string;
}

export const CASES: Readonly<Record<CaseKey, CaseEntry>> = Object.freeze({
  F04: { key: 'F04', label: 'Returned: no town or country', text: f04, caseId: 'WFB-RETURN-01' },
  F08: { key: 'F08', label: 'Returned: the town was never supplied', text: f08, caseId: 'WFB-ABSENT-01' },
  F07: { key: 'F07', label: 'Refused: a charges line the app does not read', text: f07, caseId: 'WFB-REFUSED-01' },
});

export const CASE_ORDER: readonly CaseKey[] = ['F04', 'F08', 'F07'];
