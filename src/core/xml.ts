// STUB (task 1.3). Signatures are frozen; bodies are filled in by the task named below.
// Task 2f (slice paths), task 3 (every path).
import type { OutputModel } from './types';

/** Element order per parent element name, from mapping.md. */
export const SCHEMA_ORDER: Readonly<Record<string, readonly string[]>> = Object.freeze({});

export function escapeXmlText(s: string): string {
  void s;
  throw new Error('not implemented');
}

export function writeXml(model: OutputModel): string {
  void model;
  throw new Error('not implemented');
}
