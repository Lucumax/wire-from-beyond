// Types for scripts/build-status.mjs (used by tests/build-status.test.ts).
export function parseCoverageOutput(stdout: string): { k: number; line: string } | null;
export function readCoverageRun(run: {
  status: number | null;
  stdout?: string | null;
  error?: Error | null;
}): { ok: true; parsed: { k: number; line: string } } | { ok: false; reason: string };
