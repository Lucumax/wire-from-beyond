# Design: wire-core

## Overview

`src/core/` is a set of pure TypeScript modules with no DOM, no network and no file-system imports. Each module does one job and exports pure functions over the shared types in `src/core/types.ts`. A thin pipeline (`pipeline.ts`) composes them. Fixture text is passed in as a string: the app imports it with Vite's `?raw`, and tests read it with `node:fs`. Core code never reads files.

Stack (tech.md, approved): TypeScript strict, Vite and React (wire-desk), Vitest, fast-check. No server, no AI call at run time, no XSD check.

```
fixture text ─► parse ─► decideOutcome ─┬─ INVALID / REFUSED ─► stop (no model)
                                        └─ TRANSLATED ─► mapToModel ─► simulateReceiverCheck
                                                                          │
                       RETURNED ◄─────────────────────────────────────────┘
                          │
                     buildFindings ─► placeCandidates ─► proposeRepair ─► confirmRepair
                                                                              │
                     checkNothingElseChanged ─► (pass) simulateReceiverCheck ─┘
                          │ (fail) receiver Skipped
                     check session (hash + revision) ─► buildReceipt
```

## Fixed decisions

| Decision | Value | Source |
|---|---|---|
| Output model | `Readonly<Record<LeafPath, string>>`, flat, string values only | R37, design notes |
| Path model | `GrpHdr/...` or `CdtTrfTxInf/...`; repeated element `Name[i]` within its own name from 0; attribute `/@Name` | R37 |
| Allowlist | one frozen constant `REPAIR_ALLOWLIST` in `src/core/allowlist.ts` | R35 |
| Clock | injected ISO instant string; tests use `2026-11-02T09:00:00Z`; core never reads system time | tech.md, R38 |
| Amounts | decimal strings; never `number` | R4, tech.md |
| Century | YY 00-79 is 20YY, 80-99 is 19YY | R5 |
| Check order | nothing-else-changed first; receiver only on pass, else Skipped | R22 |
| Stop order | INVALID before REFUSED | R2 |
| First offending path | the first changed path not in the allowlist, in ascending code-unit sort of paths | R37 (deterministic choice) |
| Content hash | FNV-1a 64-bit (BigInt) over the canonical form: paths sorted, `JSON.stringify([[path, value], ...])`. For identity, not security | R22 |
| XML | one escaping writer, elements in the schema order of mapping.md | R19, R38a |
| Place list | `src/data/places.json`; 3 rows in task 2, about 40 in task 5 | R34 |
| Return reasons | `src/data/return-reasons.json`, all `verified: false` | R32 |
| Receiver policy | `src/data/receiver-policy.v1.json`: `{ id, requiredPaths }` | R31 |
| Country codes | `src/data/iso3166-alpha2.json`, a list of codes [VERIFY against the ISO list] | R12, R13 |

## Shared types (`src/core/types.ts`, written in task 1, then frozen)

```ts
export type LeafPath = string;
export type OutputModel = Readonly<Record<LeafPath, string>>;
export type Instant = string;            // ISO 8601, e.g. "2026-11-02T09:00:00Z"
export type DecimalString = string;      // "310.00"

export interface SourceLine { lineNo: number; text: string }
export interface TagField { tag: string; lines: SourceLine[] }   // tag like ":59:", first line holds the value after the tag
export interface ParsedMessage {
  senderBic: string | null;              // block 1, 12 chars
  messageType: string | null;            // block 2, "103"
  receiverBic: string | null;            // block 2, 12 chars
  uetr: string | null;                   // block 3 {121:}
  fields: TagField[];                    // block 4, in order
  lines: SourceLine[];                   // all lines, 1-based
  parseErrors: { lineNo: number; message: string }[];
}

export type ProvenanceClass = 'copied' | 'derived' | 'constant' | 'clock' | 'absent-default' | 'set-by-person';
export interface Provenance {
  path: LeafPath; value: string; class: ProvenanceClass;
  from: string;                          // tag + exact source text, rule input, mapping.md entry, instant, BIC, or person
  rule?: RuleName;                       // derived only
  note?: string;                         // e.g. "defaulted to the receiving bank (assumption)"
  placeEntryId?: string;                 // set-by-person town only
}

export interface Limitation { text: string; tag: string | null; lineNo: number | null }
export type Outcome =
  | { kind: 'INVALID'; limitation: Limitation; nextAction: 'Choose another case' }
  | { kind: 'REFUSED'; limitation: Limitation; nextAction: 'Choose another case' }
  | { kind: 'TRANSLATED' };

export interface Translation { model: OutputModel; provenance: readonly Provenance[] }

export type ReceiverResult =
  | { outcome: 'ACCEPTED_BY_SIMULATED_CHECK'; policyId: string }
  | { outcome: 'RETURNED'; policyId: string; reasonText: string; failedPaths: LeafPath[];
      reasonCode: null; label: 'reported by the simulated receiving bank' };

export type FindingKind = 'IN_MESSAGE_NOT_IN_OWN_FIELD' | 'NEVER_SUPPLIED';
export interface Finding {
  item: 'town' | 'country'; path: LeafPath; kind: FindingKind;
  sourceLineNumber: number | null; sourceText: string | null; candidateText: string | null;
  text: string[]; hint?: string;
}

export interface PlaceRow { id: string; country: string; name: string; normalized: string }

export interface RepairChoice { country: string | null; placeEntryId: string | null }
export type Proposal =
  | { ok: true; kind: 'town-and-country' | 'country-only'; label: string; choice: RepairChoice }
  | { ok: false; message: string };
export interface ConfirmationRecord { values: Partial<Record<LeafPath, string>>; placeEntryId: string | null; at: Instant }

export interface PreservationResult {
  pass: boolean; changedPaths: LeafPath[];
  compared: number; changed: number; unchanged: number;
  firstOffending: { path: LeafPath; before: string | null; after: string | null } | null;
}

export type NecStatus = { kind: 'NOT_CHECKED' } | ({ kind: 'PASS' | 'FAILED' } & PreservationResult);
export type ReceiverStatus =
  | { kind: 'NOT_CHECKED' }
  | { kind: 'SKIPPED'; text: 'Skipped (the nothing-else-changed check failed)' }
  | { kind: 'RESULT'; result: ReceiverResult };
export interface CheckSession {
  base: OutputModel;                     // pre-repair output
  current: OutputModel;
  revision: number;                      // +1 on every edit, revert or repair
  lastEdit: { path: LeafPath; previous: string | null } | null;
  checked: { revision: number; hash: string; nec: NecStatus; receiver: ReceiverStatus } | null;
}
```

## Modules and interfaces

Every module lists its exports, what it may import, and which task builds it. "May import" lists core modules only; all may import `types.ts`.

| Module | Exports | May import | Task |
|---|---|---|---|
| `parse.ts` | `parseMt103(text: string): ParsedMessage` | none | 2a |
| `outcome.ts` | `decideOutcome(msg: ParsedMessage): Outcome` | `money.ts`, `rules.ts` | 2a, 4 |
| `money.ts` | `readAmount(mt: string): DecimalString \| null`, `readCcyAmount(v: string): { ccy, amount } \| null`, `readDate(yymmdd: string): string \| null` | none | 2b |
| `rules.ts` | `RULES: Readonly<Record<RuleName, (input: string) => string \| null>>`, `type RuleName` | `money.ts`, `countries.ts` | 2b |
| `countries.ts` | `isAlpha2(code: string): boolean` | data | 2b |
| `address.ts` | `readAddress(lines: string[]): { townName: string \| null; country: string \| null; adrLines: string[]; settled: boolean }`, `townCandidate(line: string): string \| null`, `creditorLastAddressLine(msg: ParsedMessage): SourceLine \| null` | `countries.ts` | 2c |
| `places.ts` | `normalizeName(s: string): string`, `placeCandidates(rows, country, candidateText): PlaceRow[]`, `PLACES: readonly PlaceRow[]` | data | 2c, 5 |
| `receiver.ts` | `RECEIVER_POLICY_V1`, `simulateReceiverCheck(model, policy): ReceiverResult` | data | 2d |
| `findings.ts` | `buildFindings(msg, translation, result): Finding[]` | `address.ts`, `countries.ts` | 2d, 4 |
| `allowlist.ts` | `REPAIR_ALLOWLIST: readonly LeafPath[]` (frozen) | none | 2e |
| `preservation.ts` | `checkNothingElseChanged(before, after, allowlist): PreservationResult` | none | 2e |
| `hash.ts` | `contentHash(model: OutputModel): string` | none | 2e |
| `xml.ts` | `escapeXmlText(s): string`, `writeXml(model): string`, `SCHEMA_ORDER` | none | 2f, 3 |
| `map.ts` | `mapToModel(msg: ParsedMessage, instant: Instant): Translation` | `rules.ts`, `address.ts`, `money.ts` | 2g, 3 |
| `repair.ts` | `proposeRepair(translation, findings, choice, places): Proposal`, `confirmRepair(translation, proposal, places, instant): { translation: Translation; record: ConfirmationRecord }` | `allowlist.ts`, `places.ts`, `countries.ts` | 2h, 4 |
| `status.ts` | `startSession(base, current): CheckSession`, `editValue(s, path, value)`, `revert(s)`, `runCheck(s, policy)`, `visibleStatus(s): { nec: NecStatus; receiver: ReceiverStatus }` | `preservation.ts`, `allowlist.ts`, `receiver.ts`, `hash.ts` | 5 |
| `receipt.ts` | `buildReceipt(input: ReceiptInput): ReceiptContent` | `status.ts`, `xml.ts` (escaping) | 6 |
| `strings.ts` | locked strings used by core (`LS` object) | none | 2 onward, 7 |
| `pipeline.ts` | `runCase(text, instant): CaseResult` (parse, outcome, map, receiver, findings) | all above | 2i |

### parse

Line 1 holds blocks 1 to 3 and `{4:`. Each following line is either a tag line (`:NNa:` then value) or a continuation of the previous tag; `-}` ends block 4. Sender BIC is the 12 characters after `F01` in block 1. Block 2 `I103` gives type 103, then the 12-character receiver address. Block 3 `{121:...}` gives the UETR. A line that fits none of these goes to `parseErrors` with its number. No throw.

### outcome (R2, R5, R8, R45)

Step 1 INVALID: message type not 103; family missing in every option (`:20:`, `:23B:`, `:32A:`, `:50A:|:50F:|:50K:`, `:59:|:59A:|:59F:`, `:71A:`); `:32A:` with an impossible date or amount. Step 2 REFUSED, first hit in this order: `:23B:` not CRED; a tag not in the core subset, in message order; `:33B:` currency differs from `:32A:`; `:71A:` BEN ("BEN needs :71F:, outside the core subset"); `:71A:` not SHA or OUR. Each limitation names the tag and line.

Note on F07: F07 has no `:71F:`, so the first REFUSED hit is `:71A:` BEN on line 16, as the expected file says. If both an unsupported tag and BEN were present, the unsupported tag (earlier in this order) would be named.

### rules (rule table)

| Rule | Input to output |
|---|---|
| `bic12-to-bic11` | `GRVYUS30AXXX` to `GRVYUS30XXX` (drop the 9th character); 8 or 11 unchanged |
| `mt-decimal` | `310,00` to `310.00` (text only) |
| `yymmdd-century` | `261105` to `2026-11-05` |
| `sha-to-shar`, `our-to-debt` | `SHA` to `SHAR`, `OUR` to `DEBT` |
| `msgid-from-20` | `:20:` value to `GrpHdr/MsgId` |
| `last-line-town-country` | `NEW YORK US` to town `NEW YORK`, country `US` |
| `account-iban-or-other` | account after `/`: `IBAN` when it matches `^[A-Z]{2}[0-9]{2}[A-Z0-9]{11,30}$`, else `Othr/Id`. No checksum check (fixtures are synthetic). This rule is not in mapping.md; see "Open points". |

### map (R4 to R12, R28)

Paths written (F04 gives these 27):

```
GrpHdr/MsgId, GrpHdr/CreDtTm, GrpHdr/NbOfTxs, GrpHdr/SttlmInf/SttlmMtd
CdtTrfTxInf/PmtId/InstrId, /EndToEndId, /UETR
CdtTrfTxInf/IntrBkSttlmAmt, /@Ccy, CdtTrfTxInf/IntrBkSttlmDt, CdtTrfTxInf/InstdAmt, /@Ccy, CdtTrfTxInf/ChrgBr
CdtTrfTxInf/InstgAgt/FinInstnId/BICFI, CdtTrfTxInf/InstdAgt/FinInstnId/BICFI
CdtTrfTxInf/Dbtr/Nm, /PstlAdr/TwnNm, /PstlAdr/Ctry, /PstlAdr/AdrLine[i]
CdtTrfTxInf/DbtrAcct/Id/Othr/Id or /Id/IBAN, CdtTrfTxInf/DbtrAgt/FinInstnId/BICFI
CdtTrfTxInf/CdtrAgt/FinInstnId/BICFI
CdtTrfTxInf/Cdtr/Nm, /PstlAdr/TwnNm, /PstlAdr/Ctry, /PstlAdr/AdrLine[i]
CdtTrfTxInf/CdtrAcct/Id/IBAN or /Id/Othr/Id
CdtTrfTxInf/RmtInf/Ustrd
```

`:50K:` and `:59:`: line 1 `/account`, line 2 name, the rest address lines, read by `readAddress`. Absent `TwnNm` or `Ctry` means the path is not in the model (never an empty string). Every path gets exactly one provenance record.

### address and town candidate (R12, R33)

`readAddress` applies only rule `last-line-town-country`. `townCandidate(line)` is the only function that reads free text as a town: it trims the line and applies `^[0-9]{4}-[0-9]{3} ([A-Z]+( [A-Z]+)*)$`, returning group 1 or null. `creditorLastAddressLine` returns the last `:59:` line after the account and name lines, or null.

### receiver (R31, R32)

`simulateReceiverCheck` returns RETURNED when any `requiredPaths` entry is absent or empty, listing those paths in policy order, else ACCEPTED_BY_SIMULATED_CHECK. `reasonCode` is always null in this version.

### findings (R33, R40)

One finding per failed path. Town: `townCandidate(creditorLastAddressLine)`. Country: NEVER_SUPPLIED unless the model already has a derived `Ctry`. Hint from the first two letters of the `:59:` account when `isAlpha2`.

### places (R34)

`normalizeName`: NFD, strip combining marks, uppercase, collapse whitespace, trim. `placeCandidates` returns rows where `row.country === country && row.normalized === normalizeName(candidateText)`; empty when `candidateText` is null. No ranking.

### repair (R13, R35, R36, R40)

`proposeRepair` validates and never changes the translation:
- no country: `{ ok: false, message: "Choose a country first." }` (A15)
- country not alpha-2: refused
- town given but not a candidate row for that country: `{ ok: false, message: "That town is not in the list for this country." }` (A14)
- town finding NEVER_SUPPLIED: only `country-only`, label "Confirm country PT only; the town stays unresolved"
- else `town-and-country`, label "Confirm Porto and PT"

`confirmRepair` returns a new translation in which only allowlisted paths differ, each with a set-by-person record; it asserts that at run time and throws a programming error otherwise. Cancel is "drop the proposal": the caller keeps the old translation, which is unchanged by construction (models are frozen).

### preservation (R37)

```
paths = sort(union(keys(before), keys(after)))
changed = paths where before[p] !== after[p] or p on one side only
pass = every changed path in allowlist
firstOffending = first changed path not in allowlist, with before/after (null when absent)
```

### status (R22, R27, R39, PR7)

- `editValue` and `revert` return a new session with `revision + 1`. The `checked` entry is kept but no longer visible.
- `runCheck` runs preservation first; on fail the receiver is `SKIPPED`; on pass it runs `simulateReceiverCheck`. It stores `{ revision, hash }`.
- `visibleStatus` shows the stored results only when `checked.revision === revision && checked.hash === contentHash(current)`. Otherwise both are `NOT_CHECKED`. A revert raises the revision, so an old pass never reappears.

### xml (R19, R38a)

`writeXml` builds a tree from the paths and writes elements in `SCHEMA_ORDER` (mapping.md: GrpHdr MsgId, CreDtTm, NbOfTxs, SttlmInf; CdtTrfTxInf PmtId, IntrBkSttlmAmt, IntrBkSttlmDt, InstdAmt, ChrgBr, InstgAgt, InstdAgt, Dbtr, DbtrAcct, DbtrAgt, CdtrAgt, Cdtr, CdtrAcct, RmtInf; PmtId InstrId, EndToEndId, UETR; PstlAdr TwnNm, Ctry, AdrLine [VERIFY]). Root: `Document` with namespace `urn:iso:std:iso:20022:tech:xsd:pacs.008.001.08`, then `FIToFICstmrCdtTrf`. Text and attribute values pass through `escapeXmlText` (`&`, `<`, `>`, `"`, `'`). A path with no order entry is a programming error.

### receipt (R26, R27)

`buildReceipt` returns plain structured content (sections of escaped strings), which wire-desk prints. It reads statuses only through `visibleStatus`, so "pass" appears only for the checked hash and revision.

## Error handling

Core functions return results, not exceptions, for every input-driven case (parse errors, INVALID, REFUSED, refused proposals). They throw only on programming errors (a repair touching a non-allowlisted path, an unknown path in the XML writer). R29 tests assert that no fixture or edge case throws.

## Testing strategy

- Vitest unit tests sit beside each module (`*.test.ts`), property tests in `*.property.test.ts` (structure.md).
- Fixture tests in `tests/fixtures/` read `fixtures/mt103/*.txt` with `node:fs` and `expected/returns/*.json` with plain `JSON.parse`. They hold their own literal allowlist: `['CdtTrfTxInf/Cdtr/PstlAdr/TwnNm', 'CdtTrfTxInf/Cdtr/PstlAdr/Ctry']`.
- A5 manifest: `tests/fixture-manifest.json` (outside the read-only folders) lists SHA-256 hashes of the 9 named files in `fixtures/mt103/` and `expected/returns/`. The test recomputes them with `node:crypto` and names any file that differs. `fixtures/hook-probe.txt` is not listed.
- The XML read-back (R38a) uses `@xmldom/xmldom` (MIT) as a dev dependency, recorded in `docs/dependencies.md`.
- Generators (PR1, PR12 to PR16) work over amount strings and flat maps, not over whole MT103 texts. Limits to state in the write-up: ASCII capital names only, only the place list's countries, no multi-byte text.

### Edge cases (R29)

| ID | Input | Expected result |
|---|---|---|
| A5 | fixture files unchanged / one byte changed | manifest passes / fails naming the file |
| A9 | repaired F04, edit only `IntrBkSttlmAmt` "310.00" to "3100.00" | both Not checked; Check: FAILED naming the path, "310.00", "3100.00", 29/3/26, receiver Skipped; Revert: Not checked; Check: pass 29/2/27, ACCEPTED |
| A11 | F07 | REFUSED, "BEN needs :71F:, outside the core subset", line 16; no model, no XML, no return |
| A13 | repair that also title-cases `Cdtr/Nm` | check fails naming `CdtTrfTxInf/Cdtr/Nm`, "ALBERTO DAS ALMAS", "Alberto Das Almas"; F04 full map 29/3/26 (slice: 13/3/10); receiver Skipped; PR12 fails with a shrunk counterexample |
| A14 | Porto with country BR | refused with a plain message; output unchanged byte for byte |
| A15 | Confirm with no country | refused with a plain message; output unchanged byte for byte |
| A16 | `townCandidate` | "4000-001 PORTO" gives "PORTO"; "4000-001 PORTO ALEGRE" gives "PORTO ALEGRE"; "RUA DAS FLORES 12", "PORTO 4000-001", "PORTO" give null; "PORTO ALEGRE" with PT does not offer row Porto (PT) |

Small hand-made inputs live in `tests/cases/`, never in `fixtures/` or `expected/`.

## Parallel work

Interfaces are fixed in task 1.3 (`types.ts` plus stub modules whose exports throw "not implemented"). After that, modules can be built in parallel because each depends only on the types and on stubbed signatures.

| Group | Tasks | Parallel? | Why |
|---|---|---|---|
| G0 | 1 | sequential | scaffold, types, stubs, manifest |
| G1 | 2a, 2b, 2c, 2d, 2e, 2f | **parallel** | leaf modules, disjoint files, each with its own tests |
| G2 | 2g, 2h | parallel with each other, after G1 | map needs rules, address; repair needs places, allowlist |
| G3 | 2i, 2j | sequential | slice integration, PR12, then the planted-bug demo (Walter drives it) |
| G4 | 3 | sequential | completes map and xml; shared files with 2g and 2f |
| G5 | 4, 5, 6 | **parallel** | 4 touches outcome, findings, repair; 5 touches status, places data; 6 touches receipt (reads status only through its frozen interface) |
| G6 | 7 | sequential | greps every public string, so it runs last |

Rules for sub-agents: each owns only the files of its task; none edits `types.ts` (a needed change comes back to me and Walter first); each runs the whole suite before reporting.

## Open points

- `account-iban-or-other` is needed to produce the expected `CdtrAcct/Id/IBAN` and `DbtrAcct/Id/Othr/Id` but is not in mapping.md. Proposed for Walter to add to mapping.md.
- LOCKED_STRINGS.md (LS-01 to LS-20 and the banned phrases) is not in this workspace. Tasks 2 to 6 need a few LS texts and task 7 needs the banned-phrase list. Walter copies it into `docs/` before task 2; until then core uses only the strings quoted in requirements.md.
- Unverified items stay as marked in mapping.md: `:23B:` and `:50K:` (S), `SttlmMtd = INDA` (assumption), TwnNm and Ctry before AdrLine ([VERIFY]).
