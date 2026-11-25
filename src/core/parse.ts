import type { ParsedMessage, SourceLine, TagField } from './types';

const TAG_LINE = /^:([0-9]{2}[A-Z]?):(.*)$/;

/** Parse an MT103 text into blocks 1 to 3 and the block 4 fields. Never throws. */
export function parseMt103(text: string): ParsedMessage {
  const raw = String(text ?? '').split('\n').map((l) => (l.endsWith('\r') ? l.slice(0, -1) : l));
  if (raw.length > 0 && raw[raw.length - 1] === '') raw.pop();
  const lines: SourceLine[] = raw.map((t, i) => ({ lineNo: i + 1, text: t }));

  const msg: ParsedMessage = {
    senderBic: null,
    messageType: null,
    receiverBic: null,
    uetr: null,
    fields: [],
    lines,
    parseErrors: [],
  };
  const err = (lineNo: number, message: string): void => {
    msg.parseErrors.push({ lineNo, message });
  };

  // Control characters cannot be written into XML and are not MT characters: the message is not readable (R29, R19).
  for (const l of lines) {
    if (/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/.test(l.text)) err(l.lineNo, 'The line holds a character that cannot be read');
  }

  if (lines.length === 0) {
    err(1, 'The message is empty');
    return msg;
  }

  // Line 1: blocks 1 to 3 and "{4:".
  const first = lines[0]!.text;
  const b1 = /\{1:F01([A-Z0-9]{12})[^}]*\}/.exec(first);
  const b2 = /\{2:I([0-9]{3})([A-Z0-9]{12})[A-Z]?\}/.exec(first);
  const b3 = /\{3:\{121:([^}]*)\}\}/.exec(first);
  if (b1) msg.senderBic = b1[1]!;
  else err(1, 'Block 1 is missing or unreadable');
  if (b2) {
    msg.messageType = b2[1]!;
    msg.receiverBic = b2[2]!;
  } else err(1, 'Block 2 is missing or unreadable');
  if (b3) msg.uetr = b3[1]!;
  if (!first.endsWith('{4:')) err(1, 'Block 4 does not open at the end of line 1');

  let current: TagField | null = null;
  let ended = false;
  for (let i = 1; i < lines.length; i++) {
    const { lineNo, text: t } = lines[i]!;
    if (ended) {
      if (t !== '') err(lineNo, 'Text after the end of block 4');
      continue;
    }
    if (t === '-}') {
      ended = true;
      current = null;
      continue;
    }
    const m = TAG_LINE.exec(t);
    if (m) {
      current = { tag: `:${m[1]}:`, lines: [{ lineNo, text: m[2]! }] };
      msg.fields.push(current);
    } else if (current) {
      current.lines.push({ lineNo, text: t });
    } else {
      err(lineNo, 'A line with no field tag before it');
    }
  }
  return msg;
}
