// Banned phrases and the two exact exceptions (docs/locked-strings.md). Shared copy of the list in tests/honesty.test.ts.
export const EXCEPTIONS = ['Not CBPR+ compliant, and not checked against the official XML schema.', 'evidence, not proof'];
export const BANNED = [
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