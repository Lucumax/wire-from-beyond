import { TEXT } from './strings';
import type { Limitation, Outcome, ParsedMessage, TagField } from './types';

const CORE_TAGS = new Set([':20:', ':23B:', ':32A:', ':33B:', ':50K:', ':52A:', ':57A:', ':59:', ':70:', ':71A:']);

const MANDATORY: { label: string; tags: readonly string[] }[] = [
  { label: ':20:', tags: [':20:'] },
  { label: ':23B:', tags: [':23B:'] },
  { label: ':32A:', tags: [':32A:'] },
  { label: ':50a:', tags: [':50A:', ':50F:', ':50K:'] },
  { label: ':59a:', tags: [':59:', ':59A:', ':59F:'] },
  { label: ':71A:', tags: [':71A:'] },
];

function stop(kind: 'INVALID' | 'REFUSED', limitation: Limitation): Outcome {
  return { kind, limitation, nextAction: TEXT.chooseAnotherCase };
}

function value(f: TagField): string {
  return f.lines[0]?.text ?? '';
}

function lineOf(f: TagField): number {
  return f.lines[0]?.lineNo ?? 0;
}

/** Decide INVALID, REFUSED or TRANSLATED. Date and amount validity are checked elsewhere (task 4). */
export function decideOutcome(msg: ParsedMessage): Outcome {
  // Step 1: INVALID.
  const firstError = msg.parseErrors[0];
  if (firstError) {
    return stop('INVALID', {
      text: `Line ${firstError.lineNo} could not be read: ${firstError.message}`,
      tag: null,
      lineNo: firstError.lineNo,
    });
  }
  if (msg.messageType !== '103') {
    return stop('INVALID', {
      text: `Message type ${msg.messageType ?? '(none)'} is not 103`,
      tag: null,
      lineNo: 1,
    });
  }
  for (const m of MANDATORY) {
    if (!msg.fields.some((f) => m.tags.includes(f.tag))) {
      return stop('INVALID', { text: `Mandatory field ${m.label} is missing`, tag: m.label, lineNo: null });
    }
  }

  const find = (tag: string): TagField | undefined => msg.fields.find((f) => f.tag === tag);

  // Step 2: REFUSED, first hit in order.
  const f23 = find(':23B:');
  if (f23 && value(f23) !== 'CRED') {
    return stop('REFUSED', {
      text: `Field :23B: is ${value(f23)}; only CRED is in the core subset`,
      tag: ':23B:',
      lineNo: lineOf(f23),
    });
  }
  for (const f of msg.fields) {
    if (!CORE_TAGS.has(f.tag)) {
      return stop('REFUSED', {
        text: `Tag ${f.tag} is outside the core subset`,
        tag: f.tag,
        lineNo: lineOf(f),
      });
    }
  }
  const f33 = find(':33B:');
  const f32 = find(':32A:');
  if (f33 && f32 && value(f33).slice(0, 3) !== value(f32).slice(6, 9)) {
    return stop('REFUSED', {
      text: 'A different instructed currency needs :36:, outside the core subset',
      tag: ':33B:',
      lineNo: lineOf(f33),
    });
  }
  const f71 = find(':71A:');
  if (f71) {
    const v = value(f71);
    if (v === 'BEN') {
      return stop('REFUSED', { text: TEXT.benLimitation, tag: ':71A:', lineNo: lineOf(f71) });
    }
    if (v !== 'SHA' && v !== 'OUR') {
      return stop('REFUSED', {
        text: `Charges code ${v} in :71A: is outside the core subset`,
        tag: ':71A:',
        lineNo: lineOf(f71),
      });
    }
  }
  return { kind: 'TRANSLATED' };
}
