// Task 2g (11 slice paths), task 3 (all F04 paths). mapping.md is the reference.
import { readAddress } from './address';
import { readCcyAmount } from './money';
import { RULES } from './rules';
import { TEXT } from './strings';
import type { Instant, LeafPath, ParsedMessage, Provenance, RuleName, TagField, Translation } from './types';

/** Thrown when mapToModel is called on a message decideOutcome did not mark TRANSLATED. */
function notTranslatable(what: string): never {
  throw new Error(`map: ${what}; call decideOutcome first and map only TRANSLATED messages`);
}

function field(msg: ParsedMessage, tag: string): TagField | undefined {
  return msg.fields.find((f) => f.tag === tag);
}

function src(f: TagField, index = 0): string {
  const l = f.lines[index];
  return l ? `${f.tag} line ${l.lineNo} ${l.text}` : f.tag;
}

/** mapping.md "Constants (not in the MT103)". */
const CONSTANTS: readonly { path: LeafPath; value: string; from: string; note?: string }[] = [
  { path: 'GrpHdr/NbOfTxs', value: '1', from: 'mapping.md constants: GrpHdr/NbOfTxs = 1' },
  {
    path: 'GrpHdr/SttlmInf/SttlmMtd',
    value: 'INDA',
    from: 'mapping.md constants: GrpHdr/SttlmInf/SttlmMtd = INDA',
    note: 'assumption, flagged in mapping.md',
  },
  { path: 'CdtTrfTxInf/PmtId/EndToEndId', value: 'NOTPROVIDED', from: 'mapping.md constants: PmtId/EndToEndId = NOTPROVIDED' },
];

export function mapToModel(msg: ParsedMessage, instant: Instant): Translation {
  const model: Record<LeafPath, string> = {};
  const provenance: Provenance[] = [];

  const put = (path: LeafPath, value: string, p: Omit<Provenance, 'path' | 'value'>): void => {
    if (Object.prototype.hasOwnProperty.call(model, path)) throw new Error(`map: duplicate path ${path}`);
    model[path] = value;
    provenance.push({ path, value, ...p });
  };
  const derived = (rule: RuleName, from: string) => ({ class: 'derived' as const, rule, from });

  // :20: reference.
  const f20 = field(msg, ':20:') ?? notTranslatable(':20: missing');
  const ref = f20.lines[0]?.text ?? '';
  const msgId = RULES['msgid-from-20'](ref) ?? notTranslatable(':20: empty');
  put('GrpHdr/MsgId', msgId, derived('msgid-from-20', src(f20)));
  put('CdtTrfTxInf/PmtId/InstrId', ref, { class: 'copied', from: src(f20) });

  // Clock and constants.
  put('GrpHdr/CreDtTm', instant, { class: 'clock', from: `injected instant ${instant}` });
  for (const c of CONSTANTS) {
    put(c.path, c.value, c.note ? { class: 'constant', from: c.from, note: c.note } : { class: 'constant', from: c.from });
  }

  // Block 3 UETR.
  if (msg.uetr !== null) put('CdtTrfTxInf/PmtId/UETR', msg.uetr, { class: 'copied', from: `block 3 {121:} ${msg.uetr}` });

  // :32A: value date, currency, amount.
  const f32 = field(msg, ':32A:') ?? notTranslatable(':32A: missing');
  const v32 = f32.lines[0]?.text ?? '';
  const date = RULES['yymmdd-century'](v32.slice(0, 6)) ?? notTranslatable(':32A: date invalid');
  const ca32 = readCcyAmount(v32.slice(6)) ?? notTranslatable(':32A: currency or amount invalid');
  put('CdtTrfTxInf/IntrBkSttlmAmt', ca32.amount, derived('mt-decimal', src(f32)));
  put('CdtTrfTxInf/IntrBkSttlmAmt/@Ccy', ca32.ccy, { class: 'copied', from: src(f32) });
  put('CdtTrfTxInf/IntrBkSttlmDt', date, derived('yymmdd-century', src(f32)));

  // :33B: instructed amount.
  const f33 = field(msg, ':33B:');
  if (f33) {
    const ca33 = readCcyAmount(f33.lines[0]?.text ?? '') ?? notTranslatable(':33B: invalid');
    put('CdtTrfTxInf/InstdAmt', ca33.amount, derived('mt-decimal', src(f33)));
    put('CdtTrfTxInf/InstdAmt/@Ccy', ca33.ccy, { class: 'copied', from: src(f33) });
  }

  // :71A: charges.
  const f71 = field(msg, ':71A:') ?? notTranslatable(':71A: missing');
  const v71 = f71.lines[0]?.text ?? '';
  const shar = RULES['sha-to-shar'](v71);
  const debt = RULES['our-to-debt'](v71);
  if (shar !== null) put('CdtTrfTxInf/ChrgBr', shar, derived('sha-to-shar', src(f71)));
  else if (debt !== null) put('CdtTrfTxInf/ChrgBr', debt, derived('our-to-debt', src(f71)));
  else notTranslatable(':71A: not SHA or OUR');

  // Blocks 1 and 2 BICs.
  const sender = RULES['bic12-to-bic11'](msg.senderBic ?? '') ?? notTranslatable('sender BIC invalid');
  const receiver = RULES['bic12-to-bic11'](msg.receiverBic ?? '') ?? notTranslatable('receiver BIC invalid');
  put('CdtTrfTxInf/InstgAgt/FinInstnId/BICFI', sender, derived('bic12-to-bic11', `block 1 ${msg.senderBic}`));
  put('CdtTrfTxInf/InstdAgt/FinInstnId/BICFI', receiver, derived('bic12-to-bic11', `block 2 ${msg.receiverBic}`));

  // Parties: :50K: debtor, :59: creditor.
  party(msg, ':50K:', 'Dbtr', 'DbtrAcct', put);
  party(msg, ':59:', 'Cdtr', 'CdtrAcct', put);

  // :52A: debtor agent, :57A: creditor agent (R7).
  agent(msg, ':52A:', 'CdtTrfTxInf/DbtrAgt/FinInstnId/BICFI', sender, TEXT.defaultedToSendingBank, put);
  agent(msg, ':57A:', 'CdtTrfTxInf/CdtrAgt/FinInstnId/BICFI', receiver, TEXT.defaultedToReceivingBank, put);

  // :70: remittance information. Continuation lines are joined with one space (no fixture has more than one line).
  const f70 = field(msg, ':70:');
  if (f70) put('CdtTrfTxInf/RmtInf/Ustrd', f70.lines.map((l) => l.text).join(' '), { class: 'copied', from: src(f70) });

  return { model: Object.freeze(model), provenance: Object.freeze(provenance) };
}

type Put = (path: LeafPath, value: string, p: Omit<Provenance, 'path' | 'value'>) => void;

function party(msg: ParsedMessage, tag: string, element: 'Dbtr' | 'Cdtr', acctElement: 'DbtrAcct' | 'CdtrAcct', put: Put): void {
  const f = field(msg, tag) ?? notTranslatable(`${tag} missing`);
  const hasAccount = f.lines[0]?.text.startsWith('/') ?? false;
  const base = `CdtTrfTxInf/${element}`;

  if (hasAccount) {
    const account = RULES['account-iban-or-other']((f.lines[0]?.text ?? '').slice(1));
    if (account) {
      const path = account.kind === 'IBAN' ? `CdtTrfTxInf/${acctElement}/Id/IBAN` : `CdtTrfTxInf/${acctElement}/Id/Othr/Id`;
      put(path, account.id, { class: 'derived', rule: 'account-iban-or-other', from: src(f, 0) });
    }
  }

  const nameIndex = hasAccount ? 1 : 0;
  const nameLine = f.lines[nameIndex];
  if (nameLine) put(`${base}/Nm`, nameLine.text, { class: 'copied', from: src(f, nameIndex) });

  const addressLines = f.lines.slice(nameIndex + 1);
  const addr = readAddress(addressLines.map((l) => l.text));
  if (addr.settled && addr.townName !== null && addr.country !== null) {
    const lastIndex = nameIndex + addressLines.length;
    put(`${base}/PstlAdr/TwnNm`, addr.townName, { class: 'derived', rule: 'last-line-town-country', from: src(f, lastIndex) });
    put(`${base}/PstlAdr/Ctry`, addr.country, { class: 'derived', rule: 'last-line-town-country', from: src(f, lastIndex) });
  }
  addr.adrLines.forEach((text, i) => {
    put(`${base}/PstlAdr/AdrLine[${i}]`, text, { class: 'copied', from: src(f, nameIndex + 1 + i) });
  });
}

function agent(msg: ParsedMessage, tag: string, path: LeafPath, defaultBic: string, defaultNote: string, put: Put): void {
  const f = field(msg, tag);
  if (f) {
    const raw = f.lines[0]?.text ?? '';
    const bic = RULES['bic12-to-bic11'](raw) ?? notTranslatable(`${tag} BIC invalid`);
    // mapping.md: :52A: and :57A: are copied; only a 12-character address needs the derivation.
    if (bic === raw) put(path, bic, { class: 'copied', from: src(f) });
    else put(path, bic, { class: 'derived', rule: 'bic12-to-bic11', from: src(f) });
  } else {
    put(path, defaultBic, { class: 'absent-default', from: defaultBic, note: defaultNote });
  }
}
