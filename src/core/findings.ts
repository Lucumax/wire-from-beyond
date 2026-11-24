// Task 2d. Findings for a returned instruction (R33).
import { creditorLastAddressLine, townCandidate } from './address';
import { isAlpha2 } from './countries';
import { hintText, LS, TEXT } from './strings';
import type { Finding, ParsedMessage, ReceiverResult, Translation } from './types';

const TOWN_PATH = 'CdtTrfTxInf/Cdtr/PstlAdr/TwnNm';
const COUNTRY_PATH = 'CdtTrfTxInf/Cdtr/PstlAdr/Ctry';

function accountHint(msg: ParsedMessage): string | undefined {
  const first = msg.fields.find((f) => f.tag === ':59:')?.lines[0]?.text;
  if (first === undefined) return undefined;
  const m = /^\/([A-Za-z]{2})/.exec(first);
  if (!m || !isAlpha2(m[1] as string)) return undefined;
  return hintText(m[1] as string);
}

export function buildFindings(msg: ParsedMessage, translation: Translation, result: ReceiverResult): Finding[] {
  void translation; // a derived Ctry would not have failed, so the model needs no further look
  if (result.outcome !== 'RETURNED') return [];
  return result.failedPaths.map((path): Finding => {
    if (path === TOWN_PATH) {
      const line = creditorLastAddressLine(msg);
      const candidate = line ? townCandidate(line.text) : null;
      if (line && candidate !== null) {
        return {
          item: 'town',
          path,
          kind: 'IN_MESSAGE_NOT_IN_OWN_FIELD',
          sourceLineNumber: line.lineNo,
          sourceText: line.text,
          candidateText: candidate,
          text: [TEXT.townInMessage],
        };
      }
      return {
        item: 'town',
        path,
        kind: 'NEVER_SUPPLIED',
        sourceLineNumber: null,
        sourceText: null,
        candidateText: null,
        text: [...LS.neverSuppliedTown],
      };
    }
    if (path === COUNTRY_PATH) {
      const finding: Finding = {
        item: 'country',
        path,
        kind: 'NEVER_SUPPLIED',
        sourceLineNumber: null,
        sourceText: null,
        candidateText: null,
        text: [LS.neverSuppliedThis],
      };
      const hint = accountHint(msg);
      if (hint !== undefined) finding.hint = hint;
      return finding;
    }
    throw new Error(`buildFindings: unexpected failed path ${path}`);
  });
}
