// Task 2g: the 11 slice paths (plus creditor TwnNm and Ctry when R12 derives them).
// Task 3 adds the remaining F04 paths.
import { readAddress } from './address';
import { readCcyAmount } from './money';
import { RULES } from './rules';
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

export function mapToModel(msg: ParsedMessage, instant: Instant): Translation {
  void instant; // used from task 3 (GrpHdr/CreDtTm)
  const model: Record<LeafPath, string> = {};
  const provenance: Provenance[] = [];

  const put = (path: LeafPath, value: string, p: Omit<Provenance, 'path' | 'value'>): void => {
    if (Object.prototype.hasOwnProperty.call(model, path)) throw new Error(`map: duplicate path ${path}`);
    model[path] = value;
    provenance.push({ path, value, ...p });
  };
  const derived = (rule: RuleName, from: string) => ({ class: 'derived' as const, rule, from });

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

  // Blocks 1 and 2 BICs.
  const sender = RULES['bic12-to-bic11'](msg.senderBic ?? '') ?? notTranslatable('sender BIC invalid');
  const receiver = RULES['bic12-to-bic11'](msg.receiverBic ?? '') ?? notTranslatable('receiver BIC invalid');
  put('CdtTrfTxInf/InstgAgt/FinInstnId/BICFI', sender, derived('bic12-to-bic11', `block 1 ${msg.senderBic}`));
  put('CdtTrfTxInf/InstdAgt/FinInstnId/BICFI', receiver, derived('bic12-to-bic11', `block 2 ${msg.receiverBic}`));

  // :59: creditor name and address.
  const f59 = field(msg, ':59:') ?? notTranslatable(':59: missing');
  const hasAccount = f59.lines[0]?.text.startsWith('/') ?? false;
  const nameIndex = hasAccount ? 1 : 0;
  const nameLine = f59.lines[nameIndex];
  if (nameLine) put('CdtTrfTxInf/Cdtr/Nm', nameLine.text, { class: 'copied', from: src(f59, nameIndex) });
  const addressLines = f59.lines.slice(nameIndex + 1);
  const addr = readAddress(addressLines.map((l) => l.text));
  if (addr.settled && addr.townName !== null && addr.country !== null) {
    const last = addressLines.length - 1;
    put('CdtTrfTxInf/Cdtr/PstlAdr/TwnNm', addr.townName, derived('last-line-town-country', src(f59, nameIndex + 1 + last)));
    put('CdtTrfTxInf/Cdtr/PstlAdr/Ctry', addr.country, derived('last-line-town-country', src(f59, nameIndex + 1 + last)));
  }
  addr.adrLines.forEach((text, i) => {
    put(`CdtTrfTxInf/Cdtr/PstlAdr/AdrLine[${i}]`, text, { class: 'copied', from: src(f59, nameIndex + 1 + i) });
  });

  return { model: Object.freeze(model), provenance: Object.freeze(provenance) };
}
