import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { decideOutcome } from './outcome';
import { parseMt103 } from './parse';

const fixture = (n: string): string => readFileSync(resolve(import.meta.dirname, '../../fixtures/mt103', n), 'utf8');
const H = '{1:F01GRVYUS30AXXX0000000000}{2:I103CRPTPTP0XXXXN}{3:{121:abc}}{4:';
const msg = (...body: string[]) => [H, ...body, '-}'].join('\n');
const base = [':20:R', ':23B:CRED', ':32A:261105USD310,00', ':50K:/1', 'A', ':59:/2', 'B', ':71A:SHA'];
const run = (text: string) => decideOutcome(parseMt103(text));

describe('decideOutcome', () => {
  it('F04 is TRANSLATED', () => {
    expect(run(fixture('F04_address_no_country.txt'))).toEqual({ kind: 'TRANSLATED' });
  });
  it('F01 and F08 are TRANSLATED', () => {
    expect(run(fixture('F01_basic_sha.txt')).kind).toBe('TRANSLATED');
    expect(run(fixture('F08_address_never_supplied.txt')).kind).toBe('TRANSLATED');
  });
  it('F07 is REFUSED for BEN on line 16', () => {
    const o = run(fixture('F07_ben_without_71F.txt'));
    expect(o).toEqual({
      kind: 'REFUSED',
      limitation: { text: 'BEN needs :71F:, outside the core subset', tag: ':71A:', lineNo: 16 },
      nextAction: 'Choose another case',
    });
  });
  it('F06 is INVALID naming :32A:', () => {
    const o = run(fixture('F06_missing_32A.txt'));
    expect(o.kind).toBe('INVALID');
    if (o.kind === 'INVALID') {
      expect(o.limitation.text).toBe('Mandatory field :32A: is missing');
      expect(o.limitation.tag).toBe(':32A:');
      expect(o.nextAction).toBe('Choose another case');
    }
  });
  it(':59F: with no :59: is REFUSED, not INVALID', () => {
    const o = run(msg(':20:R', ':23B:CRED', ':32A:261105USD310,00', ':50K:/1', 'A', ':59F:/2', 'B', ':71A:SHA'));
    expect(o.kind).toBe('REFUSED');
    if (o.kind === 'REFUSED') expect(o.limitation.tag).toBe(':59F:');
  });
  it(':23B:SPAY is REFUSED', () => {
    const o = run(msg(':20:R', ':23B:SPAY', ...base.slice(2)));
    expect(o.kind).toBe('REFUSED');
    if (o.kind === 'REFUSED') expect(o.limitation).toMatchObject({ tag: ':23B:', lineNo: 3 });
  });
  it(':33B:EUR with :32A: USD is REFUSED', () => {
    const o = run(msg(...base.slice(0, 3), ':33B:EUR310,00', ...base.slice(3)));
    expect(o.kind).toBe('REFUSED');
    if (o.kind === 'REFUSED') {
      expect(o.limitation.text).toBe('A different instructed currency needs :36:, outside the core subset');
      expect(o.limitation).toMatchObject({ tag: ':33B:', lineNo: 5 });
    }
  });
  it('a :71A: other than SHA, OUR or BEN is REFUSED', () => {
    const o = run(msg(...base.slice(0, 7), ':71A:XXX'));
    expect(o.kind).toBe('REFUSED');
  });
  it('a non-103 type is INVALID', () => {
    const o = run(msg(...base).replace('I103', 'I202'));
    expect(o.kind).toBe('INVALID');
  });
  it('a parse error is INVALID and names its line', () => {
    const o = run(`${H}\nstray\n:20:R\n-}`);
    expect(o.kind).toBe('INVALID');
    if (o.kind === 'INVALID') expect(o.limitation.lineNo).toBe(2);
  });
  it('impossible :32A: date is INVALID', () => {
    const o = run(msg(':20:R', ':23B:CRED', ':32A:261305USD310,00', ...base.slice(3)));
    expect(o.kind).toBe('INVALID');
    if (o.kind === 'INVALID') expect(o.limitation).toMatchObject({ tag: ':32A:', lineNo: 4 });
  });
  it('invalid :32A: amount is INVALID', () => {
    const o = run(msg(':20:R', ':23B:CRED', ':32A:261105USD310.00', ...base.slice(3)));
    expect(o.kind).toBe('INVALID');
    if (o.kind === 'INVALID') expect(o.limitation).toMatchObject({ tag: ':32A:', lineNo: 4 });
  });});
