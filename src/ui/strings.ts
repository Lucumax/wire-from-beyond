// UI-only wording. Locked strings are quoted from docs/locked-strings.md (all DRAFT pending Walter's approval).
// Core wording (LS-01, LS-14, LS-15, LS-17, LS-19, LS-20, LS-21, ...) comes from src/core/strings.ts.

export const UI = {
  productName: 'Wire from Beyond',
  /** LS-12. */
  subtitle: 'Repair a returned payment instruction, and check that nothing else changed.',
  reviewAddress: 'Review address',
  reviewNote: 'The simulated receiver needs the beneficiary\u2019s town and country in their own fields.',
  oldMessage: 'Old message',
  beneficiaryLines: 'Beneficiary lines',
  newFormat: 'New format: beneficiary address',
  empty: 'Empty',
  setByPerson: 'SET BY A PERSON',
  leftUnresolved: 'left unresolved',
  changeCase: 'Change case',
  aboutRun: 'About this run',
  themeToDark: 'Dark theme',
  themeToLight: 'Light theme',
  /** U9.1: the four run labels with one plain sentence each. */
  runLabels: [
    ['WORLD: SYNTHETIC', 'Every case is invented.'],
    ['RUN: LIVE', 'This ran in your browser just now.'],
    ['READER: RULE-BASED', 'Rules, no AI model, read the message.'],
    ['RECEIVER: SIMULATED', 'The receiving bank here is simulated. Nothing is sent.'],
  ] as const,
  /** U9.3: shown on the frame itself while a capture scene is active. */
  replayLabel: 'RUN: REPLAY',
  replaySentence: 'Recorded user actions were replayed through the same code just now. Every value still comes from that code.',
  /** U9.2. */
  provenanceLine: 'Ran in this browser \u00b7 Rule-based reader \u00b7 Simulated receiver',
} as const;
