import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { buildFindings } from './findings';
import { RECEIVER_POLICY_V1, simulateReceiverCheck } from './receiver';
import type { ParsedMessage, SourceLine, Translation } from './types';

function msgWith(lines59: SourceLine[]): ParsedMessage {
  return {
    senderBic: 'GRVYUS30AXXX',
    messageType: '103',
    receiverBic: 'CRPTPTP0XXXX',
    uetr: null,
    fields: [{ tag: ':59:', lines: lines59 }],
    lines: lines59,
    parseErrors: [],
  };
}
const F04 = msgWith([
  { lineNo: 10, text: '/PT21999999990001234567890' },
  { lineNo: 11, text: 'ALBERTO DAS ALMAS' },
  { lineNo: 12, text: 'RUA DAS FLORES 12' },
  { lineNo: 13, text: '4000-001 PORTO' },
]);
const F08 = msgWith([
  { lineNo: 10, text: '987654321' },
  { lineNo: 11, text: 'ALBERTO DAS ALMAS' },
  { lineNo: 12, text: 'RUA DAS FLORES 12' },
]);
const translation: Translation = {
  model: { 'CdtTrfTxInf/Cdtr/Nm': 'ALBERTO DAS ALMAS' },
  provenance: [{ path: 'CdtTrfTxInf/Cdtr/Nm', value: 'ALBERTO DAS ALMAS', class: 'copied', from: ':59: line 11' }],
};
const returned = simulateReceiverCheck(translation.model, RECEIVER_POLICY_V1);

describe('buildFindings', () => {
  it('F04 town is IN_MESSAGE_NOT_IN_OWN_FIELD quoting line 13', () => {
    const f = buildFindings(F04, translation, returned);
    expect(f).toHaveLength(2);
    const town = f[0]!;
    expect(town.item).toBe('town');
    expect(town.kind).toBe('IN_MESSAGE_NOT_IN_OWN_FIELD');
    expect(town.sourceLineNumber).toBe(13);
    expect(town.sourceText).toBe('4000-001 PORTO');
    expect(town.candidateText).toBe('PORTO');
    const expected = JSON.parse(
      readFileSync('expected/returns/WFB-RETURN-01.expected_return_and_repair.json', 'utf8'),
    ) as { expectedFindings: Record<string, unknown>[] };
    const exp = expected.expectedFindings.find((e) => e.item === 'town')!;
    for (const k of ['item', 'kind', 'sourceLineNumber', 'sourceText', 'candidateText'] as const) {
      expect(town[k]).toEqual(exp[k]);
    }
  });

  it('country NEVER_SUPPLIED with PT hint, not preselected', () => {
    const before = JSON.stringify(translation);
    const f = buildFindings(F04, translation, returned);
    const c = f[1]!;
    expect(c.item).toBe('country');
    expect(c.kind).toBe('NEVER_SUPPLIED');
    expect(c.sourceLineNumber).toBeNull();
    expect(c.hint).toBe('The account number starts with PT: a hint, not a fact.');
    expect(JSON.stringify(translation)).toBe(before);
    expect(translation.model['CdtTrfTxInf/Cdtr/PstlAdr/Ctry']).toBeUndefined();
  });

  it('F08 street line gives NEVER_SUPPLIED with no candidate', () => {
    const f = buildFindings(F08, translation, returned);
    const town = f[0]!;
    expect(town.kind).toBe('NEVER_SUPPLIED');
    expect(town.sourceLineNumber).toBeNull();
    expect(town.sourceText).toBeNull();
    expect(town.candidateText).toBeNull();
    expect(f[1]!.hint).toBeUndefined();
  });

  it('accepted result gives no findings', () => {
    const ok = simulateReceiverCheck(
      { 'CdtTrfTxInf/Cdtr/PstlAdr/TwnNm': 'Porto', 'CdtTrfTxInf/Cdtr/PstlAdr/Ctry': 'PT' },
      RECEIVER_POLICY_V1,
    );
    expect(buildFindings(F04, translation, ok)).toEqual([]);
  });

  it('finding text never says deleted, dropped or lost', () => {
    for (const m of [F04, F08]) {
      const text = buildFindings(m, translation, returned)
        .flatMap((f) => f.text)
        .join(' ');
      expect(text).not.toMatch(/deleted|dropped|lost/i);
    }
  });
});
