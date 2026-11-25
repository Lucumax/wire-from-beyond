# Requirements: wire-core

## Introduction

`wire-core` is the core library of Wire from Beyond: a TypeScript module with no DOM and no network imports. It works on three bundled, synthetic MT103 messages and nothing else (there is no paste box). For a chosen case it decides an outcome, translates the message to a flat model of pacs.008.001.08 leaf paths and string values (serialised as XML), runs a simulated receiving-bank check, and, when the simulated bank returns the instruction because the beneficiary address is incomplete, reports what the translation did and did not carry, lets a person confirm a repair of the creditor town and country, and checks that nothing else changed. It also produces the content of a printable repair receipt.

The user interface (return desk, detail panel, table view, print view) belongs to the separate `wire-desk` spec. Where a requirement below says "shown", wire-core supplies the text and data, and wire-desk renders it.

Sources: `.kiro/steering/product.md`, `tech.md`, `structure.md`, `mapping.md`, `testing-and-fixtures.md`, and the prepared spec text (PROMPT A, REQUIREMENTS B). Requirement and property IDs keep the prepared numbering. Gaps in the numbering are requirements CUT in K5; they are not built.

## Glossary

- **Case**: one bundled fixture. Shipped: F04 (`WFB-RETURN-01`), F08 (`WFB-ABSENT-01`), F07 (`WFB-REFUSED-01`). Test only: F01 (`WFB-CLEAN-01`), F06.
- **Outcome**: INVALID, REFUSED or TRANSLATED. A TRANSLATED case then has a receiver outcome, RETURNED or ACCEPTED_BY_SIMULATED_CHECK.
- **Output model**: a flat map from leaf path to string value.
- **Leaf path**: element names from `GrpHdr` or `CdtTrfTxInf` to the leaf, joined by `/`; a repeated element carries its index within elements of the same name, from 0 (`AdrLine[0]`); an attribute is `/@Name`.
- **Provenance record**: `{ path, value, class, from, rule? }`, class one of copied, derived, constant, clock, absent-default, set-by-person.
- **Repair allowlist**: `CdtTrfTxInf/Cdtr/PstlAdr/TwnNm` and `CdtTrfTxInf/Cdtr/PstlAdr/Ctry`.
- **Nothing-else-changed check**: the preservation check of R37.
- **Simulated receiver**: the pure function of R31 with the made-up policy `receiver-policy.v1`.
- **Returned**: the demo's word for a simulated instruction sent back by the simulated receiving bank (LS-20). Nothing is ever sent.
- **Creditor's last address line**: the last line of `:59:` after its account line and its name line.
- **Injected clock**: the instant passed in by the caller. Tests use `2026-11-02T09:00:00Z`.

## Requirements

### R1 Parse

**User story:** As a developer, I want each bundled message read into tags and lines, so that every later step works from named source lines.

1. WHEN a bundled case is loaded THE SYSTEM SHALL parse the block 1 sender BIC, the block 2 message type and receiver BIC, the block 3 UETR `{121:}`, and each block 4 tag with its value lines and their line numbers (line 1 is the line holding blocks 1 to 3 and the start of block 4).
2. WHEN a line cannot be parsed THE SYSTEM SHALL report it with its line number and SHALL NOT throw.

### R2 Stop order: INVALID, then REFUSED

**User story:** As an analyst, I want a message the app cannot read to stop with one named reason, so that nothing is translated on a guess.

1. THE SYSTEM SHALL decide the stop outcome in two steps, in this order, and SHALL return the first outcome found and only that one.
2. STEP 1, INVALID: WHEN the message type is not 103, OR a mandatory tag family is missing in every option (`:20:`, `:23B:`, `:32A:`, `:50a:` as `:50A:`, `:50F:` or `:50K:`, `:59a:` as `:59:`, `:59A:` or `:59F:`, and `:71A:`) THE SYSTEM SHALL return INVALID with a limitation naming the missing tag or the line.
3. A family present only in an option outside the core subset SHALL NOT count as missing (`:59F:` with no `:59:` goes to step 2).
4. STEP 2, REFUSED, only when step 1 found nothing: WHEN `:23B:` is not CRED, OR a tag or option outside the core subset is present (core subset: blocks 1 to 3, `:20:`, `:23B:`, `:32A:`, `:33B:`, `:50K:`, `:52A:`, `:57A:`, `:59:`, `:70:`, `:71A:`), OR the `:33B:` currency differs from the `:32A:` currency, OR `:71A:` is BEN THE SYSTEM SHALL return REFUSED with a limitation naming the tag and line.
5. WHEN the outcome is INVALID or REFUSED THE SYSTEM SHALL NOT return an output model or XML.
6. F06 (missing `:32A:`) SHALL give INVALID. F07 (`:71A:BEN`) SHALL give REFUSED.

### R4 Money survives

1. WHEN a message is translated THE SYSTEM SHALL output the same currency and the same amount digits as `:32A:` and `:33B:`, with the decimal comma converted to a decimal point and no rounding.
2. THE SYSTEM SHALL NOT pass an amount through a JavaScript `number` at any point. Amounts are decimal strings.
3. THE SYSTEM SHALL write amounts with the currency's minor-unit digits as given in the message (`310,00` becomes `310.00`).

### R5 Dates

1. WHEN `:32A:` holds YYMMDD THE SYSTEM SHALL output `IntrBkSttlmDt` as YYYY-MM-DD using the century rule: YY 00 to 79 is 20YY, 80 to 99 is 19YY.
2. WHEN the date is impossible (for example month 13 or 30 February) THE SYSTEM SHALL return INVALID naming the `:32A:` line.
3. THE SYSTEM SHALL NOT convert the date through a time zone.

### R6 Bank codes

1. WHEN BICs are present in blocks 1 and 2 or in `:52A:` or `:57A:` THE SYSTEM SHALL output the same BIC as an 8 or 11 character BICFI.
2. WHEN the BIC is a 12-character logical terminal address THE SYSTEM SHALL remove the logical terminal letter (the 9th character) and nothing else (`GRVYUS30AXXX` becomes `GRVYUS30XXX`), labelled derived with rule `bic12-to-bic11`.

### R7 Defaults named

1. WHEN `:52A:` is absent THE SYSTEM SHALL set `DbtrAgt` to the sender BIC, class absent-default, with the text "defaulted to the sending bank (assumption)".
2. WHEN `:57A:` is absent THE SYSTEM SHALL set `CdtrAgt` to the receiver BIC, class absent-default, with the text "defaulted to the receiving bank (assumption)". An absent `:57A:` is not an unknown beneficiary bank.
3. THE SYSTEM SHALL supply these texts to the detail panel and the table view.

### R8 Charge codes

1. WHEN `:71A:` is SHA or OUR THE SYSTEM SHALL output `ChrgBr` SHAR or DEBT, class derived.
2. WHEN `:71A:` is BEN THE SYSTEM SHALL return REFUSED with the limitation "BEN needs :71F:, outside the core subset" naming the `:71A:` line.
3. WHEN `:71A:` holds any other value THE SYSTEM SHALL return REFUSED with a limitation naming the line.

### R9 Nothing invented

1. THE SYSTEM SHALL NOT output a value that does not come from an input tag, a stated rule, a labelled constant, the injected clock or a person's choice.
2. THE SYSTEM SHALL attach a provenance record to every output path.

### R10 Constants labelled

1. THE SYSTEM SHALL label `GrpHdr/NbOfTxs` (`1`), `GrpHdr/SttlmInf/SttlmMtd` (`INDA`) and `CdtTrfTxInf/PmtId/EndToEndId` (`NOTPROVIDED`) as constant, and `GrpHdr/CreDtTm` as clock, never as copied.
2. THE SYSTEM SHALL carry, with each constant, the assumption it rests on as stated in mapping.md (SttlmMtd INDA is an assumption, flagged).

### R12 Address, free text

1. WHEN the last address line of `:50K:` or `:59:` is TOWN plus a valid ISO 3166-1 alpha-2 code, and TOWN has letters and spaces only, THE SYSTEM SHALL set `TwnNm` and `Ctry` as derived (rule `last-line-town-country`) and put the remaining address lines in `AdrLine` (at most 2).
2. OTHERWISE THE SYSTEM SHALL mark town and country unsettled, keep every original address line in `AdrLine` exactly as sent, and SHALL NOT fill a town or a country.
3. R12 SHALL NOT use the R33 candidate text to fill a field. (`4000-001 PORTO` has digits and no country code, so both fields stay unsettled.)

### R13 Person choice

1. WHEN a person selects a country or town for an unsettled field THE SYSTEM SHALL record the value as set-by-person.
2. A country SHALL be a valid ISO 3166-1 alpha-2 code. A town SHALL be an entry of the bundled place list for the chosen country (R34).

### R17 No network

1. WHILE translating, checking or repairing THE SYSTEM SHALL make no network request. The place list is bundled and read locally. [SECURITY]

### R18 Synthetic only

1. THE SYSTEM SHALL label every case "Made-up example" and SHALL supply the short synthetic-data line (LS-01 short form) for the first screen. There is no paste box. [SECURITY]

### R19 Escaping

1. THE SYSTEM SHALL escape all text placed in XML output and in the receipt with one escaping writer, never by concatenating unescaped text. [SECURITY]

### R21 Instruction, not outcome

1. THE SYSTEM SHALL describe the message as a payment instruction with a value date and SHALL NOT state or imply that the beneficiary was paid, that money was sent or that the payment settled.

### R22 Truthful status

**User story:** As an analyst, I want every check result tied to the exact output it checked, so that an edit can never inherit an old pass.

1. THE SYSTEM SHALL attach the simulated-receiver result and the nothing-else-changed result to the exact output checked, identified by its content hash.
2. WHEN any output value is edited THE SYSTEM SHALL at once set every earlier result to "Not checked", SHALL NOT carry over a previous pass, and SHALL NOT show a new result until Check runs.
3. WHEN Check runs THE SYSTEM SHALL first run the nothing-else-changed check (R37).
4. WHEN that check fails THE SYSTEM SHALL show it as FAILED naming the first offending path with both values, SHALL NOT run the simulated receiver check, and SHALL show the receiver status as "Skipped (the nothing-else-changed check failed)".
5. WHEN that check passes THE SYSTEM SHALL run the simulated receiver check (R31).
6. WHEN Revert restores the value from before the edit THE SYSTEM SHALL set every result to "Not checked" and SHALL NOT re-show an earlier result because the hash matches. A fresh Check is needed.

### R26 Repair receipt

1. THE SYSTEM SHALL produce, from a translation-and-repair result alone (a pure function), the content of one printable receipt holding: the labels WORLD: SYNTHETIC, READER: RULE-BASED, RECEIVER: SIMULATED; the made-up-example and limits lines (LS-02 short, LS-19); the creditor source lines verbatim with line numbers; the return as reported; every finding; every person decision (path, chosen value, list entry, "set by a person"); the changed paths and counts; and both check statuses with the content hash of the output they refer to.
2. Printing is done by the browser (print CSS, wire-desk). There is no HTML or Markdown download.

### R27 Receipt is honest

1. WHEN the output was edited and not checked again THE SYSTEM SHALL write "Not checked" for each status, and SHALL NOT write "pass" for an output whose hash differs from the checked hash.
2. WHEN the nothing-else-changed check failed THE SYSTEM SHALL write "Nothing-else-changed: FAILED" with the first offending path, both values and the counts (A9: 29 compared, 3 changed, 26 unchanged), and "Simulated receiver: Skipped (the nothing-else-changed check failed)".
3. WHEN the town is left unresolved THE SYSTEM SHALL say so in the first line of the receipt.

### R28 Provenance values

1. Copied records SHALL name the source tag and the exact source text. Derived records SHALL name a rule in the rule table. Constants SHALL name their mapping.md entry. Clock records SHALL name the injected instant. Absent-default records SHALL name the BIC copied. Set-by-person records SHALL hold the chosen value and, for a town, the place-list entry id.

### R29 Edge cases

1. THE SYSTEM SHALL handle each KEEP, NEW or CHANGED edge case (A5, A9, A11, A13, A14, A15, A16, listed in design.md) with exactly its written result, and never with a thrown error or a blank result. [SECURITY]

### R31 Simulated receiver check

1. THE SYSTEM SHALL provide a pure function `simulateReceiverCheck(output, policy)` with one policy, `receiver-policy.v1`: the creditor postal address needs `CdtTrfTxInf/Cdtr/PstlAdr/TwnNm` and `CdtTrfTxInf/Cdtr/PstlAdr/Ctry`.
2. It SHALL return ACCEPTED_BY_SIMULATED_CHECK, or RETURNED with the failed paths and the reason text "Returned: beneficiary address incomplete (made-up example)".
3. It SHALL make no network request, SHALL be labelled "simulated receiving bank" wherever shown, SHALL NOT name a real bank or network, SHALL NOT present the rule as a current universal requirement, and SHALL NOT mention a deadline.

### R32 Return record and codes

1. THE SYSTEM SHALL return the return as a record: outcome, reason text, failed paths, label "reported by the simulated receiving bank".
2. THE SYSTEM SHALL show a return reason code only WHEN its entry in `src/data/return-reasons.json` has `verified: true`, and then label it "illustrative". Every entry starts `verified: false`. [VERIFY]

### R33 Findings

**User story:** As an analyst, I want to see, per failed field, whether the message carried the value somewhere or never supplied it, so that I know whether a repair is possible.

1. WHEN the simulated receiver returns an instruction THE SYSTEM SHALL produce one finding per failed path, each with exactly one kind.
2. The town finding SHALL be IN_MESSAGE_NOT_IN_OWN_FIELD only WHEN the creditor's last address line, trimmed, matches `^[0-9]{4}-[0-9]{3} ([A-Z]+( [A-Z]+)*)$`. The candidate text is the part after the postcode. The finding quotes the source text and line number and says "the translation kept this text in an address line and could not find the town to put in its own field".
3. OTHERWISE the town finding SHALL be NEVER_SUPPLIED, with candidate text null, source line "none", and the text "The message never supplied a town." then "The app reads a town only from a line like 4000-001 PORTO. No line here has one."
4. No line other than the creditor's last address line SHALL be tested. WHEN `:59:` has no address line the town finding SHALL be NEVER_SUPPLIED. (F04: line 13, "4000-001 PORTO". F08: line 12, "RUA DAS FLORES 12".)
5. The country finding SHALL be NEVER_SUPPLIED unless R12 already derived a country.
6. WHEN the `:59:` account starts with two letters that form a valid alpha-2 code THE SYSTEM SHALL add a hint ("the account number starts with PT: a hint, not a fact"). A hint SHALL NOT be preselected or used to fill a field.
7. Finding text SHALL NOT use "deleted", "dropped" or "lost" about text still in the output.

### R34 Place list and candidates

1. THE SYSTEM SHALL bundle one static place list `src/data/places.json` (id, country, name, normalized), labelled "demo list, not complete", with its source, licence and date in `docs/dependencies.md`.
2. WHEN a person has chosen a country AND the town finding is IN_MESSAGE_NOT_IN_OWN_FIELD THE SYSTEM SHALL offer only entries of that country whose normalized name equals the normalized candidate text (normalized: uppercase, accents stripped, spaces collapsed).
3. WHEN there is no such entry, or the finding is NEVER_SUPPLIED, THE SYSTEM SHALL offer no candidate and say so.
4. THE SYSTEM SHALL NOT rank, preselect or auto-apply a candidate.
5. WHEN a candidate is confirmed THE SYSTEM SHALL store the row's `name` exactly as given ("Porto"), everywhere.

### R35 Repair allowlist

1. THE SYSTEM SHALL define the repair allowlist as exactly `CdtTrfTxInf/Cdtr/PstlAdr/TwnNm` and `CdtTrfTxInf/Cdtr/PstlAdr/Ctry`, in one frozen named constant used by the repair and by the in-app nothing-else-changed check.
2. A repair SHALL write only those paths and SHALL attach a set-by-person record to each.
3. The original address lines SHALL stay in `AdrLine` exactly as sent, even when the town repeats one of them, and the limits say so (LS-19).
4. Tests SHALL NOT import this constant (R38).

### R36 Human confirmation, two values (F04)

1. WHEN the town finding is IN_MESSAGE_NOT_IN_OWN_FIELD THE SYSTEM SHALL change the output only on Confirm of a proposal naming both values (for example "Confirm Porto and PT").
2. Before Confirm and after Cancel the output SHALL equal the output before the repair, byte for byte.
3. The confirmation record SHALL hold the chosen values, the place-list entry id and the injected instant.
4. A hint SHALL never be applied unless the person chose it.

### R37 Nothing else changed

1. WHEN a repair is confirmed, or Check runs, THE SYSTEM SHALL compare every leaf path of the current output with the output before the repair and return the changed paths, compared, changed and unchanged.
2. Compared SHALL be the union of paths before and after. A path on one side only SHALL count as changed. Changed plus unchanged SHALL equal compared.
3. Element order SHALL be checked only against the schema order in mapping.md. Inserting `TwnNm` or `Ctry` before the `AdrLine` elements is not a change.
4. The result SHALL be pass only when every changed path is in the allowlist. Otherwise it SHALL be fail naming the first offending path (in sorted path order) with both values.
5. Expected counts: F04 29 compared, 2 changed, 27 unchanged; F08 after a country-only repair 27, 1, 26; F04 repaired with only `CdtTrfTxInf/IntrBkSttlmAmt` edited from "310.00" to "3100.00" (A9): fail naming that path and both values, 29, 3, 26.

### R38 Independent expected values

1. THE SYSTEM SHALL be tested against the independently prepared files in `expected/returns/`: `WFB-RETURN-01.expected_return_and_repair.json`, `WFB-ABSENT-01.expected_return_and_repair.json`, `WFB-ABSENT-01.expected_after_country_only.json`, `WFB-REFUSED-01.expected_stop.json`.
2. The tests SHALL (a) hold their own literal two-path allowlist and not import the production constant, with one test asserting the constant equals the literal; (b) compare by exact map equality: the before-repair map equals `unchangedValues`, the after-repair map equals `unchangedValues` plus `changedPaths`, and the counts equal `counts`; (c) use the injected instant `2026-11-02T09:00:00Z`; (d) read the files with plain `JSON.parse`, never with production code.
3. "K of 3 cases" SHALL count F04, F08 and F07 only, each only when every assertion of its oracle passes:
   - F04: TRANSLATED; before-repair map equals the 27 `unchangedValues`; return equals `expectedReturn`; findings equal `expectedFindings`; after PT, Porto and Confirm the map equals `unchangedValues` plus `changedPaths`; counts 29, 2, 27; ACCEPTED_BY_SIMULATED_CHECK.
   - F08: TRANSLATED; RETURNED with both failed paths; both findings NEVER_SUPPLIED, candidate null, no town candidates; after a country-only Confirm of PT the map equals `unchangedValues` plus Ctry PT, TwnNm absent before and after; counts 27, 1, 26; RETURNED with failed path TwnNm; town status "left unresolved".
   - F07: REFUSED; limitation exactly "BEN needs :71F:, outside the core subset"; line 16, tag `:71A:`; no output model, no XML, no return, no repair, no partial offer.
4. The app SHALL show this only as "checked in the build: K of 3 cases" and SHALL NOT claim it for an edited output.

### R38a XML read-back for F04

1. THE SYSTEM SHALL have one test that serialises the repaired F04 output with the production XML writer, parses the text with a standard XML parser used only in tests (dev dependency), and checks: (a) leaf values equal the F04 `unchangedValues` plus `changedPaths`; (b) inside `Cdtr/PstlAdr` the `AdrLine` elements appear in the order "RUA DAS FLORES 12", "4000-001 PORTO"; (c) `TwnNm` and `Ctry` appear before the first `AdrLine` [VERIFY against the XSD if it is ever downloaded].
2. This is not schema validation. Nothing SHALL call the output schema-valid.

### R39 Re-check after repair

1. WHEN a repair is confirmed and the nothing-else-changed check passes THE SYSTEM SHALL re-run the simulated receiver check on the repaired output and attach the result to that output's hash. WHEN the nothing-else-changed check fails, the receiver is skipped as in R22.
2. WHEN the result is still RETURNED THE SYSTEM SHALL say so and name the remaining failed path.

### R40 Country-only confirmation (F08)

1. WHEN the town finding is NEVER_SUPPLIED THE SYSTEM SHALL say "The message never supplied a town. There is nothing to restore." and offer no town candidate.
2. THE SYSTEM SHALL offer a country-only Confirm naming the one value ("Confirm country PT only; the town stays unresolved").
3. WHEN confirmed THE SYSTEM SHALL write only `CdtTrfTxInf/Cdtr/PstlAdr/Ctry`, leave the town absent with status "left unresolved", re-check (R39), and show the instruction as still returned, naming `CdtTrfTxInf/Cdtr/PstlAdr/TwnNm`, with the next action "Ask the sender for the town".
4. Before Confirm and after Cancel the output SHALL equal the output before the repair. There is no free typing of towns.

### R41 Case set

1. THE SYSTEM SHALL ship F04, F08 and F07, each labelled "made-up example". F01 is used only by a test that expects ACCEPTED_BY_SIMULATED_CHECK. F06 is used only by a test that expects INVALID.

### R42 No diagnosis, nothing sent

1. THE SYSTEM SHALL describe findings as what the translation did and did not carry, SHALL NOT state why a real payment was returned, SHALL NOT state that money was sent, delayed or lost, SHALL NOT call a simulated pass "accepted by a bank" or "settled", SHALL use "Simulated instruction returned" where a status needs a noun, and SHALL show "Nothing is sent" next to any pass.
2. A test SHALL grep all public strings (core strings, receipt content, README and docs) for the banned phrases in LOCKED_STRINGS.md. The only exceptions are the exact LS-03 sentence "Not CBPR+ compliant, and not checked against the official XML schema." and the exact phrase "evidence, not proof" (LS-16), removed before the grep.

### R43 No deadline claims

1. THE SYSTEM SHALL NOT state a date by which structured addresses become required and SHALL NOT call them a current universal rule. The only context wording is LS-06.

### R44 Not the only approach

1. THE SYSTEM SHALL NOT claim to be the only or first way to repair postal data in payment messages. The README says other approaches exist, including published work by the network operator on AI for postal data.

### R45 Named outcomes

1. THE SYSTEM SHALL return exactly one outcome per case, INVALID, REFUSED or TRANSLATED, each with its plain text and next action, and for TRANSLATED exactly one receiver outcome, RETURNED or ACCEPTED_BY_SIMULATED_CHECK.
2. WHEN the outcome is INVALID or REFUSED THE SYSTEM SHALL return no output model, no simulated return and no repair, with the next action "Choose another case".
3. The return desk SHALL start on its returned screen only for a RETURNED case.

### R46 Returned, not rejected

1. WHERE the app, README or receipt explains "returned" THE SYSTEM SHALL use LS-20: the demo uses "returned" for a simulated instruction sent back by the simulated receiving bank, and real banks may reject such a payment earlier.

## Correctness properties

Property tests (fast-check). They are evidence, not proof. Generators and their limits are stated in design.md.

- **PR1 Money survives:** for any MT amount string (digits, decimal comma, within the field length) and currency, reading and writing keeps the currency and the digits, with no floating point.
- **PR2 Nothing invented:** for F01, F04 and F08 every output path has a provenance record of a valid class.
- **PR3 Decimal round trip (optional, cut first):** any valid MT amount read, written as XML, read back and written as MT equals the original.
- **PR5 No guessed country:** an address with no valid country token never yields `Ctry` without a set-by-person record.
- **PR6 Stop is final:** any INVALID or REFUSED input yields no output model and no XML.
- **PR7 Status follows content:** changing any value of a checked output turns both statuses to "Not checked" until Check runs.
- **PR8 Receipt never lies:** the receipt shows "pass" only when the hash of its output equals the checked hash.
- **PR12 Repair touches only the allowlist (headline):** over generated flat maps holding a creditor block with TwnNm, Ctry or both absent, plus other leaf paths, and any valid choice (a place-list country, with a town row of that country or no town): the test computes its own diff over the union of keys (no production code), and asserts (a) changed paths are a subset of its own literal allowlist; (b) every other path is equal; (c) Ctry equals the chosen code, and TwnNm equals the row's `name` when a town was chosen, else is unchanged; (d) the production check reports the same changed paths and counts. The map always contains `CdtTrfTxInf/Cdtr/Nm` of one to four words of two or more capitals, so a title-case bug always changes it.
- **PR13 Money survives repair:** amount, currency, value date, BICs and UETR are equal before and after any repair.
- **PR14 No repair without confirm:** for any sequence of propose, change-choice and cancel actions without Confirm, the output equals the pre-repair output byte for byte.
- **PR15 No guessed candidate:** every town candidate is a place-list row of the chosen country whose normalized name equals the normalized candidate text; the list is empty for NEVER_SUPPLIED.
- **PR16 Findings are consistent:** every failed path has exactly one finding; an IN_MESSAGE_NOT_IN_OWN_FIELD finding quotes the creditor's last address line with its number, that line matches the R33 pattern and the candidate is the part after the postcode; NEVER_SUPPLIED implies the last line does not match or does not exist. An earlier pattern-like line followed by a street line still gives NEVER_SUPPLIED.

## Cut in K5 (not built)

R3 core-only mode, R11 option F addresses, R14 verify function, R15 XSD validation (and no schema-valid claims), R16 separate unequal-amount result, R20 input size limit, R23 ghost list, R24 instruction sentence, R25 ghost status, R30 standalone note file. PR4, PR9, PR10, PR11. Edge cases A1 to A4, A6 to A8, A10, A12.

## Added from the prepared list

Step A was written from PROMPT A and the steering. I had read the whole prepared file before writing it, so step A was not a blind draft; I used the prepared R numbers from the start so the two lists line up.

Added in step B because PROMPT A and the steering did not state them:

- **R7** absent-default texts for `:52A:` and `:57A:`.
- **R10** constants carry their mapping.md assumption.
- **R18** synthetic-data line (LS-01) and "Made-up example" labels.
- **R21** instruction, not outcome.
- **R27** receipt wording for failed and unchecked states.
- **R28** what each provenance class must hold.
- **R29** edge cases with written expected results.
- **R38a** F04 XML read-back with a test-only XML parser.
- **R44** not the only approach.
- **R46** "returned", not "rejected" (LS-20).
- **PR1, PR2, PR3, PR5, PR6, PR7, PR8, PR12, PR13, PR14, PR15, PR16** (PROMPT A only said "use property-based testing for the invariants").

Tightened in step B (present in step A, text completed from B):

- **R2** the "present in another option is not missing" rule and the `:23B:` CRED check.
- **R22** the exact Edit, Check, Revert sequence and the "Skipped" receiver status.
- **R33** the exact regex, the last-line-only rule and the NEVER_SUPPLIED wording.
- **R37** the A9 counts (29, 3, 26).
- **R38** the per-case oracle that defines "K of 3".
- **R40** the exact country-only texts and next action.
