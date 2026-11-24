// R38a: F04 XML read-back with a test-only XML parser (@xmldom/xmldom). Not schema validation.
import { describe, expect, it } from 'vitest';
import { DOMParser, type Element } from '@xmldom/xmldom';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { runCase } from '../../src/core/pipeline';
import { PLACES } from '../../src/core/places';
import { confirmRepair, proposeRepair } from '../../src/core/repair';
import { writeXml } from '../../src/core/xml';

const root = resolve(import.meta.dirname, '../..');
const INSTANT = '2026-11-02T09:00:00Z';
const expected = JSON.parse(readFileSync(resolve(root, 'expected/returns/WFB-RETURN-01.expected_return_and_repair.json'), 'utf8'));
const want: Record<string, string> = { ...expected.expectedAfterRepair.unchangedValues, ...expected.expectedAfterRepair.changedPaths };

const result = runCase(readFileSync(resolve(root, 'fixtures/mt103/F04_address_no_country.txt'), 'utf8'), INSTANT);
const proposal = proposeRepair(result.translation!, result.findings, { country: 'PT', placeEntryId: 'pt-porto' }, PLACES);
const repaired = confirmRepair(result.translation!, proposal, PLACES, INSTANT).translation.model;
const xml = writeXml(repaired);
const doc = new DOMParser().parseFromString(xml, 'text/xml');

function children(e: Element): Element[] {
  const out: Element[] = [];
  for (let n = e.firstChild; n; n = n.nextSibling) if (n.nodeType === 1) out.push(n as Element);
  return out;
}

/** Leaf paths read back from the DOM, using the same path model as the expected file. */
function readBack(): Record<string, string> {
  const out: Record<string, string> = {};
  const fi = children(doc.documentElement as unknown as Element)[0] as Element;
  const walk = (e: Element, path: string) => {
    for (let i = 0; i < e.attributes.length; i++) {
      const a = e.attributes.item(i)!;
      if (a.name !== 'xmlns') out[`${path}/@${a.name}`] = a.value;
    }
    const kids = children(e);
    if (kids.length === 0) {
      out[path] = e.textContent ?? '';
      return;
    }
    const seen: Record<string, number> = {};
    const counts: Record<string, number> = {};
    for (const k of kids) counts[k.tagName] = (counts[k.tagName] ?? 0) + 1;
    for (const k of kids) {
      const i = seen[k.tagName] ?? 0;
      seen[k.tagName] = i + 1;
      const seg = (counts[k.tagName] as number) > 1 || k.tagName === 'AdrLine' ? `${k.tagName}[${i}]` : k.tagName;
      walk(k, `${path}/${seg}`);
    }
  };
  for (const top of children(fi)) walk(top, top.tagName);
  return out;
}

describe('F04 XML read-back (R38a)', () => {
  it('parses as XML with the pacs.008.001.08 namespace', () => {
    expect(doc.documentElement?.tagName).toBe('Document');
    expect(doc.documentElement?.getAttribute('xmlns')).toBe('urn:iso:std:iso:20022:tech:xsd:pacs.008.001.08');
  });

  it('read-back values equal the expected map', () => {
    expect(readBack()).toEqual(want);
  });

  it('AdrLine order RUA DAS FLORES 12 then 4000-001 PORTO', () => {
    const cdtr = doc.getElementsByTagName('Cdtr')[0] as Element;
    const pstl = children(cdtr).find((e) => e.tagName === 'PstlAdr') as Element;
    const lines = children(pstl).filter((e) => e.tagName === 'AdrLine').map((e) => e.textContent);
    expect(lines).toEqual(['RUA DAS FLORES 12', '4000-001 PORTO']);
  });

  it('TwnNm and Ctry before the first AdrLine', () => {
    const cdtr = doc.getElementsByTagName('Cdtr')[0] as Element;
    const pstl = children(cdtr).find((e) => e.tagName === 'PstlAdr') as Element;
    expect(children(pstl).map((e) => e.tagName)).toEqual(['TwnNm', 'Ctry', 'AdrLine', 'AdrLine']);
  });
});
