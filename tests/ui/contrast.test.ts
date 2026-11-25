// U8.2: WCAG AA contrast of the text and border pairs the UI uses, in both themes, read from tokens.css.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const css = readFileSync(resolve(import.meta.dirname, '../../src/ui/styles/tokens.css'), 'utf8');

function block(selector: string): Record<string, string> {
  const start = css.indexOf(selector);
  const body = css.slice(css.indexOf('{', start) + 1, css.indexOf('}', start));
  const out: Record<string, string> = {};
  for (const m of body.matchAll(/--([a-z0-9-]+):\s*([^;]+);/g)) out[m[1] as string] = (m[2] as string).trim();
  return out;
}

const light = block(':root {');
const dark = { ...light, ...block(":root[data-theme='dark']") };

function rgb(hex: string): [number, number, number] {
  const h = hex.replace('#', '');
  return [0, 2, 4].map((i) => Number.parseInt(h.slice(i, i + 2), 16)) as [number, number, number];
}
function lum(hex: string): number {
  const [r, g, b] = rgb(hex).map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
export function ratio(a: string, b: string): number {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p) as [number, number];
  return (x + 0.05) / (y + 0.05);
}

/** [foreground token or hex, background token or hex, minimum]. 4.5 normal text, 3 large text and UI borders. */
const PAIRS: [string, string, number][] = [
  ['ink', 'surface', 4.5],
  ['muted', 'surface', 4.5],
  ['brass', 'surface', 4.5],
  ['link', 'surface', 4.5],
  ['ink', 'desk-base', 4.5],
  ['muted', 'desk-base', 4.5],
  ['link', 'desk-base', 4.5],
  ['cold-label', 'surface', 4.5],
  ['echo', 'surface', 4.5],
  ['pass', 'surface', 4.5],
  ['fail', 'fail-bg', 4.5],
  ['cold-line', 'surface', 3],
  ['panel-line', 'surface', 3],
  ['focus', 'surface', 3],
  ['focus', 'desk-base', 3],
  // paper is the same in both themes
  ['paper-ink', 'paper', 4.5],
  ['paper-muted', 'paper', 4.5],
  ['chip-ink', 'chip-bg', 4.5],
  ['#4a2118', 'paper', 4.5], // the reason text on the card
  ['#2a1a0c', '#cfa456', 4.5], // primary button text on its darkest gold
  ['#2a1a0c', 'paper', 4.5], // Revert (secondary button) text on parchment
  ['#6b4a1f', 'paper', 3], // button borders on parchment
  ['paper-ink', 'highlight', 4.5], // the highlighted source line
];

const val = (theme: Record<string, string>, t: string) => (t.startsWith('#') ? t : (theme[t] as string));

describe('contrast', () => {
  it.each([
    ['light', light],
    ['dark', dark],
  ] as const)('every text pair meets AA in both themes: %s', (_name, theme) => {
    const low: string[] = [];
    for (const [fg, bg, min] of PAIRS) {
      const a = val(theme, fg);
      const b = val(theme, bg);
      expect(a, fg).toMatch(/^#[0-9a-f]{6}$/i);
      expect(b, bg).toMatch(/^#[0-9a-f]{6}$/i);
      const r = ratio(a, b);
      if (r < min) low.push(`${fg} on ${bg}: ${r.toFixed(2)} < ${min}`);
    }
    expect(low).toEqual([]);
  });

  it('the ratio function matches the WCAG reference values', () => {
    expect(ratio('#000000', '#ffffff')).toBeCloseTo(21, 1);
    expect(ratio('#777777', '#ffffff')).toBeCloseTo(4.48, 1);
  });
});
