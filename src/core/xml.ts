// Task 2f: escaping writer and schema-ordered XML output for the flat output model.
import type { OutputModel } from './types';

const NAMESPACE = 'urn:iso:std:iso:20022:tech:xsd:pacs.008.001.08';

/**
 * Element order per parent element name, from mapping.md.
 * A leaf element (one with a string value) needs no entry.
 * PstlAdr order is [VERIFY against the XSD].
 */
export const SCHEMA_ORDER: Readonly<Record<string, readonly string[]>> = Object.freeze({
  Document: Object.freeze(['FIToFICstmrCdtTrf']),
  FIToFICstmrCdtTrf: Object.freeze(['GrpHdr', 'CdtTrfTxInf']),
  GrpHdr: Object.freeze(['MsgId', 'CreDtTm', 'NbOfTxs', 'SttlmInf']),
  SttlmInf: Object.freeze(['SttlmMtd']),
  CdtTrfTxInf: Object.freeze([
    'PmtId', 'IntrBkSttlmAmt', 'IntrBkSttlmDt', 'InstdAmt', 'ChrgBr', 'InstgAgt', 'InstdAgt',
    'Dbtr', 'DbtrAcct', 'DbtrAgt', 'CdtrAgt', 'Cdtr', 'CdtrAcct', 'RmtInf',
  ]),
  PmtId: Object.freeze(['InstrId', 'EndToEndId', 'UETR']),
  InstgAgt: Object.freeze(['FinInstnId']),
  InstdAgt: Object.freeze(['FinInstnId']),
  DbtrAgt: Object.freeze(['FinInstnId']),
  CdtrAgt: Object.freeze(['FinInstnId']),
  FinInstnId: Object.freeze(['BICFI']),
  Dbtr: Object.freeze(['Nm', 'PstlAdr']),
  Cdtr: Object.freeze(['Nm', 'PstlAdr']),
  PstlAdr: Object.freeze(['TwnNm', 'Ctry', 'AdrLine']), // [VERIFY against the XSD]
  DbtrAcct: Object.freeze(['Id']),
  CdtrAcct: Object.freeze(['Id']),
  Id: Object.freeze(['IBAN', 'Othr']),
  Othr: Object.freeze(['Id']),
  RmtInf: Object.freeze(['Ustrd']),
});

/** XML 1.0 forbids these characters even as escapes; each becomes the replacement character U+FFFD so the text stays well-formed and the loss is visible. */
const NOT_XML = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g;

export function escapeXmlText(s: string): string {
  return s
    .replace(NOT_XML, '\uFFFD')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

interface Node {
  name: string;
  index: number;
  text: string | null;
  attrs: Map<string, string>;
  children: Map<string, Node>; // keyed by the path segment, e.g. "AdrLine[1]"
}

function newNode(name: string, index: number): Node {
  return { name, index, text: null, attrs: new Map(), children: new Map() };
}

function parseSegment(seg: string): { name: string; index: number } {
  const m = /^(.*)\[(\d+)\]$/.exec(seg);
  return m ? { name: m[1] ?? seg, index: Number(m[2]) } : { name: seg, index: 0 };
}

function sortedChildren(parent: Node): Node[] {
  const order = SCHEMA_ORDER[parent.name];
  const kids = [...parent.children.values()];
  const pos = (n: Node): number => {
    const p = order ? order.indexOf(n.name) : -1;
    if (p < 0) throw new Error(`xml: no schema order for <${parent.name}>/<${n.name}>`);
    return p;
  };
  return kids
    .map((n) => ({ n, p: pos(n) }))
    .sort((a, b) => a.p - b.p || a.n.index - b.n.index)
    .map((x) => x.n);
}

function writeNode(node: Node, depth: number, out: string[]): void {
  const pad = '  '.repeat(depth);
  let open = `${pad}<${node.name}`;
  for (const [k, v] of node.attrs) open += ` ${k}="${escapeXmlText(v)}"`;
  if (node.children.size === 0) {
    out.push(`${open}>${escapeXmlText(node.text ?? '')}</${node.name}>`);
    return;
  }
  out.push(`${open}>`);
  for (const child of sortedChildren(node)) writeNode(child, depth + 1, out);
  out.push(`${pad}</${node.name}>`);
}

export function writeXml(model: OutputModel): string {
  const root = newNode('FIToFICstmrCdtTrf', 0);
  for (const path of Object.keys(model)) {
    const segs = path.split('/');
    let attr: string | null = null;
    const last = segs[segs.length - 1] ?? '';
    if (last.startsWith('@')) {
      attr = last.slice(1);
      segs.pop();
    }
    let cur = root;
    for (const seg of segs) {
      let next = cur.children.get(seg);
      if (!next) {
        const { name, index } = parseSegment(seg);
        next = newNode(name, index);
        cur.children.set(seg, next);
      }
      cur = next;
    }
    const value = model[path] ?? '';
    if (attr !== null) cur.attrs.set(attr, value);
    else cur.text = value;
  }
  const out: string[] = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    `<Document xmlns="${NAMESPACE}">`,
  ];
  // Validate the Document level order entry exists, then write the tree one level down.
  if (!SCHEMA_ORDER.Document?.includes(root.name)) {
    throw new Error(`xml: no schema order for <Document>/<${root.name}>`);
  }
  writeNode(root, 1, out);
  out.push('</Document>');
  return out.join('\n') + '\n';
}
