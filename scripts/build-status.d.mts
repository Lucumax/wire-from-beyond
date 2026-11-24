// Types for scripts/build-status.mjs (used by tests/build-status.test.ts).
export function parseCoverageOutput(stdout: string): { k: number; line: string } | null;
