export function referencesIn(kind: 'html' | 'css' | 'js', text: string): string[];
export function problemFor(ref: string, fromDir: string, distDir: string): string | null;
export function checkDist(distDir: string): { files: number; refs: number; problems: string[] };
