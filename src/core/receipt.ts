// Task 6. Repair receipt content (R26, R27). Plain text; the UI escapes with escapeXmlText.
import { contentHash } from './hash';
import { visibleStatus } from './status';
import { LS, TEXT } from './strings';
import type { ReceiptContent, ReceiptInput, ReceiptSection } from './types';

const ABSENT = '(absent)';

export function buildReceipt(input: ReceiptInput): ReceiptContent {
  const { parsed, receiverBefore, findings, confirmations, session } = input;
  const vis = visibleStatus(session);
  const sections: ReceiptSection[] = [];

  sections.push({
    title: 'Labels',
    lines: ['WORLD: SYNTHETIC', 'READER: RULE-BASED', 'RECEIVER: SIMULATED', LS.madeUpExample],
  });
  sections.push({ title: 'Limits', lines: [LS.limitsShort, LS.keptAddressLines] });

  const creditor: string[] = [];
  for (const f of parsed.fields) {
    if (f.tag !== ':59:') continue;
    for (const l of f.lines) creditor.push(`line ${l.lineNo}: ${l.text}`);
  }
  sections.push({ title: 'Creditor lines as sent', lines: creditor });

  const ret: string[] = [`Outcome: ${receiverBefore.outcome}`];
  if (receiverBefore.outcome === 'RETURNED') {
    ret.push(receiverBefore.reasonText);
    ret.push(`Failed: ${receiverBefore.failedPaths.join(', ')}`);
    ret.push(TEXT.receiverLabel);
  }
  sections.push({ title: 'Return as reported', lines: ret });

  const fl: string[] = [];
  for (const f of findings) {
    fl.push(`${f.item}: ${f.kind}`);
    fl.push(f.sourceLineNumber !== null && f.sourceText !== null ? `Source: line ${f.sourceLineNumber} "${f.sourceText}"` : 'Source: none');
    for (const t of f.text) fl.push(t);
    if (f.hint !== undefined) fl.push(f.hint);
  }
  sections.push({ title: 'Findings', lines: fl });

  const dec: string[] = [];
  for (const c of confirmations) {
    for (const path of Object.keys(c.values)) {
      const entry = path.endsWith('/TwnNm') && c.placeEntryId !== null ? ` (place list entry ${c.placeEntryId})` : '';
      dec.push(`${path} = ${c.values[path]}, set by a person${entry}`);
    }
    dec.push(`Confirmed at ${c.at}`);
  }
  sections.push({ title: 'Decisions', lines: dec });

  const nec = vis.nec;
  const changed: string[] = [];
  if (nec.kind === 'NOT_CHECKED') {
    changed.push(TEXT.notChecked);
  } else {
    for (const p of nec.changedPaths) changed.push(p);
    changed.push(`Compared: ${nec.compared}, changed: ${nec.changed}, unchanged: ${nec.unchanged}`);
  }
  sections.push({ title: 'Changed paths', lines: changed });

  const checks: string[] = [];
  if (nec.kind === 'PASS') {
    checks.push('Nothing-else-changed: pass');
  } else if (nec.kind === 'FAILED') {
    const o = nec.firstOffending;
    const at = o ? `${o.path}, before ${o.before ?? ABSENT}, after ${o.after ?? ABSENT}` : 'unknown path';
    checks.push(`Nothing-else-changed: FAILED at ${at}; compared ${nec.compared}, changed ${nec.changed}, unchanged ${nec.unchanged}`);
  } else {
    checks.push(`Nothing-else-changed: ${TEXT.notChecked}`);
  }
  const rc = vis.receiver;
  if (rc.kind === 'RESULT') {
    if (rc.result.outcome === 'ACCEPTED_BY_SIMULATED_CHECK') {
      checks.push(`Simulated receiver: passes this simulated check. ${LS.nothingIsSent}`);
    } else {
      checks.push(`Simulated receiver: ${LS.simulatedInstructionReturned}; still failing: ${rc.result.failedPaths.join(', ')}`);
    }
  } else if (rc.kind === 'SKIPPED') {
    checks.push(`Simulated receiver: ${rc.text}`);
  } else {
    checks.push(`Simulated receiver: ${TEXT.notChecked}`);
  }
  checks.push(`Output hash: ${contentHash(session.current)}`);
  if (nec.kind !== 'NOT_CHECKED' && session.checked !== null) checks.push(`Checked hash: ${session.checked.hash}`);
  sections.push({ title: 'Checks', lines: checks });

  const firstLine =
    input.townStatus === 'left unresolved'
      ? 'Town left unresolved: the simulated instruction is still returned.'
      : `Repair receipt: ${input.caseId}`;
  return { firstLine, sections };
}
