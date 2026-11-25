// Build-time K of 3 line. The file is written by scripts/build-status.mjs (prebuild) and is absent in a plain dev checkout.
const found = import.meta.glob<{ k: number }>('./generated/build-status.json', { eager: true, import: 'default' });

/** Pure: the line for a given build status (or none). */
export function formatBuildStatus(status: { k: number } | undefined): string {
  if (status && Number.isInteger(status.k) && status.k >= 0 && status.k <= 3) {
    return `Hand-written expected values: checked in the build, ${status.k} of 3 cases`;
  }
  return 'Hand-written expected values: not checked in this build';
}

export function buildStatusLine(): string {
  return formatBuildStatus(Object.values(found)[0]);
}
