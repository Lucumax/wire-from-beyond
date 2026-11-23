// A5 fixture manifest (R29). Reads files with node:fs only; no production code.
import { describe, expect, it } from 'vitest';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const manifest = JSON.parse(readFileSync(resolve(root, 'tests/fixture-manifest.json'), 'utf8')) as {
  files: Record<string, string>;
};

export function sha256(path: string): string {
  return createHash('sha256').update(readFileSync(resolve(root, path))).digest('hex');
}

export function changedFiles(files: Record<string, string>, hash: (p: string) => string): string[] {
  return Object.entries(files)
    .filter(([path, expected]) => hash(path) !== expected)
    .map(([path]) => path);
}

describe('fixture manifest (A5)', () => {
  it('lists the 9 named files', () => {
    expect(Object.keys(manifest.files)).toHaveLength(9);
  });

  it('every named fixture and expected file matches its manifest hash', () => {
    expect(changedFiles(manifest.files, sha256)).toEqual([]);
  });

  it('names the file when one byte differs', () => {
    const [first] = Object.keys(manifest.files);
    const tampered = (p: string) => (p === first ? sha256(p).replace(/^./, (c) => (c === '0' ? '1' : '0')) : sha256(p));
    expect(changedFiles(manifest.files, tampered)).toEqual([first]);
  });
});
