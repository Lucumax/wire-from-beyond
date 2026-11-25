# Requirements: wire-desk

## Introduction

`wire-desk` is the web UI of Wire from Beyond, called the return desk: a static single-page app (Vite + React + TypeScript strict, approved in tech.md) on top of the `wire-core` library. It opens straight on the made-up returned instruction F04 and takes a person through one screen: the returned instruction, what did not make it into its own field, the repair, the check, how the check was built, and a printable receipt.

The look follows the picked concept "Ledger Desk" v4 (a candlelit back-office desk, parchment ledger card, torn source slip, rust RETURNED stamp, wax seal) and the ceiling image C3. Those are concept images, not product: the layout, type, colour and textures are followed; their data, tabs, chips and labels are not.

Every value, count, finding, candidate, outcome and status shown comes from wire-core's public functions at run time. The UI types no number and no payment value. State is held in memory only.

Sources: `.kiro/steering/*.md`, `.kiro/specs/wire-core/*`, `docs/locked-strings.md`, and the prepared files read on Walter's instruction: `02_SPEC_wire-board_PASTE.md` (U-rules), `PICK_SHEET_K5.md` (annotations 1 to 3 and Walter's decision), `optA_ledger_desk_v4.html` (structure, tokens, states) and `optA_v4/ASSETS.md`. U numbers are kept; gaps are U-rules CUT in K4 or K5.

## Glossary

- **First view**: what is visible without scrolling at a given viewport (1440 x 900 desktop, 390 x 844 phone).
- **Payment card**: the parchment ledger card with amount, currency, beneficiary, value date, reference, RETURNED stamp and reason.
- **Source slip**: the torn slip showing the old message's beneficiary lines with line numbers.
- **Empty box**: the Town or Country box of the new format while it has no value.
- **Check panel**: the result of the nothing-else-changed check and the simulated receiver check.
- **Plain zone**: the payment card, source slip, empty boxes, repair panel, check panel and refused screen. The detail panel, the table view and the receipt are not in the plain zone.
- **Core**: `src/core/*` public exports (pipeline, places, repair, status, preservation, receiver, receipt, xml, strings, allowlist is NOT read by the UI except through core functions).

## Requirements

### U1 Opens on F04

1. WHEN a person opens the app THE SYSTEM SHALL show the F04 case on its returned screen at once, with no chooser first.
2. THE SYSTEM SHALL show the quiet line `Made-up example · Simulated receiver · Nothing is sent.` (LS-21, middle dots U+00B7) under the payment card, small and calm, and no row of chips on the first view.
3. THE SYSTEM SHALL offer a "Change case" control in the header that opens the three cases, each named by its outcome: "Returned: no town or country" (F04), "Returned: the town was never supplied" (F08), "Refused: a charges line the app does not read" (F07), never by a test ID or file name.

### U2 Returned screen first

1. WHEN the core's outcome is TRANSLATED and the simulated receiver returns it THE SYSTEM SHALL show the payment card, the RETURNED stamp, the plain reason and the quiet line before the findings, the repair or the check.
2. WHEN the outcome is INVALID or REFUSED THE SYSTEM SHALL show U7 instead and never a returned screen.

### U4 Provenance in the detail panel and table view

1. THE SYSTEM SHALL show each output path's provenance class, rule, source and note (from the core's `Translation.provenance`) in the one detail panel and in the table view, and nowhere in the plain zone.

### U5 Findings in plain words

1. WHEN the core returns findings THE SYSTEM SHALL show each one next to its empty box in plain words (the core's finding text) and SHALL NOT show "repaired" until each failed path is set by a person or left unresolved.

### U6 Break it: edit, Not checked, Check, Revert, Check

1. THE SYSTEM SHALL offer Edit on the settlement amount row only (`CdtTrfTxInf/IntrBkSttlmAmt`, shown as "Amount"); the instructed amount is not editable. The edit field accepts a decimal string and keeps it a string.
2. WHEN the person edits the amount THE SYSTEM SHALL at once show "Not checked" for both results and no new result (core `editValue`, `visibleStatus`).
3. WHEN the person then presses Check THE SYSTEM SHALL show the core's result only (core `runCheck`): a red FAILED row with a text label reading `FAILED. Amount: <ccy> <before> to <ccy> <after>, not on the repair list` with both values exactly as the core holds them (no thousands separator, no rounding), the counts line `<K> unchanged. <M> changed: <R> by you, <M−R> not on the repair list.`, and the simulated receiver as `Skipped (the nothing-else-changed check failed)`, never a pass.
4. THE SYSTEM SHALL place Revert on or right beside the FAILED row, and the row and Revert SHALL both be fully visible without sideways scrolling at 1440 x 900 and at 390 x 844.
5. WHEN the person presses Revert THE SYSTEM SHALL restore the value (core `revert`), show "Not checked" for both results, and show a pass again only after Check.
6. For the F04 test edit "310.00" to "3100.00" the screen SHALL read `26 unchanged. 3 changed: 2 by you, 1 not on the repair list.` with 29 ticks, all figures taken from the core.

### U7 Refused and invalid screen

1. WHEN the outcome is REFUSED or INVALID THE SYSTEM SHALL show the limitation in plain words with no tag codes and no "core subset", the sentence "... so the translation stopped. Nothing was changed.", and the next action "Choose another case" (which opens the case list), and SHALL show no payment card, no repair and no check. Never a blank screen.
2. THE SYSTEM SHALL keep the core's exact limitation (tag, line and text, for F07 ":71A: on line 16" and "BEN needs :71F:, outside the core subset") behind a keyboard-accessible "Technical detail" toggle, outside the plain zone. (Changed Nov 24 from Walter's review of the T8 screens; the earlier F07 heading named "BEN needs :71F:" in the first view.)
3. For F07 the heading SHALL read "Refused: this payment uses a charges option the app does not read".

### U8 Table view and contrast

1. THE SYSTEM SHALL provide a plain table view, one control away from every screen, holding the findings, every output path with before and after values and provenance, the changed and unchanged paths and both results. [ACCESSIBILITY]
2. THE SYSTEM SHALL meet WCAG AA contrast (4.5:1 normal text, 3:1 large text and UI component borders) in both themes, checked by a test that computes the ratios of the token pairs actually used.

### U9 Run labels

1. THE SYSTEM SHALL show an "About this run" native `<details>` element in the header, reachable and opened by keyboard, holding WORLD: SYNTHETIC, RUN: LIVE, READER: RULE-BASED, RECEIVER: SIMULATED, each with one plain sentence ("Every case is invented." "This ran in your browser just now." "Rules, no AI model, read the message." "The receiving bank here is simulated. Nothing is sent.").
2. THE SYSTEM SHALL show the compact line `Ran in this browser · Rule-based reader · Simulated receiver` on the check panel and on the "How this check was built" strip.
3. WHILE a replayed or precomputed result is shown THE SYSTEM SHALL show RUN: REPLAY on that frame. (The shipped app has no replay.)

### U11 No third-party marks

1. THE SYSTEM SHALL NOT use Swift logos or screenshots of third-party sites. [LEGAL]

### U12 Flow order

1. THE SYSTEM SHALL show on one screen, in this order: the returned instruction, what did not make it into its own field, the repair, the check, the "How this check was built" strip and the print control, with one primary control per step.

### U14 to U16 Printable receipt (built in vibe mode, see tasks.md)

1. U14: THE SYSTEM SHALL offer "Print repair receipt", which prints a receipt view built from the core's `buildReceipt` content with print CSS. There is no download.
2. U15: WHEN the shown output was edited and not checked again THE SYSTEM SHALL show "Not checked" on the receipt and no carried-over pass. WHEN the check failed THE SYSTEM SHALL show "Nothing-else-changed: FAILED" with the path, both values and the counts, and the receiver as skipped.
3. U16: WHEN the town is left unresolved THE SYSTEM SHALL put that in the receipt's first line (the core's `firstLine`).

### U18 Payment card

1. THE SYSTEM SHALL show amount, currency, beneficiary name, value date and reference exactly as the core's output model holds them (F04: "USD 310.00", "ALBERTO DAS ALMAS", "2026-11-05", "INVOICE 2026-119"), the RETURNED stamp, and the core's reason text "Returned: beneficiary address incomplete (made-up example)".
2. THE SYSTEM SHALL NOT name a town on the card. THE SYSTEM SHALL NOT show a return code unless the core marks it verified, and then labelled "illustrative".

### U19 Side by side

1. THE SYSTEM SHALL show the old message's creditor lines (from the core's parsed `:59:` field, with line numbers) on the source slip beside the new format's Town and Country boxes.
2. WHEN the town finding is IN_MESSAGE_NOT_IN_OWN_FIELD THE SYSTEM SHALL highlight the line it quotes (F04: line 13, "4000-001 PORTO"). WHEN it is NEVER_SUPPLIED THE SYSTEM SHALL show no highlight (F08). The country finding adds no highlight.

### U20 Repair panel (F04)

1. WHEN the person presses "Review address" THE SYSTEM SHALL show a country selector with nothing preselected and the core's hint line, then the town candidates the core returns for the chosen country (zero is said plainly), then a Confirm button whose label is the core's proposal label ("Confirm Porto and PT"), and Cancel.
2. Before Confirm and after Cancel nothing in the output SHALL change. A refused proposal SHALL show the core's message and change nothing.
3. After Confirm both boxes SHALL show their values with the chip SET BY A PERSON, and nothing else on the screen moves.

### U21 Check panel

1. WHEN a repair is confirmed THE SYSTEM SHALL start a check session (core `startSession`, `runCheck`) and show: "Compared with the original translation"; one big counts line (`<K> unchanged. <M> changed, both by you.` for two set paths, `<K> unchanged. 1 changed, by you.` for one); one tick per compared path; the simulated receiver result with "Nothing is sent." next to any pass; LS-19; the compact provenance line (U9.2); an expandable full table of every path before and after; and the build line "Expected values prepared independently of the translation: checked in the build, K of 3 cases" taken from the build-time coverage result, never shown for an edited output.
2. All counts SHALL come from the core's `PreservationResult`; R SHALL be the number of paths in the core's confirmation record.

### U22 Country-only screen (F08)

1. WHEN the town finding is NEVER_SUPPLIED THE SYSTEM SHALL show the core's two no-town lines, no candidate list, a country selector and the core's country-only Confirm label ("Confirm country PT only; the town stays unresolved").
2. After Confirm THE SYSTEM SHALL show Country with SET BY A PERSON, Town as "left unresolved", the check with one changed path, and "Still returned: the town is missing. Next: ask the sender for the town." built from the core's `afterRepairStatus`.

### U23 Plain language

1. THE SYSTEM SHALL NOT show, in the plain zone, field names or jargon: `TwnNm`, `Ctry`, `CdtTrfTxInf`, `GrpHdr`, any `/`-joined path string, `pacs.008`, `MT103`, `UETR`, `BIC`, `allowlist`, `provenance`, `absent-default`. Labels are plain words: "Town", "Country", "Review address", "Amount", "Value date", "Reference".
2. A test SHALL render the first view of F04, F08 and F07 and fail if any of those words appears in the plain zone's text or accessible names.

### U24 Honest labels

1. THE SYSTEM SHALL show "Made-up example" on every case and "Nothing is sent." next to any pass. All UI strings SHALL pass the wire-core banned-phrase check (R42) with its two exact exceptions; the UI's strings are added to that test.

### U25 Subtitle

1. THE SYSTEM SHALL show under the product name the subtitle "Repair a returned payment instruction, and check that nothing else changed." (LS-12) on wide screens.

### U26 Themes

1. THE SYSTEM SHALL ship light and dark token sets as CSS custom properties on `:root` with a `[data-theme]` override, start from prefers-color-scheme, and offer a keyboard-reachable toggle in the header. The choice is held in memory only.
2. Rust SHALL be used for large marks only (stamp, borders, icons); labels and body text use text tokens.

### U27 How this check was built

1. THE SYSTEM SHALL show under the check three cards: the spec requirement (wire-core R37, `.kiro/specs/wire-core/requirements.md`), the property test (PR12, `src/core/repair.property.test.ts`) and the hook (HK1, `.kiro/hooks/hk1-fixture-guard.json` with `scripts/guard-fixtures.mjs`). A test SHALL fail if any named path does not exist in the repo.

### U28 Glossary line

1. THE SYSTEM SHALL show LS-20 (what "returned" means here) in the footer, with LS-03 and LS-10.

## Must-have moments (each has its own test)

### U29 The stamp lands

1. WHEN the returned screen first shows THE SYSTEM SHALL play the RETURNED stamp landing on the payment card once, in under 0.5 s.
2. WHILE prefers-reduced-motion is set THE SYSTEM SHALL show the stamp in place with no animation.

### U30 The empty boxes glow

1. WHILE Town or Country is empty THE SYSTEM SHALL draw that box with the cold blue-green glow.
2. WHEN a box gets a value (set by a person) THE SYSTEM SHALL fade its glow out; WHILE prefers-reduced-motion is set the glow is static and is removed at once. A box left unresolved keeps a static (non-pulsing) cold border with the text "left unresolved".

### U31 The check lands

1. WHEN a check passes THE SYSTEM SHALL show one big line with the core's counts, a row of small ticks (one per compared path, changed paths marked) that fills in left to right, then "Passes this simulated check. Nothing is sent." and the wax seal.
2. WHILE prefers-reduced-motion is set the ticks and the seal SHALL appear at once.

### U32 Break it

1. The U6 sequence SHALL be one test that walks Edit, Not checked, Check (FAILED in red with path label, both values and Revert beside it), Revert, Not checked, Check (pass), asserting every figure against the core's result.

### U33 Repaired stamp

1. WHEN the simulated receiver passes the repaired output THE SYSTEM SHALL fade the RETURNED stamp to about a quarter opacity (0.25); WHEN a later edit makes the status "Not checked" the stamp SHALL return to full opacity.

## Quality and gates

### U34 Keyboard and motion

1. THE SYSTEM SHALL allow the whole flow (Change case, About this run, theme, Review address, country, town, Confirm, Cancel, Edit, Check, Revert, details, table view, print) by keyboard, with visible focus rings and focus moved to the new section's heading after each step.
2. THE SYSTEM SHALL honour prefers-reduced-motion for every animation (stamp, glow, ticks, seal, candle flicker).

### U35 Phone and desktop fit

1. At 1440 x 900 and at 390 x 844 the F04 first view SHALL show source line 13 ("4000-001 PORTO"), both empty boxes and the "Review address" button without scrolling.
2. At 390 px THE SYSTEM SHALL use 16 px gutters and have no sideways scrolling in any state.
3. A fit-check script SHALL measure these in a real browser and save screenshots of the F04 first view at both sizes to `docs/screens/` (visual gate of task 1).

### U36 Static, local, honest

1. THE SYSTEM SHALL make no network request while translating, checking or repairing; fonts and textures are served from the app's own files (no Google Fonts).
2. THE SYSTEM SHALL invent no value: every value comes from the core. Any placeholder in a prototype carries a visible `mock` marker and is removed before recording.
3. Textures in `public/assets/` are listed in NOTICE.md as AI-generated concept textures.

### U37 Capture scenes (added Nov 24 for the demo film)

1. WHEN the address carries `?scene=<name>` with a known name (`f04-returned`, `f04-review`, `f04-repaired`, `f04-failed`, `f04-reverted`, `f08`, `f07`) THE SYSTEM SHALL reach that state by replaying the same reducer actions a person clicks, through wire-core, never by typed-in values (the one test edit "3100.00" is the person's own input).
2. WHILE a scene's state is shown unchanged THE SYSTEM SHALL show RUN: REPLAY on the frame (the quiet line area, or the refused screen) and in "About this run" instead of RUN: LIVE (U9.3).
3. WHEN the person changes anything other than the view (theme, table view, case list, detail panel) THE SYSTEM SHALL drop the replay label.
4. WITHOUT the parameter, or with an unknown scene name, THE SYSTEM SHALL behave exactly as before.
5. Each scene SHALL equal the state reached by clicking (a test compares the main screen text), the stamp landing and the ticks filling SHALL run once per load, and both are off with reduced motion.

## Cut (not built)

U3 board view, U10 downloads, U13 ghost list, U17 board secondary. Also cut: planchette animation, Markdown twin, gallery, paste box, partial mode, returns queue (on hold).

## U-rules taken from the prepared file

Taken from `02_SPEC_wire-board_PASTE.md` (REQUIREMENTS B) and rewritten in EARS by me: U1, U2, U4, U5, U6, U7, U8, U9, U11, U12, U14, U15, U16, U18, U19, U20, U21, U22, U23, U24, U25, U26, U27, U28.

New in this spec, from Walter's brief of Nov 24 and the pick sheet annotations: U29 to U33 (the must-have moments), U34 (keyboard and motion, from PROMPT A and tech.md), U35 (fit and the visual gate, from annotation 1 and the brief), U36 (static and honest, from PROMPT A rules and ASSETS.md).

Changed from the prepared text: U23 adds the field names and "allowlist" from Walter's plain-language rule and a test; U21's build line says "K of 3 cases" (the wire-core coverage line); U27 uses the real repo paths (the mockup's `tests/repair.property.test.ts` and `fixture-guard.kiro.hook` do not exist).
