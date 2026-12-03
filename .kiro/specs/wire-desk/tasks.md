# Tasks: wire-desk

Each task ends with the whole suite green, `npx tsc --noEmit` clean and `npm run fit-check` passing for the states it touches. `[P]` marks tasks that can run in parallel with the other `[P]` tasks of the same group (design.md, "Parallel work"). Tests are named by file and title.

- [x] 1. App shell and the F04 hero at 1440 and 390 (visual gate)
  - [x] 1.1 Dev dependencies: jsdom, @testing-library/react, @testing-library/user-event, @testing-library/jest-dom, playwright-core, @fontsource/newsreader, @fontsource/courier-prime; verify Edge is installed for the fit check; record every package in `docs/dependencies.md`.
    - Test: `tests/ui/setup.test.tsx` "renders in jsdom".
  - [x] 1.2 `tokens.css` (both themes), base styles, desk background, `ThemeToggle`, `AboutRun`, `Brand`, subtitle; `desk.ts` state and `selectors.ts` (frozen after this task); `App.tsx` with a stub for every component.
    - Tests: `selectors.test.ts` "card view takes amount, currency, beneficiary, date and reference from the core", "slip highlights only the town finding's line"; `ThemeToggle.test.tsx` "starts from prefers-color-scheme and toggles by keyboard"; `AboutRun.test.tsx` "details holds the four labels and opens by keyboard".
  - [x] 1.3 `PaymentCard` with `Stamp` (U18, U29), `QuietLine` (U1.2), `SourceSlip` (U19), `AddressBoxes` empty state with glow (U30), the "Review address" button.
    - Tests: `PaymentCard.test.tsx` "USD 310.00 to ALBERTO DAS ALMAS from the core, no town named", "stamp lands once", "no stamp animation with reduced motion"; `SourceSlip.test.tsx` "line 13 4000-001 PORTO highlighted for F04"; `AddressBoxes.test.tsx` "both boxes empty and glowing"; `QuietLine.test.tsx` "LS-21 exact text".
  - [x] 1.4 Plain-language test for the first view (U23) and `scripts/fit-check.mjs` (U35).
    - Tests: `tests/ui/plain-language.test.tsx` "F04 first view has no field names or jargon"; fit check "F04 first view at 1440x900 shows line 13, both boxes and Review address", same at 390x844, "no sideways scroll at 390".
  - [x] 1.5 Visual gate: save `docs/screens/f04-first-view-1440x900-dark.png`, `...-390x844-dark.png` and the light versions; Walter compares them with the design.
  - _Requirements: U1, U2, U12, U18, U19, U23, U25, U26, U29, U30, U35, U36_

- [x] 2. Repair panel, F04 and F08 modes [P with 5 and 6]
  - [x] 2.1 `RepairPanel`: country select (nothing preselected, hint line, names from `Intl.DisplayNames`), town select from `placeCandidates`, Confirm label from `proposeRepair`, Cancel; refusal messages from the core.
    - Tests: `RepairPanel.test.tsx` "nothing preselected and the PT hint shown", "PT offers Porto only", "BR offers no town and says so", "Confirm reads Confirm Porto and PT", "Cancel leaves the output unchanged", "F08 offers country only with the core's label".
  - [x] 2.2 Boxes fill in place with SET BY A PERSON; glow fades (U30); "left unresolved" for F08.
    - Tests: `AddressBoxes.test.tsx` "Town Porto and Country PT set by a person after Confirm", "glow fades as each box is set", "F08 town left unresolved".
  - _Requirements: U5, U20, U22, U30_

- [x] 3. Check panel and break it [P with 4, after 2]
  - [x] 3.1 `CheckPanel`: counts line, ticks (one per compared path), receiver row with "Nothing is sent.", seal, LS-19, compact provenance line, full comparison table, build line.
    - Tests: `CheckPanel.test.tsx` "27 unchanged. 2 changed, both by you. from the core", "29 ticks, 2 marked by you", "passes this simulated check, Nothing is sent, seal shown", "build line hidden for an edited output".
  - [x] 3.2 `AmountRow`, `FailRow` with Revert beside it; the U6 sequence; stamp fade (U33).
    - Tests: `tests/ui/break-it.test.tsx` "Edit, Not checked, Check FAILED 26/3 with both values and Revert beside it, Revert, Not checked, Check pass"; `PaymentCard.test.tsx` "stamp fades to 0.25 on pass and returns on Not checked"; fit check "FAILED row and Revert visible at 1440x900 and 390x844".
  - _Requirements: U6, U21, U31, U32, U33, U9.2_

- [x] 4. Change case, F08 and F07 screens [P with 3, after 2]
  - [x] 4.1 `ChangeCase` dialog with the three outcome names; switching resets the state from `runCase`.
    - Tests: `ChangeCase.test.tsx` "three cases named by outcome, no IDs", "choosing F08 shows its returned screen".
  - [x] 4.2 F08: no highlight, no-town lines, country-only flow, "Still returned: the town is missing. Next: ask the sender for the town." from `afterRepairStatus`.
    - Tests: `tests/ui/f08.test.tsx` "no highlight on the slip", "country-only Confirm, 26 unchanged. 1 changed, by you.", "still returned with the next action".
  - [x] 4.3 `RefusedScreen` for F07.
    - Tests: `RefusedScreen.test.tsx` "F07 refused heading, limitation with tag :71A: and line 16, Choose another case opens the list, no card, repair or check".
  - _Requirements: U1.3, U2.2, U7, U19.2, U22_

- [x] 5. Detail panel and table view [P with 2 and 6]
  - [x] 5.1 `DetailPanel` dialog: path, value, class, rule, source, note from the core's provenance.
    - Tests: `DetailPanel.test.tsx` "opens from a row by keyboard and shows the creditor agent's absent-default note".
  - [x] 5.2 `TableView`: findings, every path before and after with provenance, changed paths, both results.
    - Tests: `TableView.test.tsx` "one row per output path with its class", "shows Not checked after an edit".
  - _Requirements: U4, U8.1_

- [x] 6. Evidence strip, footer and build line [P with 2 and 5]
  - [x] 6.1 `EvidenceStrip` (R37, PR12, HK1 with real paths), compact provenance line; `Footer` (LS-20, LS-03, LS-10); `scripts/build-status.mjs` and the `prebuild` step.
    - Tests: `EvidenceStrip.test.tsx` "every named path exists in the repo"; `Footer.test.tsx` "LS-20 exact text"; `tests/build-status.test.ts` "writes k and the line from the coverage result".
  - _Requirements: U9.2, U21 (build line), U27, U28_

- [x] 7. Printable receipt (vibe mode, outside the spec flow)
  - [x] 7.1 One vibe-mode chat session of about 15 minutes: paste U14 to U16, build `ReceiptView` (print CSS) from `buildReceipt`, then run the tests. Log it in `docs/kiro-diary.md` as the vibe session.
    - Tests: `ReceiptView.test.tsx` "F04 receipt after a pass", "edited output shows Not checked", "F08 first line says the town is left unresolved".
  - _Requirements: U14, U15, U16_

- [x] 8. Quality pass over every state
  - [x] 8.1 Keyboard path and focus moves (U34); reduced motion everywhere; contrast test (U8.2); plain-language and banned-phrase tests over every state of F04, F08 and F07 (U23, U24); final fit check and screenshots of returned, repaired, failed and refused states in both themes.
    - Tests: `tests/ui/keyboard.test.tsx` "whole F04 flow by keyboard"; `tests/ui/motion.test.tsx` "no animation classes with reduced motion"; `tests/ui/contrast.test.ts` "every text pair meets AA in both themes"; `tests/ui/plain-language.test.tsx` "no jargon in any state"; `tests/ui/banned.test.tsx` "no banned phrase in any UI state".
  - _Requirements: U8.2, U23, U24, U34, U35_
