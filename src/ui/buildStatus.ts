// Build-time K of 3 line. The file is written by scripts/build-status.mjs (prebuild) and is absent in tests.
const found = import.meta.glob<{ k: number }>('./generated/build-status.json', { eager: true, import: 'default' });

export function buildStatusLine(): string {
  const status = Object.values(found)[0];
  if (status && typeof status.k === 'number') return `Hand-written expected values: checked in the build, ${status.k} of 3 cases`;
  return 'Hand-written expected values: not checked in this build';
}