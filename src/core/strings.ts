// Strings used by core. Locked strings come from docs/locked-strings.md (all DRAFT pending Walter's approval).
// Other texts are quoted from .kiro/specs/wire-core/requirements.md.

export const LS = {
  /** LS-01 short form. */
  madeUpExample: 'Made-up example',
  /** LS-02 short form. */
  limitsShort:
    'All cases are made-up, and only the core fields are covered. The receiving bank is simulated. Nothing is sent.',
  /** LS-03. Its first sentence is one of the two exact exceptions of the banned-phrase test (R42). */
  notSchemaValidated:
    'Not CBPR+ compliant, and not checked against the official XML schema. The output uses the pacs.008.001.08 element names and order taken from public bank guides. Nothing here shows that a bank or payment network would accept it.',
  /** LS-10. */
  instructionNotOutcome: 'This message instructed a payment. It does not show that the payment was made.',
  /** LS-14 short form, next to any pass. */
  nothingIsSent: 'Nothing is sent.',
  /** LS-14 status form. */
  simulatedInstructionReturned: 'Simulated instruction returned',
  /** LS-15, also R31 reason text. */
  returnReason: 'Returned: beneficiary address incomplete (made-up example)',
  /** LS-17 country or missing value. */
  neverSuppliedThis: 'The message never supplied this.',
  /** LS-17 no-town lines (R33, R40). */
  neverSuppliedTown: [
    'The message never supplied a town. There is nothing to restore.',
    'The app reads a town only from a line like 4000-001 PORTO. No line here has one.',
  ] as const,
  /** LS-19. */
  keptAddressLines:
    'Address lines are kept exactly as sent, so the check can show nothing else changed; a full repair would also tidy them.',
  /** LS-20. */
  returnedGlossary:
    'In this demo, "returned" means the simulated receiving bank sent the simulated instruction back. Real banks may reject a payment like this earlier, before it settles. Nothing is sent.',
  /** LS-21, middle dots U+00B7. */
  quietLine: 'Made-up example \u00b7 Simulated receiver \u00b7 Nothing is sent.',
} as const;

/** LS-17 hint, with the two letters filled in. */
export function hintText(letters: string): string {
  return `The account number starts with ${letters}: a hint, not a fact.`;
}

export const TEXT = {
  /** R33 IN_MESSAGE_NOT_IN_OWN_FIELD finding. */
  townInMessage:
    'The translation kept this text in an address line and could not find the town to put in its own field.',
  receiverLabel: 'reported by the simulated receiving bank',
  simulatedReceivingBank: 'simulated receiving bank',
  notChecked: 'Not checked',
  receiverSkipped: 'Skipped (the nothing-else-changed check failed)',
  chooseAnotherCase: 'Choose another case',
  askSenderForTown: 'Ask the sender for the town',
  townLeftUnresolved: 'left unresolved',
  /** R2, R8. */
  benLimitation: 'BEN needs :71F:, outside the core subset',
  /** R7. */
  defaultedToReceivingBank: 'defaulted to the receiving bank (assumption)',
  defaultedToSendingBank: 'defaulted to the sending bank (assumption)',
  /** A15. */
  chooseCountryFirst: 'Choose a country first.',
  /** A14. */
  townNotInList: 'That town is not in the list for this country.',
  /** R13: country not a valid alpha-2 code. */
  countryNotValid: 'That is not a valid country code.',
  /** R34. */
  noTownCandidate: 'No town in the list matches the text in the message for this country.',
  placeListLabel: 'demo list, not complete',
} as const;

/** R36: "Confirm Porto and PT". */
export function confirmBothLabel(town: string, country: string): string {
  return `Confirm ${town} and ${country}`;
}

/** R40: "Confirm country PT only; the town stays unresolved". */
export function confirmCountryOnlyLabel(country: string): string {
  return `Confirm country ${country} only; the town stays unresolved`;
}
