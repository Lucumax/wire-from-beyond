// FNV-1a 64 over the canonical form; identity, not security. No node imports.
import type { OutputModel } from './types';

export function contentHash(model: OutputModel): string {
  const pairs = Object.keys(model)
    .sort()
    .map((k) => [k, model[k]]);
  const bytes = new TextEncoder().encode(JSON.stringify(pairs));
  const mask = 0xffffffffffffffffn;
  let h = 0xcbf29ce484222325n;
  for (const b of bytes) {
    h ^= BigInt(b);
    h = (h * 0x100000001b3n) & mask;
  }
  return h.toString(16).padStart(16, '0');
}
