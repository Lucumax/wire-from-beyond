// Task 2i. parse, outcome, map, simulated receiver, findings.
import { buildFindings } from './findings';
import { mapToModel } from './map';
import { decideOutcome } from './outcome';
import { parseMt103 } from './parse';
import { RECEIVER_POLICY_V1, simulateReceiverCheck } from './receiver';
import type { CaseResult, Instant } from './types';

export function runCase(text: string, instant: Instant): CaseResult {
  const parsed = parseMt103(text);
  const outcome = decideOutcome(parsed);
  if (outcome.kind !== 'TRANSLATED') {
    return { parsed, outcome, translation: null, receiver: null, findings: [] };
  }
  const translation = mapToModel(parsed, instant);
  const receiver = simulateReceiverCheck(translation.model, RECEIVER_POLICY_V1);
  const findings = buildFindings(parsed, translation, receiver);
  return { parsed, outcome, translation, receiver, findings };
}
