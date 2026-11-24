import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { runCase } from './pipeline';
import { PLACES } from './places';
import { buildReceipt } from './receipt';
import { RECEIVER_POLICY_V1 } from './receiver';
import { confirmRepair, proposeRepair } from './repair';
import { editValue, runCheck, startSession } from './status';
import type { CheckSession, ReceiptContent, RepairChoice } from './types';

const root = resolve(import.meta.dirname, '../..');
const INSTANT = '2026-11-02T09:00:00Z';

function flow(file: string, choice: RepairChoice, caseId: string, townStatus: 'resolved' | 'left unresolved') {
  const text = readFileSync(resolve(root, 'fixtures/mt103', file), 'utf8');
  const r = runCase(text, INSTANT);
  const proposal = proposeRepair(r.translation!, r.findings, choice, PLACES);
  const { translation, record } = confirmRepair(r.translation!, proposal, PLACES, INSTANT);
  const session = runCheck(startSession(r.translation!.model, translation.model), RECEIVER_POLICY_V1);
  const input = (s: CheckSession) => ({
    caseId,
    parsed: r.parsed,
    receiverBefore: r.receiver!,
    findings: r.findings,
    confirmations: [record],
    session: s,
    townStatus,
  });
  return { session, input };
}

const all = (c: ReceiptContent) => [c.firstLine, ...c.sections.flatMap((s) => [s.title, ...s.lines])].join('\n');
const f04 = () => flow('F04_address_no_country.txt', { country: 'PT', placeEntryId: 'pt-porto' }, 'WFB-RETURN-01', 'resolved');

describe('receipt', () => {
  it('F04 receipt holds source lines, return, findings, decisions, changed paths, counts, statuses with hash', () => {
    const { session, input } = f04();
    const c = buildReceipt(input(session));
    const t = all(c);
    expect(c.firstLine).toBe('Repair receipt: WFB-RETURN-01');
    expect(c.sections.map((s) => s.title)).toEqual([
      'Labels', 'Limits', 'Creditor lines as sent', 'Return as reported', 'Findings', 'Decisions', 'Changed paths', 'Checks',
    ]);
    expect(t).toContain('line 13: 4000-001 PORTO');
    expect(t).toContain('Outcome: RETURNED');
    expect(t).toContain('Compared: 29, changed: 2, unchanged: 27');
    expect(t).toContain('Nothing-else-changed: pass');
    expect(t).toContain('Simulated receiver: passes this simulated check. Nothing is sent.');
    expect(t).toContain('CdtTrfTxInf/Cdtr/PstlAdr/TwnNm = Porto, set by a person (place list entry pt-porto)');
    expect(t).toContain('CdtTrfTxInf/Cdtr/PstlAdr/Ctry = PT, set by a person');
    expect(t).toContain(`Confirmed at ${INSTANT}`);
    expect(t).toMatch(/Output hash: [0-9a-f]{16}/);
    expect(t).toContain(`Checked hash: ${session.checked!.hash}`);
    expect(t).not.toMatch(/reasonCode|reason code/i);
  });

  it('F08 receipt first line says the town is left unresolved', () => {
    const { session, input } = flow('F08_address_never_supplied.txt', { country: 'PT', placeEntryId: null }, 'WFB-ABSENT-01', 'left unresolved');
    const c = buildReceipt(input(session));
    const t = all(c);
    expect(c.firstLine).toBe('Town left unresolved: the simulated instruction is still returned.');
    expect(t).toContain('Compared: 27, changed: 1, unchanged: 26');
    const line = t.split('\n').find((l) => l.startsWith('Simulated receiver:'))!;
    expect(line).toContain('Simulated instruction returned');
    expect(line).toContain('CdtTrfTxInf/Cdtr/PstlAdr/TwnNm');
  });

  it('edited output shows Not checked', () => {
    const { session, input } = f04();
    const edited = editValue(session, 'CdtTrfTxInf/Cdtr/Nm', 'SOMEONE ELSE');
    const t = all(buildReceipt(input(edited)));
    expect(t).toContain('Nothing-else-changed: Not checked');
    expect(t).toContain('Simulated receiver: Not checked');
    expect(t).not.toContain('Checked hash');
    expect(t.toLowerCase()).not.toContain('pass');
  });

  it('failed check shows FAILED with path, values, counts and receiver Skipped', () => {
    const { session, input } = f04();
    const s = runCheck(editValue(session, 'CdtTrfTxInf/IntrBkSttlmAmt', '3100.00'), RECEIVER_POLICY_V1);
    const t = all(buildReceipt(input(s)));
    expect(t).toContain(
      'Nothing-else-changed: FAILED at CdtTrfTxInf/IntrBkSttlmAmt, before 310.00, after 3100.00; compared 29, changed 3, unchanged 26',
    );
    expect(t).toContain('Simulated receiver: Skipped (the nothing-else-changed check failed)');
  });

  it('no banned words', () => {
    const { session, input } = f04();
    const t = all(buildReceipt(input(session))).toLowerCase();
    for (const w of ['accepted by a bank', 'settled', 'compliant', 'proof', 'deleted', 'dropped']) expect(t).not.toContain(w);
  });
});
