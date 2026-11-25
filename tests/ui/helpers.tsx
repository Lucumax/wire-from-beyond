// Shared helpers for UI tests.
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from '../../src/ui/App';
import { setMedia } from './setup';

export const INSTANT = '2026-11-02T09:00:00Z';

export function renderApp(opts: { dark?: boolean; reducedMotion?: boolean } = {}) {
  setMedia({ dark: opts.dark ?? true, reducedMotion: opts.reducedMotion ?? false });
  const user = userEvent.setup();
  const utils = render(<App instant={INSTANT} />);
  return { user, ...utils, screen };
}

/** Words that must not appear in the plain zone (U23). */
export const JARGON: readonly RegExp[] = [
  /TwnNm/, /Ctry/, /CdtTrfTxInf/, /GrpHdr/, /pacs\.008/i, /MT103/i, /UETR/, /\bBIC\b/, /BICFI/, /allowlist/i,
  /provenance/i, /absent-default/i, /[A-Za-z]+\/[A-Za-z@][A-Za-z]*\//,
  /:[0-9]{2}[A-Z]?:/, /core subset/i, /\bBEN\b/,
];

/** Visible text and accessible names inside every [data-zone="plain"] element. */
export function plainZoneText(container: HTMLElement): string {
  const parts: string[] = [];
  for (const el of container.querySelectorAll<HTMLElement>('[data-zone="plain"]')) {
    parts.push(el.textContent ?? '');
    for (const a of el.querySelectorAll<HTMLElement>('[aria-label],[title],[alt]')) {
      parts.push(a.getAttribute('aria-label') ?? '', a.getAttribute('title') ?? '', a.getAttribute('alt') ?? '');
    }
  }
  return parts.join('\n');
}

export function jargonIn(text: string): string[] {
  return JARGON.filter((r) => r.test(text)).map((r) => r.source);
}

/** Extra words that must not appear anywhere in the first view (everything above the "How this check was built" strip). */
export const FIRST_VIEW_JARGON: readonly RegExp[] = [
  ...JARGON,
  /property test/i, /fixtures?\b/i, /\.kiro/, /\.(?:ts|tsx|mjs|json|md)\b/, /spec requirement/i, /\bhook\b/i, /\bPR12\b/, /\bR37\b/, /HK1/, /docs\//, /scripts\//, /src\//,
];

/** Everything a person sees in the first view: the whole page except the strip, the footer, dialogs, the table view
 *  and the collapsed full-comparison table (which name paths on purpose and are not part of the first view). */
export function firstViewText(container: HTMLElement): string {
  const clone = container.cloneNode(true) as HTMLElement;
  for (const el of clone.querySelectorAll('.evidence-strip, .site-footer, dialog, #table-view, .all-values, svg, style, script')) el.remove();
  // A closed <details> shows only its summary (for example the refused screen's "Technical detail" toggle).
  for (const d of clone.querySelectorAll('details:not([open])')) for (const child of [...d.children]) if (child.tagName !== 'SUMMARY') child.remove();
  const parts = [clone.textContent ?? ''];
  for (const a of clone.querySelectorAll<HTMLElement>('[aria-label],[title],[alt]')) {
    parts.push(a.getAttribute('aria-label') ?? '', a.getAttribute('title') ?? '', a.getAttribute('alt') ?? '');
  }
  return parts.join('\n');
}

export function firstViewJargonIn(text: string): string[] {
  return FIRST_VIEW_JARGON.filter((r) => r.test(text)).map((r) => r.source);
}