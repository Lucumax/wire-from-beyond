// The build output must reference nothing outside dist/ (wire-desk U36).
import { describe, expect, it } from 'vitest';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { checkDist, referencesIn } from '../scripts/check-dist.mjs';

function site(files: Record<string, string>) {
  const dir = mkdtempSync(join(tmpdir(), 'dist-'));
  for (const [name, text] of Object.entries(files)) {
    mkdirSync(join(dir, name, '..'), { recursive: true });
    writeFileSync(join(dir, name), text);
  }
  return dir;
}

describe('check-dist', () => {
  it('finds src, href and url() references', () => {
    expect(referencesIn('html', '<link href="/assets/a.css"><script src="./b.js"></script>')).toEqual(['/assets/a.css', './b.js']);
    expect(referencesIn('css', "a{background:url('/assets/p.webp')} b{background:url(data:x)}")).toEqual(['/assets/p.webp']);
    // A filter reference inside an inline SVG data URL is not a file.
    expect(referencesIn('css', "c{background:url(\"data:image/svg+xml,%3Crect filter='url(%23g)'/%3E\")}")).toEqual([]);
  });

  it('finds @import, srcset, and absolute URLs that scripts load', () => {
    expect(referencesIn('css', '@import url("https://fonts.example/a.css"); @import "./b.css";')).toEqual(['https://fonts.example/a.css', './b.css']);
    expect(referencesIn('html', '<img srcset="/assets/a.webp 1x, https://cdn.example/b.webp 2x">')).toEqual(['/assets/a.webp', 'https://cdn.example/b.webp']);
    expect(referencesIn('js', 'fetch("https://api.example/x");import("https://cdn.example/m.js");new Worker("//evil.example/w.js")')).toEqual([
      'https://api.example/x',
      'https://cdn.example/m.js',
      '//evil.example/w.js',
    ]);
    expect(referencesIn('js', 'const help="https://react.dev/errors/1";const a="/assets/x.webp"')).toEqual(['/assets/x.webp']);
  });
  it('passes a self-contained site', () => {
    const dir = site({
      'index.html': '<link rel="icon" href="/assets/seal.webp"><script type="module" src="/assets/app.js"></script>',
      'assets/app.js': 'const a="/assets/seal.webp";const help="https://react.dev/errors";',
      'assets/seal.webp': 'x',
    });
    expect(checkDist(dir).problems).toEqual([]);
    rmSync(dir, { recursive: true, force: true });
  });

  it('fails on an external font, a missing file and a path outside dist', () => {
    const dir = site({
      'index.html': '<link rel="stylesheet" href="https://fonts.googleapis.com/css2"><img src="/assets/none.png"><img src="../secret.png">',
    });
    const p = checkDist(dir).problems.join('\n');
    expect(p).toContain('external reference https://fonts.googleapis.com/css2');
    expect(p).toContain('missing file in dist/: /assets/none.png');
    expect(p).toContain('reference outside dist/: ../secret.png');
    rmSync(dir, { recursive: true, force: true });
  });
});
