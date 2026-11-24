import { describe, expect, it } from 'vitest';
import { checkNothingElseChanged } from './preservation';

const AL = ['CdtTrfTxInf/Cdtr/PstlAdr/TwnNm', 'CdtTrfTxInf/Cdtr/PstlAdr/Ctry'];
const TWN = AL[0]!;
const CTRY = AL[1]!;

function base27(): Record<string, string> {
  const m: Record<string, string> = {};
  for (let i = 0; i < 27; i++) m[`P/leaf${String(i).padStart(2, '0')}`] = `v${i}`;
  return m;
}

describe('preservation', () => {
  it('union denominator', () => {
    const r = checkNothingElseChanged({ a: '1', b: '2' }, { b: '2', c: '3' }, ['a', 'c']);
    expect(r.compared).toBe(3);
    expect(r.unchanged).toBe(1);
  });
  it('added path counts as changed', () => {
    const r = checkNothingElseChanged({ a: '1' }, { a: '1', b: '' }, []);
    expect(r.changedPaths).toEqual(['b']);
    expect(r.firstOffending).toEqual({ path: 'b', before: null, after: '' });
  });
  it('deleted path counts as changed', () => {
    const r = checkNothingElseChanged({ a: '1', b: '2' }, { a: '1' }, []);
    expect(r.changedPaths).toEqual(['b']);
    expect(r.firstOffending).toEqual({ path: 'b', before: '2', after: null });
  });
  it('fails naming first offending path with both values', () => {
    const r = checkNothingElseChanged({ z: '1', b: 'x', a: 'y' }, { z: '2', b: 'w', a: 'y' }, []);
    expect(r.pass).toBe(false);
    expect(r.changedPaths).toEqual(['b', 'z']);
    expect(r.firstOffending).toEqual({ path: 'b', before: 'x', after: 'w' });
  });
  it('passes when only allowlisted paths change', () => {
    const r = checkNothingElseChanged({ a: '1', [TWN]: 'x' }, { a: '1', [TWN]: 'y', [CTRY]: 'PT' }, AL);
    expect(r.pass).toBe(true);
    expect(r.firstOffending).toBeNull();
    expect(r.changedPaths).toEqual([CTRY, TWN]);
  });
  it('F04-shaped counts 29, 2, 27', () => {
    const before = base27();
    const after = { ...before, [TWN]: 'Porto', [CTRY]: 'PT' };
    const r = checkNothingElseChanged(before, after, AL);
    expect([r.compared, r.changed, r.unchanged]).toEqual([29, 2, 27]);
    expect(r.pass).toBe(true);
  });
  it('A9-shaped amount edit gives 29, 3, 26 and names CdtTrfTxInf/IntrBkSttlmAmt with 310.00 and 3100.00', () => {
    const before = { ...base27(), 'CdtTrfTxInf/IntrBkSttlmAmt': '310.00' };
    delete (before as Record<string, string>)['P/leaf00'];
    const after = { ...before, 'CdtTrfTxInf/IntrBkSttlmAmt': '3100.00', [TWN]: 'Porto', [CTRY]: 'PT' };
    const r = checkNothingElseChanged(before, after, AL);
    expect([r.compared, r.changed, r.unchanged]).toEqual([29, 3, 26]);
    expect(r.pass).toBe(false);
    expect(r.firstOffending).toEqual({
      path: 'CdtTrfTxInf/IntrBkSttlmAmt',
      before: '310.00',
      after: '3100.00',
    });
  });
});
