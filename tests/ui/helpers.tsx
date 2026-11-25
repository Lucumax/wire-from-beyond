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
