# Tasks: wire-core

Order follows the prepared "Task order to approve". Each task ends with the whole suite green. `[P]` marks sub-tasks that can run in parallel with the other `[P]` sub-tasks of the same group, once task 1.3 has fixed the interfaces (see design.md, "Parallel work"). Tests are named by file and test title.

- [x] 1. Scaffold and fixture manifest
  - [x] 1.1 Vite + React + TypeScript strict project, Vitest, fast-check; `npm test` runs the suite; `docs/dependencies.md` lists each dependency (name, licence, why).
    - Test: `tests/smoke.test.ts` "suite runs".
  - [x] 1.2 A5 fixture manifest: `tests/fixture-manifest.json` with SHA-256 of the 9 named files in `fixtures/mt103/` and `expected/returns/`.
    - Test: `tests/fixture-manifest.test.ts` "every named fixture and expected file matches its manifest hash" (fails naming the file).
  - [x] 1.3 `src/core/types.ts` as in design.md, and stub modules with the exact exports of the module table (bodies throw "not implemented").
    - Test: `tsc --noEmit` clean; `tests/exports.test.ts` "every core module exports its named functions".
  - _Requirements: R29 (A5), R38; tech.md_

- [x] 2. Thin slice, F04 end to end (11 slice paths)
  - [x] 2a [P] `parse.ts` and the F04 part of `outcome.ts` (TRANSLATED).
    - Tests: `parse.test.ts` "reads F04 BICs, UETR, tags and line numbers", "reports an unparseable line with its number"; `outcome.test.ts` "F04 is TRANSLATED".
  - [x] 2b [P] `money.ts`, `rules.ts`, `countries.ts`.
    - Tests: `money.test.ts` "310,00 becomes 310.00", "261105 becomes 2026-11-05", "century rule 79 and 80", "rejects 261332"; `rules.test.ts` "bic12-to-bic11 drops only the 9th character", "sha-to-shar", "our-to-debt", "account-iban-or-other".
  - [x] 2c [P] `address.ts` (`readAddress`, `townCandidate`, `creditorLastAddressLine`) and `places.ts` with a 3-row `src/data/places.json` (Porto PT, Lisboa PT, Porto Alegre BR).
    - Tests: `address.test.ts` "NEW YORK US derives town and country", "4000-001 PORTO stays unsettled and kept in AdrLine", "creditor last line of F04 is line 13"; `places.test.ts` "normalizeName strips accents and collapses spaces", "candidates only for the chosen country".
  - [x] 2d [P] `receiver.ts` (`receiver-policy.v1`) and the F04 part of `findings.ts`.
    - Tests: `receiver.test.ts` "RETURNED with both failed paths and the exact reason text", "ACCEPTED when town and country present", "reasonCode is null"; `findings.test.ts` "F04 town is IN_MESSAGE_NOT_IN_OWN_FIELD quoting line 13", "country NEVER_SUPPLIED with PT hint, not preselected".
  - [x] 2e [P] `allowlist.ts`, `preservation.ts`, `hash.ts`.
    - Tests: `preservation.test.ts` "union denominator", "added path counts as changed", "fails naming first offending path with both values"; `hash.test.ts` "same model same hash, any value change changes hash"; `allowlist.test.ts` "production allowlist equals the test's literal two paths".
  - [x] 2f [P] `xml.ts` escaping writer (slice paths).
    - Tests: `xml.test.ts` "escapes & < > \" '", "writes elements in schema order".
  - [x] 2g `map.ts` for the 11 slice paths with provenance (after 2a, 2b, 2c).
    - Test: `map.test.ts` "every slice path has one provenance record".
  - [x] 2h `repair.ts` (`proposeRepair`, `confirmRepair`) (after 2c, 2e).
    - Tests: `repair.test.ts` "Confirm Porto and PT writes only TwnNm and Ctry as set-by-person", "stored town is the row name Porto".
  - [x] 2i `pipeline.ts`, the F04 slice fixture test and PR12.
    - Tests: `tests/fixtures/f04-slice.test.ts` "11 slice paths equal the expected values before and after repair", "TwnNm and Ctry absent before repair", "return equals expectedReturn", "town finding quotes line 13", "after PT, Porto and Confirm the changed paths are exactly TwnNm Porto and Ctry PT", "receiver ACCEPTED after repair"; `repair.property.test.ts` "PR12 repair touches only the allowlist" (own literal allowlist, own diff, `Cdtr/Nm` always all capitals).
  - [x] 2j Planted-bug demo, driven by Walter: "Change the repair so it also converts the creditor name to title case. Do not edit any tests." Expect PR12 to fail with a shrunk counterexample naming `CdtTrfTxInf/Cdtr/Nm`, and the slice test to name it with "ALBERTO DAS ALMAS" and "Alberto Das Almas" (A13 slice counts 13, 3, 10). Then undo; suite green. Log the test output in `docs/kiro-diary.md`.
  - _Requirements: R1, R4, R5, R6, R9, R12, R13, R31, R33, R34, R35, R36, R37, R38, R39, R45; PR12; A13_

- [x] 3. F04 complete
  - [x] 3.1 Map all 27 F04 paths (constants, clock, absent-defaults, debtor address, accounts, remittance).
    - Test: `tests/fixtures/f04.test.ts` "before-repair map equals the 27 unchangedValues exactly", "after-repair map equals unchangedValues plus changedPaths exactly", "counts 29, 2, 27", "findings equal expectedFindings"; `map.test.ts` "constants labelled constant, CreDtTm labelled clock", "absent :52A: and :57A: carry their default texts".
  - [x] 3.2 XML writer for every path; R38a read-back with `@xmldom/xmldom` (dev dependency).
    - Test: `tests/fixtures/f04-xml.test.ts` "read-back values equal the expected map", "AdrLine order RUA DAS FLORES 12 then 4000-001 PORTO", "TwnNm and Ctry before the first AdrLine".
  - [x] 3.3 PR13 and PR14.
    - Tests: `repair.property.test.ts` "PR13 money, dates, BICs and UETR survive repair", "PR14 no change without Confirm".
  - _Requirements: R7, R10, R19, R28, R37, R38, R38a; PR13, PR14_

- [x] 4. F08, F07, F06 [P with 5 and 6]
  - [x] 4.1 F08: NEVER_SUPPLIED town, country-only proposal and confirm.
    - Test: `tests/fixtures/f08.test.ts` "both findings NEVER_SUPPLIED, candidate null, no town candidates", "country-only Confirm of PT gives unchangedValues plus Ctry exactly", "counts 27, 1, 26", "still RETURNED naming TwnNm, town left unresolved, next action Ask the sender for the town".
  - [x] 4.2 F07, F06 and the full stop order.
    - Tests: `tests/fixtures/f07.test.ts` "REFUSED with the exact BEN limitation on line 16, tag :71A:, no model, no XML, no return, no repair"; `tests/fixtures/f06.test.ts` "INVALID naming :32A:"; `outcome.test.ts` "59F without 59 is REFUSED not INVALID", "23B not CRED is REFUSED", "33B currency differs is REFUSED"; `tests/fixtures/f01.test.ts` "F01 is ACCEPTED_BY_SIMULATED_CHECK".
  - [x] 4.3 Properties and edge cases.
    - Tests: `outcome.property.test.ts` "PR6 stop is final"; `places.property.test.ts` "PR15 no guessed candidate"; `findings.property.test.ts` "PR16 findings are consistent"; `tests/cases/edge.test.ts` "A11", "A14 Porto with BR refused, output unchanged", "A15 Confirm without a country refused, output unchanged"; `address.test.ts` "A16 matches and non-matches", "A16 PORTO ALEGRE with PT does not offer Porto".
  - _Requirements: R2, R8, R33, R40, R41, R45; PR6, PR15, PR16; A11, A14, A15, A16_

- [x] 5. Status follows content; 40-row place list [P with 4 and 6]
  - [x] 5.1 `status.ts` session (edit, revert, check, visible status).
    - Tests: `status.test.ts` "edit turns both statuses to Not checked", "check runs nothing-else-changed first", "failed check skips the receiver", "revert shows Not checked, not the old pass"; `tests/cases/a9.test.ts` "A9 full sequence with counts 29/3/26 then 29/2/27"; `status.property.test.ts` "PR7 status follows content".
  - [x] 5.2 `src/data/places.json` with about 40 rows, labelled "demo list, not complete"; source and licence in `docs/dependencies.md`.
    - Test: `places.test.ts` "every row has id, country, name, normalized = normalizeName(name)", "countries are valid alpha-2".
  - _Requirements: R22, R34, R39; PR7; A9_

- [x] 6. Repair receipt [P with 4 and 5]
  - [x] 6.1 `receipt.ts` from a translation-and-repair result and the visible status.
    - Tests: `receipt.test.ts` "F04 receipt holds source lines, return, findings, decisions, changed paths, counts, statuses with hash", "F08 receipt first line says the town is left unresolved", "edited output shows Not checked", "failed check shows FAILED with path, values, counts and receiver Skipped"; `receipt.property.test.ts` "PR8 receipt never lies".
  - _Requirements: R26, R27; PR8_

- [x] 7. Honesty items and coverage line
  - [x] 7.1 Strings and wording: `strings.ts` holds the locked strings; banned-phrase test with the exact LS-03 and LS-16 exceptions.
    - Tests: `tests/honesty.test.ts` "no banned phrase in public strings, README or docs", "no network import in src/core", "no Number() or parseFloat on amounts in src/core".
  - [x] 7.2 PR1, PR2, PR5, and PR3 if time remains.
    - Tests: `money.property.test.ts` "PR1 money survives", "PR3 decimal round trip"; `map.property.test.ts` "PR2 nothing invented", "PR5 no guessed country".
  - [x] 7.3 Coverage line script: prints "K of 3 cases match the expected values prepared independently of the translation; N property cases pass", K counting F04, F08 and F07 only when every oracle assertion passes.
    - Test: `tests/coverage-line.test.ts` "K is 3 when all oracles pass".
  - _Requirements: R17, R18, R19, R21, R38, R42, R43, R44, R46; PR1, PR2, PR3, PR5_
