// Shared types for wire-core. FROZEN after task 1.3: change only with Walter's approval.
// No DOM, no network, no file-system imports anywhere in src/core.

export type LeafPath = string;
/** Flat output model: leaf path to string value. A path that is absent has no key (never ""). */
export type OutputModel = Readonly<Record<LeafPath, string>>;
/** ISO 8601 instant, e.g. "2026-11-02T09:00:00Z". Always injected, never read from the system. */
export type Instant = string;
/** Decimal amount as text with a point, e.g. "310.00". Never a JS number. */
export type DecimalString = string;

// ---------- parse ----------

export interface SourceLine {
  /** 1-based. Line 1 holds blocks 1 to 3 and the opening "{4:". */
  lineNo: number;
  text: string;
}

export interface TagField {
  /** Tag with colons, e.g. ":59:", ":32A:". */
  tag: string;
  /** First line is the tag line with the tag removed (e.g. "/PT21..."), then continuation lines. */
  lines: SourceLine[];
}

export interface ParsedMessage {
  /** Block 1 logical terminal address, 12 characters, e.g. "GRVYUS30AXXX". */
  senderBic: string | null;
  /** Block 2 message type, e.g. "103". */
  messageType: string | null;
  /** Block 2 receiver address, 12 characters, e.g. "CRPTPTP0XXXX". */
  receiverBic: string | null;
  /** Block 3 {121:} value. */
  uetr: string | null;
  /** Block 4 fields in message order. */
  fields: TagField[];
  /** Every line of the text, 1-based. */
  lines: SourceLine[];
  parseErrors: { lineNo: number; message: string }[];
}

// ---------- outcome ----------

export interface Limitation {
  text: string;
  tag: string | null;
  lineNo: number | null;
}

export type Outcome =
  | { kind: 'INVALID'; limitation: Limitation; nextAction: 'Choose another case' }
  | { kind: 'REFUSED'; limitation: Limitation; nextAction: 'Choose another case' }
  | { kind: 'TRANSLATED' };

// ---------- rules ----------

export interface TownCountry {
  town: string;
  country: string;
}

export interface AccountTarget {
  kind: 'IBAN' | 'Othr';
  id: string;
}

/** The rule table (R28): every derived provenance record names one of these keys. */
export interface RuleTable {
  /** 12-char logical terminal address to BIC11 by dropping the 9th character; 8 or 11 chars unchanged; else null. */
  'bic12-to-bic11': (bic: string) => string | null;
  /** "310,00" to "310.00" by text operations only; null when not a valid MT amount. */
  'mt-decimal': (amount: string) => DecimalString | null;
  /** "261105" to "2026-11-05"; YY 00-79 is 20YY, 80-99 is 19YY; null for an impossible date. */
  'yymmdd-century': (yymmdd: string) => string | null;
  /** "SHA" to "SHAR", else null. */
  'sha-to-shar': (code: string) => string | null;
  /** "OUR" to "DEBT", else null. */
  'our-to-debt': (code: string) => string | null;
  /** :20: value to GrpHdr/MsgId (the same text); null when empty. */
  'msgid-from-20': (ref: string) => string | null;
  /** "NEW YORK US" to { town: "NEW YORK", country: "US" }; null unless CC is a valid alpha-2 and TOWN is letters and spaces. */
  'last-line-town-country': (line: string) => TownCountry | null;
  /** mapping.md rule 14: IBAN when ^[A-Z]{2}[0-9]{2}[A-Z0-9]{11,30}$, else Othr; null when empty. */
  'account-iban-or-other': (account: string) => AccountTarget | null;
}
export type RuleName = keyof RuleTable;

// ---------- map ----------

export type ProvenanceClass = 'copied' | 'derived' | 'constant' | 'clock' | 'absent-default' | 'set-by-person';

export interface Provenance {
  path: LeafPath;
  value: string;
  class: ProvenanceClass;
  /**
   * copied/derived: source tag and exact source text, e.g. ":59: line 11 ALBERTO DAS ALMAS".
   * constant: the mapping.md entry. clock: the injected instant. absent-default: the BIC copied.
   * set-by-person: "person".
   */
  from: string;
  /** derived only. */
  rule?: RuleName;
  /** e.g. "defaulted to the receiving bank (assumption)", or a constant's assumption. */
  note?: string;
  /** set-by-person town only. */
  placeEntryId?: string;
}

export interface Translation {
  model: OutputModel;
  /** Exactly one record per path in model. */
  provenance: readonly Provenance[];
}

// ---------- address and places ----------

export interface AddressReading {
  townName: string | null;
  country: string | null;
  /** Address lines kept as sent (after removing a derived TOWN CC line). */
  adrLines: string[];
  /** true only when town and country were derived. */
  settled: boolean;
}

export interface PlaceRow {
  id: string;
  /** ISO 3166-1 alpha-2. */
  country: string;
  /** Stored exactly as given when chosen, e.g. "Porto". */
  name: string;
  /** normalizeName(name). */
  normalized: string;
}

// ---------- receiver ----------

export interface ReceiverPolicy {
  id: string;
  requiredPaths: readonly LeafPath[];
}

export type ReceiverResult =
  | { outcome: 'ACCEPTED_BY_SIMULATED_CHECK'; policyId: string }
  | {
      outcome: 'RETURNED';
      policyId: string;
      reasonText: string;
      failedPaths: LeafPath[];
      reasonCode: null;
      label: 'reported by the simulated receiving bank';
    };

// ---------- findings ----------

export type FindingKind = 'IN_MESSAGE_NOT_IN_OWN_FIELD' | 'NEVER_SUPPLIED';

export interface Finding {
  item: 'town' | 'country';
  path: LeafPath;
  kind: FindingKind;
  sourceLineNumber: number | null;
  sourceText: string | null;
  candidateText: string | null;
  text: string[];
  hint?: string;
}

// ---------- repair ----------

export interface RepairChoice {
  country: string | null;
  placeEntryId: string | null;
}

export type Proposal =
  | {
      ok: true;
      kind: 'town-and-country' | 'country-only';
      /** e.g. "Confirm Porto and PT" or "Confirm country PT only; the town stays unresolved". */
      label: string;
      choice: RepairChoice;
      /** The values Confirm would write, allowlisted paths only. */
      values: Readonly<Record<LeafPath, string>>;
    }
  | { ok: false; message: string };

export interface ConfirmationRecord {
  values: Readonly<Record<LeafPath, string>>;
  placeEntryId: string | null;
  at: Instant;
}

// ---------- preservation ----------

export interface PreservationResult {
  pass: boolean;
  /** Sorted ascending by code unit. */
  changedPaths: LeafPath[];
  compared: number;
  changed: number;
  unchanged: number;
  /** First changed path not in the allowlist, in sorted order; null when pass. */
  firstOffending: { path: LeafPath; before: string | null; after: string | null } | null;
}

// ---------- status ----------

export type NecStatus = { kind: 'NOT_CHECKED' } | ({ kind: 'PASS' | 'FAILED' } & PreservationResult);

export type ReceiverStatus =
  | { kind: 'NOT_CHECKED' }
  | { kind: 'SKIPPED'; text: 'Skipped (the nothing-else-changed check failed)' }
  | { kind: 'RESULT'; result: ReceiverResult };

export interface CheckSession {
  /** Output before the repair. */
  base: OutputModel;
  current: OutputModel;
  /** +1 on every edit, revert or repair. */
  revision: number;
  lastEdit: { path: LeafPath; previous: string | null } | null;
  checked: { revision: number; hash: string; nec: NecStatus; receiver: ReceiverStatus } | null;
}

// ---------- pipeline ----------

export interface CaseResult {
  parsed: ParsedMessage;
  outcome: Outcome;
  /** Present only when outcome is TRANSLATED. */
  translation: Translation | null;
  receiver: ReceiverResult | null;
  findings: Finding[];
}

// ---------- receipt (task 6) ----------

export interface ReceiptInput {
  caseId: string;
  parsed: ParsedMessage;
  receiverBefore: ReceiverResult;
  findings: readonly Finding[];
  confirmations: readonly ConfirmationRecord[];
  session: CheckSession;
  townStatus: 'resolved' | 'left unresolved';
}

export interface ReceiptSection {
  title: string;
  /** Plain text lines; the caller escapes for HTML with escapeXmlText. */
  lines: string[];
}

export interface ReceiptContent {
  firstLine: string;
  sections: ReceiptSection[];
}
