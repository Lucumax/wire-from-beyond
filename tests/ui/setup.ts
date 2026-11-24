// UI test setup: jest-dom matchers, cleanup, and a matchMedia stub that tests can switch.
import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';

type MediaFlags = { dark: boolean; reducedMotion: boolean };
const flags: MediaFlags = { dark: true, reducedMotion: false };

/** Tests call this to choose the colour scheme and motion preference before rendering. */
export function setMedia(next: Partial<MediaFlags>): void {
  Object.assign(flags, next);
}

function matches(query: string): boolean {
  if (query.includes('prefers-color-scheme: dark')) return flags.dark;
  if (query.includes('prefers-color-scheme: light')) return !flags.dark;
  if (query.includes('prefers-reduced-motion: reduce')) return flags.reducedMotion;
  return false;
}

Object.defineProperty(window, 'matchMedia', {
  configurable: true,
  value: (query: string) => ({
    matches: matches(query),
    media: query,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  }),
});

// jsdom has no <dialog> methods.
if (!HTMLDialogElement.prototype.showModal) {
  HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) {
    this.setAttribute('open', '');
  };
  HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement) {
    this.removeAttribute('open');
  };
}

afterEach(() => {
  cleanup();
  flags.dark = true;
  flags.reducedMotion = false;
});
