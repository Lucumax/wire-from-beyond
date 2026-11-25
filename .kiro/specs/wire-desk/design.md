# Design: wire-desk

## Overview

A static React 19 app in `src/ui/`, built by Vite into `dist/`. It imports the three shipped fixture texts at build time (Vite `?raw`), runs them through wire-core in the browser, and keeps all state in memory. It never reads `src/core/allowlist.ts`, never computes a diff or a count, and never types a payment value.

```
fixtures/mt103/*.txt (?raw, read-only) ─► runCase(text, instant) ─► DeskState (useReducer, memory only)
                                                                      │
       selectors (pure: state ─► view models) ◄───────────────────────┘
                 │
  Header · PaymentCard · SourceSlip · AddressBoxes · RepairPanel · CheckPanel · RefusedScreen
  EvidenceStrip · Footer · DetailPanel · TableView · ReceiptView (print only)
```

## How the UI calls wire-core

| UI step | Core call | What the UI shows from it |
|---|---|---|
| Open or change case | `runCase(text, instant)` | outcome, `translation.model`, `parsed` (`:59:` lines), `receiver`, `findings` |
| Choose country | `placeCandidates(PLACES, country, townFinding.candidateText)` | town options (zero said plainly) |
| Any choice change | `proposeRepair(translation, findings, choice, PLACES)` | Confirm label or refusal message |
| Confirm | `confirmRepair(translation, proposal, PLACES, instant)`, then `startSession(before, after)` and `runCheck(session, RECEIVER_POLICY_V1)` | boxes with SET BY A PERSON; check panel |
| After repair | `afterRepairStatus(after, receiverResult)` | "left unresolved", "Still returned ...", next action |
| Edit amount | `editValue(session, 'CdtTrfTxInf/IntrBkSttlmAmt', draft)` | "Not checked" via `visibleStatus` |
| Check | `runCheck(session, RECEIVER_POLICY_V1)` | counts, ticks, FAILED row, receiver row via `visibleStatus` |
| Revert | `revert(session)` | "Not checked" via `visibleStatus` |
| Detail panel, table | `translation.provenance`, `PreservationResult.changedPaths` | path, value, class, rule, source, note |
| Receipt | `buildReceipt(input)`, `escapeXmlText` (React escapes too) | receipt sections |
| Strings | `LS`, `TEXT`, `hintText`, `confirm*Label` from `strings.ts` | locked wording |

The UI reads statuses ONLY through `visibleStatus(session)`; it never reads `session.checked` directly. The clock: `App` takes an `instant` prop; `main.tsx` passes `new Date().toISOString()` once at start; tests pass `2026-11-02T09:00:00Z`.

## State (memory only, `src/ui/state/desk.ts`, written in task 1 and then frozen)

```ts
type CaseKey = 'F04' | 'F08' | 'F07';
type Stage = 'returned' | 'reviewing' | 'repaired';

interface DeskState {
  instant: Instant;
  caseKey: CaseKey;
  result: CaseResult;                    // from runCase
  stage: Stage;
  choice: RepairChoice;                  // { country: null, placeEntryId: null } at start
  repaired: { translation: Translation; record: ConfirmationRecord } | null;
  session: CheckSession | null;
  draftAmount: string | null;            // non-null while the amount field is open
  theme: 'light' | 'dark';               // initial from prefers-color-scheme
  detailPath: LeafPath | null;
  tableOpen: boolean;
  caseListOpen: boolean;
}

type DeskAction =
  | { type: 'selectCase'; caseKey: CaseKey } | { type: 'review' }
  | { type: 'chooseCountry'; country: string | null } | { type: 'chooseTown'; placeEntryId: string | null }
  | { type: 'confirm' } | { type: 'cancel' }
  | { type: 'startEdit' } | { type: 'setDraft'; value: string } | { type: 'applyEdit' }
  | { type: 'check' } | { type: 'revert' }
  | { type: 'openDetail'; path: LeafPath } | { type: 'closeDetail' }
  | { type: 'toggleTable' } | { type: 'toggleTheme' } | { type: 'openCaseList' } | { type: 'closeCaseList' };
```

`deskReducer` calls only the core functions in the table above. Nothing is written to localStorage, cookies or the URL.

### Selectors (`src/ui/state/selectors.ts`, pure, unit-tested without a DOM)

- `cardView(state)`: amount and currency (`IntrBkSttlmAmt`, `@Ccy`), beneficiary (`Cdtr/Nm`), value date (`IntrBkSttlmDt`, shown as the core string), reference (`RmtInf/Ustrd`), reason (`receiver.reasonText`), stamp opacity (1, or 0.25 when the visible receiver status is ACCEPTED).
- `slipView(state)`: the `:59:` lines after the account line, each `{ lineNo, text, highlighted }`, highlighted only for the town finding's `sourceLineNumber`.
- `boxesView(state)`: Town and Country, each `{ value | null, setByPerson, leftUnresolved, findingText[], hint? }`.
- `checkView(state)`: from `visibleStatus`: `notChecked`, `pass`, counts, `ticks[]` (one per compared path in sorted order, `kind: unchanged | byYou | offending`), `failRow { label, ccy, before, after }`, receiver row text, `byYou = Object.keys(record.values).length`.
- `PLAIN_LABELS`: plain names for the few paths the plain zone mentions (Amount, Town, Country, Value date, Reference, Beneficiary). Any other path in a FAILED row shows "A value outside the repair" in the plain zone and its path only in the detail panel.

## Components (`src/ui/components/`, one file each, with a sibling `*.test.tsx`)

| Component | Requirements | Notes |
|---|---|---|
| `App` | U1, U2, U12 | layout slots for every component, theme attribute on `<html>` |
| `Header` (`Brand`, `ThemeToggle`, `AboutRun`, `ChangeCase`) | U1, U9, U25, U26 | `AboutRun` is a native `<details>`; `ChangeCase` a native `<dialog>` |
| `PaymentCard` (+ `Stamp`) | U18, U29, U33 | torn parchment, stamp keyed by an SVG colour-matrix filter |
| `QuietLine` | U1.2 | LS-21 |
| `SourceSlip` | U19 | pinned torn slip, line numbers, highlight |
| `AddressBoxes` | U5, U19, U30 | empty boxes glow; SET BY A PERSON chip; "left unresolved" |
| `RepairPanel` | U20, U22 | native `<select>`s; Confirm label from `proposeRepair` |
| `CheckPanel` (`CountsLine`, `Ticks`, `ReceiverRow`, `FailRow`, `AmountRow`, `FullComparison`, `Seal`) | U6, U21, U31, U32, U33 | Revert lives inside `FailRow` |
| `RefusedScreen` | U7 | |
| `EvidenceStrip` | U27, U9.2 | paths checked by a test against the file system |
| `Footer` | U28 | LS-20, LS-03, LS-10 |
| `DetailPanel` | U4 | native `<dialog>`, opened from any row |
| `TableView` | U8 | region toggled from the header and the check panel |
| `ReceiptView` | U14 to U16 | print only (`@media print`); vibe-mode build |

## Look: tokens, type, textures

Tokens live in `src/ui/styles/tokens.css` as custom properties on `:root` (light) and `:root[data-theme="dark"]`, adapted from mockup v4:

| Token | Light | Dark | Use |
|---|---|---|---|
| `--desk-base` | `#ebe2d4` | `#110b08` | page background (with CSS leather and vignette) |
| `--surface` | `#f3e7cf` | `#1e1511` | solid panel colour used for contrast checks |
| `--ink` | `#2a1b12` | `#f3e6cf` | body text |
| `--muted` | `#33241a` | `#d9c6a8` | secondary text |
| `--brass` | `#4f3009` | `#ecc88e` | links, labels |
| `--paper-ink` | `#2a1b12` | `#2a1b12` | text on parchment (both themes) |
| `--cold-line`, `--cold-label`, `--cold-glow` | `#2f7c70`, `#1d4a44`, rgba | `#7fcdbf`, `#d3ebe6`, rgba | empty-box glow |
| `--fail`, `--fail-bg`, `--fail-line` | `#7a2a21` … | `#ffc9b8` … | FAILED row |
| `--rust` | `#7d2c20` | `#7d2c20` | stamp and large marks only |
| `--focus` | `#5b3b12` | `#ffe3a9` | focus ring |

Type: Newsreader (display and body serif), Courier Prime (the source slip's typewriter lines), the system mono with tabular numerals for money and counts. Both fonts are self-hosted from `@fontsource/*` packages (SIL OFL 1.1), recorded in `docs/dependencies.md`. No Google Fonts request.

Textures (in `public/assets/`, listed in NOTICE.md as AI-generated concept textures): parchment (card, slip, boxes), RETURNED stamp, wax seal (pass and favicon), candle (dark theme, width ≥ 1100 px), leather rail (page foot). The desk leather, vignette and candle glow are CSS gradients and SVG noise, as in the mockup.

Motion (all off under `prefers-reduced-motion: reduce`): stamp landing 0.34 s once per case load (U29); empty-box glow pulse and fade-out on fill (U30); ticks filling left to right over about 0.6 s and the seal press (U31); stamp fade to 0.25 (U33); candle flicker.

Layout: one column of sections at < 1100 px; at ≥ 1100 px the card spans the width and the slip (31 %) sits beside the panel, as in the mockup. At 390 px: 16 px gutters, compact masthead (title and two controls), the card without parties and meta lines, the slip and boxes stacked, Review address full width, so that line 13, both boxes and Review address fit in 844 px.

## Build-time "K of 3" line (U21)

`scripts/build-status.mjs` runs `scripts/coverage-line.mjs` and writes `src/generated/build-status.json` (`{ k, line, ranAt }`, git-ignored). `npm run build` runs it first. The UI imports it through `import.meta.glob(..., { eager: true })`; when the file is missing (dev, tests) the line reads "Expected values prepared independently of the translation: not checked in this build". The line is hidden whenever `visibleStatus` is not a pass for the shown output.

## Testing

- Component and flow tests: Vitest with `jsdom`, `@testing-library/react`, `@testing-library/user-event`, `@testing-library/jest-dom` (dev only). Tests render `<App instant="2026-11-02T09:00:00Z" />` and act through roles and labels.
- Plain-language test (U23): renders the first view of each case and greps the plain zone's text and accessible names for the banned field words.
- Banned phrases (U24): the UI's visible text in every state is fed to wire-core's `bannedIn` check (moved to `tests/banned.ts` so both suites share it).
- Contrast test (U8.2): parses `tokens.css`, computes WCAG ratios for the listed text and border pairs on solid surfaces, in both themes.
- Motion tests (U29 to U31, U33): assert classes, `data-*` state and opacity; a `matchMedia` stub turns reduced motion on and asserts no animation class.
- Fit check (U35, U6.4): `scripts/fit-check.mjs` with `playwright-core` driving the installed Microsoft Edge (`channel: 'msedge'`, no browser download). It starts `vite preview`, measures bounding boxes at 1440 x 900 and 390 x 844 (line 13, Town box, Country box, Review address in the first view; no horizontal overflow; FAILED row and Revert fully visible), and saves PNGs to `docs/screens/`. Run with `npm run fit-check`.

## Parallel work

Task 1 freezes `src/ui/state/desk.ts`, `selectors.ts`, `App.tsx` (with an empty stub for every component) and `tokens.css`. After that, each task owns only its component files and tests.

| Group | Tasks | Parallel? | Why |
|---|---|---|---|
| G0 | 1 | sequential | shell, tokens, state, hero, fit check, visual gate |
| G1 | 2, 5, 6 | **parallel** | repair panel; detail panel and table view; evidence strip, footer, build line: disjoint components |
| G2 | 3, 4 | **parallel**, after 2 | check panel; Change case with F08 and F07 screens: both need a confirmed repair from task 2 |
| G3 | 7 | sequential, vibe mode | receipt print view, after 3 (it shows check statuses) |
| G4 | 8 | sequential | keyboard, motion, contrast, plain words and banned phrases over every state, final fit check |

Rules for sub-agents as in wire-core: own files only; no edits to the frozen files, `src/core/`, `fixtures/` or `expected/`; a needed change to a frozen file comes back to me first; run the whole suite and `npm run fit-check` before reporting.

## Open points

- Five design PNGs and C3 were not visible to the agent; the visual gate compares `docs/screens/` with them by eye (Walter), or Walter copies them to `docs/design/`.
- Font package names and Edge availability are verified at the start of task 1; if Edge is missing, the fit check needs a browser download, which is outside the allowed npm-only network rule, so task 1 would stop and ask.
- Country names in the selector come from the browser's `Intl.DisplayNames` (no typed list); the value is the core's alpha-2 code.
