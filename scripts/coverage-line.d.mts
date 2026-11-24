export interface VitestJsonReport {
  success?: boolean;
  testResults?: { name: string; assertionResults?: { title: string; status: string }[] }[];
}
export const ORACLES: Record<'F04' | 'F08' | 'F07', string[]>;
export function coverageLine(results: VitestJsonReport, propertyRuns: Record<string, Record<string, number>>): string;
export function readPropertyRuns(root: string): Record<string, Record<string, number>>;
