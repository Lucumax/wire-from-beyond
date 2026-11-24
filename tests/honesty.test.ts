// Task 7.1: honesty items (R17, R18, R21, R42, R43, R44, R46).
// Banned phrases and the two exact exceptions come from docs/locked-strings.md (draft, pending Walter).
import { describe, expect, it } from 'vitest';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { runCase } from '../src/core/pipeline';
import { PLACES } from '../src/core/places';
import { buildReceipt } from '../src/core/receipt';
import { RECEIVER_POLICY_V1 } from '../src/core/receiver';
import { confirmRepair, proposeRepair } from '../src/core/repair';
import { editValue, runCheck, startSession } from '../src/core/status';
import { LS, TEXT, confirmBothLabel, confirmCountryOnlyLabel, hintText } from '../src/core/strings';
import type { CaseResult } from '../src/core/types';

const root = resolve(import.meta.dirname, '..');
const INSTANT = '2026-11-02T09:00:00Z';

const EXCEPTIONS = ['Not CBPR+ compliant, and not checked against the official XML schema.', 'evidence, not proof'];
const BANNED = [
  'every new field', 'no message can tell', 'retired', 'BEN to CRED', 'SEANCE-', 'deleted the town', 'dropped the town',
  'town was deleted', 'town was dropped', 'bounced because', 'accepted by the bank', '14 November', 'deadline', 'proves',
  'proof', 'the only way', 'first of its kind', 'RR03', 'BE04', 'schema-valid', 'schema-validated',
  'validated against the schema', 'money was sent', 'sent to Porto', 'a bank accepted', 'accepted by a bank',
  'Sign in with Google', 'compliant', 'Old-format payments still arrive', 'certified', 'production-ready', 'bank-grade',
  'used by banks', 'CBPR+ ready',
];

/** Remove the exact excepted texts first, then report every banned phrase found (case-insensitive). */
export function bannedIn(text: string): string[] {
  let t = text;
  for (const e of EXCEPTIONS) t = t.split(e).join('');
  const lower = t.toLowerCase();
  return BANNED.filter((b) => lower.includes(b.toLowerCase()));
}

const fixture = (n: string) => readFileSync(resolve(root, 'fixtures/mt103', n), 'utf8');
const cases: Record<string, CaseResult> = Object.fromEntries(
  ['F01_basic_sha.txt', 'F04_address_no_country.txt', 'F06_missing_32A.txt', 'F07_ben_without_71F.txt', 'F08_address_never_supplied.txt'].map(
    (n) => [n, runCase(fixture(n), INSTANT)],
  ),
);

/** Every string core can show: locked strings, texts, labels, limitations, findings, receipts. */
function publicCoreStrings(): string[] {
  const out: string[] = [...Object.values(LS).flat(), ...Object.values(TEXT)];
  out.push(hintText('PT'), confirmBothLabel('Porto', 'PT'), confirmCountryOnlyLabel('PT'));
  for (const r of Object.values(cases)) {
    if (r.outcome.kind !== 'TRANSLATED') out.push(r.outcome.limitation.text, r.outcome.nextAction);
    if (r.receiver?.outcome === 'RETURNED') out.push(r.receiver.reasonText, r.receiver.label);
    for (const f of r.findings) out.push(...f.text, f.hint ?? '');
  }
  // Receipts: F04 pass, F04 edited (Not checked), F04 failed (A9), F08 country only.
  const f04 = cases['F04_address_no_country.txt'] as CaseResult;
  const p = proposeRepair(f04.translation!, f04.findings, { country: 'PT', placeEntryId: 'pt-porto' }, PLACES);
  const c = confirmRepair(f04.translation!, p, PLACES, INSTANT);
  const checked = runCheck(startSession(f04.translation!.model, c.translation.model), RECEIVER_POLICY_V1);
  const edited = editValue(checked, 'CdtTrfTxInf/IntrBkSttlmAmt', '3100.00');
  const sessions = [checked, edited, runCheck(edited, RECEIVER_POLICY_V1)];
  for (const session of sessions) {
    const r = buildReceipt({
      caseId: 'WFB-RETURN-01', parsed: f04.parsed, receiverBefore: f04.receiver!, findings: f04.findings,
      confirmations: [c.record], session, townStatus: 'resolved',
    });
    out.push(r.firstLine, ...r.sections.flatMap((s) => [s.title, ...s.lines]));
  }
  const f08 = cases['F08_address_never_supplied.txt'] as CaseResult;
  const p8 = proposeRepair(f08.translation!, f08.findings, { country: 'PT', placeEntryId: null }, PLACES);
  const c8 = confirmRepair(f08.translation!, p8, PLACES, INSTANT);
  const r8 = buildReceipt({
    caseId: 'WFB-ABSENT-01', parsed: f08.parsed, receiverBefore: f08.receiver!, findings: f08.findings, confirmations: [c8.record],
    session: runCheck(startSession(f08.translation!.model, c8.translation.model), RECEIVER_POLICY_V1), townStatus: 'left unresolved',
  });
  out.push(r8.firstLine, ...r8.sections.flatMap((s) => [s.title, ...s.lines]));
  return out;
}

/** Repo text that counts as public: README.md and docs/*.md, except the locked-strings list itself. */
function publicTextFiles(): string[] {
  const files = readdirSync(resolve(root, 'docs'))
    .filter((n) => n.endsWith('.md') && n !== 'locked-strings.md')
    .map((n) => join('docs', n));
  if (existsSync(resolve(root, 'README.md'))) files.push('README.md');
  return files;
}

function walk(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(join(dir, e.name)) : e.name.endsWith('.ts') && !e.name.includes('.test.') ? [join(dir, e.name)] : [],
  );
}
const coreFiles = walk(resolve(root, 'src/core'));

describe('honesty', () => {
  it('the banned-phrase check finds a planted phrase and honours the exact exceptions', () => {
    expect(bannedIn('The output is schema-valid.')).toEqual(['schema-valid']);
    expect(bannedIn(EXCEPTIONS.join(' '))).toEqual([]);
    expect(bannedIn('This is compliant.')).toEqual(['compliant']);
    expect(bannedIn('evidence, not proof. And proof.')).toEqual(['proof']);
  });

  it('no banned phrase in public core strings or receipts', () => {
    const hits = publicCoreStrings().flatMap((s) => bannedIn(s).map((b) => `${b} in "${s}"`));
    expect(hits).toEqual([]);
  });

  it('no banned phrase in public strings, README or docs', () => {
    const hits = publicTextFiles().flatMap((f) => bannedIn(readFileSync(resolve(root, f), 'utf8')).map((b) => `${b} in ${f}`));
    expect(hits).toEqual([]);
  });

  it('no network import in src/core (R17)', () => {
    const hits = coreFiles.filter((f) => /\bfetch\(|XMLHttpRequest|WebSocket|from 'node:|from "node:|require\(|https?:\/\//.test(readFileSync(f, 'utf8')));
    expect(hits).toEqual([]);
  });

  it('no Number() or parseFloat on amounts in src/core (R4)', () => {
    // Integer parses that are not amounts: date parts in money.ts readDate, element index in xml.ts.
    const allowed = new Set(['money.ts:Number.parseInt(yy, 10)', 'money.ts:Number.parseInt(mm, 10)', 'money.ts:Number.parseInt(dd, 10)', 'xml.ts:Number(m[2])']);
    const hits: string[] = [];
    for (const f of coreFiles) {
      const name = f.split(/[\\/]/).pop() as string;
      for (const m of readFileSync(f, 'utf8').matchAll(/parseFloat\([^)]*\)|toFixed\([^)]*\)|Number(?:\.parse(?:Int|Float))?\([^)]*\)/g)) {
        if (!allowed.has(`${name}:${m[0]}`)) hits.push(`${name}: ${m[0]}`);
      }
    }
    expect(hits).toEqual([]);
  });

  it('instruction, not outcome (R21) and the quiet line (R18)', () => {
    expect(LS.instructionNotOutcome).toBe('This message instructed a payment. It does not show that the payment was made.');
    expect(LS.quietLine).toBe('Made-up example \u00b7 Simulated receiver \u00b7 Nothing is sent.');
    for (const s of publicCoreStrings()) expect(s.toLowerCase(), s).not.toMatch(/\b(was paid|has been paid|money was sent|settled)\b/);
  });

  it('returned glossary is LS-20 (R46) and no return reason code is shown (R32)', () => {
    expect(LS.returnedGlossary).toContain('"returned" means the simulated receiving bank sent the simulated instruction back');
    for (const r of Object.values(cases)) if (r.receiver?.outcome === 'RETURNED') expect(r.receiver.reasonCode).toBeNull();
  });
});
