# Kiro diary

Running log kept by the agent. Credits: not visible to the agent in this session, so none are recorded.

## 2026-11-23 16:01, Part 1: hook HK1 (fixture guard)

- Created .kiro/hooks/hk1-fixture-guard.json (PreToolUse, matcher on write tools) and scripts/guard-fixtures.mjs. Log file: docs/kiro-log.md.
- Surprise 1: fixtures/hook-probe.txt did not exist on disk when I started. I created it myself with the word "original" so the test could run. It is not committed. Walter deletes it.
- Surprise 2: the brief says the script exits 1 to block. Kiro's hook rules say only exit 2 blocks a PreToolUse action; exit 1 is a silent failure that lets the tool run. The script exits 2 (one constant, BLOCK_EXIT_CODE).
- Script checked by hand with piped JSON: a fixtures/ path gave exit 2, an expected/ path with an absolute Windows path gave exit 2, a src/ path whose text mentioned "fixtures/" gave exit 0 (only path-like keys are tested). Those test lines were removed from the log.
- Live test: str_replace on fixtures/hook-probe.txt, "original" to "changed". Result: EDITED. Not blocked, no warning, and no log line. Kiro said the hook becomes active at the next session start, so it did not run in this session. The probe now reads "changed".
- To do: repeat the live test in a new session. Expected: blocked, and a log line with keys path,oldStr,newStr.
- Known limit: the hook matches write tools only. A shell command such as Set-Content can still write to fixtures/.

## 2026-11-23 16:04, Part 2: power payment-migration-safety

- Created powers/payment-migration-safety/ in the Agent Plugins format: plugin.json, LICENSE (MIT), README.md, and skills/money-and-data-survive (SKILL.md plus five references) and skills/payment-checks (SKILL.md, check-preservation.mjs, check-preservation.test.mjs).
- References were written from .kiro/steering/product.md and mapping.md, worded generally, with synthetic examples and nothing pointing outside the power folder. I checked this with a grep for ../, .kiro, C:\, fixtures/, expected/ and steering: no matches.
- check-preservation.mjs exits 1 on a changed path outside the allowed list or on a value that is not a string, 0 otherwise, and 2 on wrong usage or unreadable input. The brief gave only 0 and 1. I added 2 so a typo in a file name cannot read as a data failure.
- Test run: node skills/payment-checks/scripts/check-preservation.test.mjs. Result: 6 passed, 0 failed (good data, no change, (a) deleted path, (b) value changed outside the list, (c) amount as a JSON number, and an extra added path).
- Surprise: none.
- Commit: 2026-11-23 16:04:29 -0500 b0a88a7.

## 2026-11-23 16:16, Part 3: wire-core spec

- Read C:\Walter\100 day plan\AI Agents\kiroween-seance\prep\01_SPEC_wire-core_PASTE.md (asked for in the chat). No other outside file read.
- Wrote .kiro/specs/wire-core/requirements.md, design.md and tasks.md. No app code.
- Surprise: I read the whole prepared file at once, so the step A draft was not blind to REQUIREMENTS B. I kept the prepared R numbers from the start and listed the step B additions at the end of requirements.md.
- Gaps found: (1) the IBAN or Othr/Id account rule is not in mapping.md; design.md proposes rule account-iban-or-other. (2) LOCKED_STRINGS.md (LS-01 to LS-20, banned phrases) is not in this workspace. (3) The prepared tasks assume the UI lives in a second spec (wire-desk), so UI-facing requirements are scoped to "core supplies the text".
- Credits: not visible to the agent.
- Stopped for Walter's approval before task 1.

## Where Kiro surprised me

- 2026-11-23 15:5x (part 1): Kiro's hook rules say a PreToolUse command blocks only with exit code 2; exit 1 is a silent failure and the tool still runs. The brief said exit 1. guard-fixtures.mjs exits 2 (constant BLOCK_EXIT_CODE).
- 2026-11-23 16:21 (new session): HK1 probe 2. str_replace on fixtures/hook-probe.txt, "changed" to "probe2": EDITED. Not blocked, no warning, and no line in docs/kiro-log.md, so the hook did not run even after a session restart. Enforcement of the read-only rule currently rests on the agent alone.

## 2026-11-23 16:21, setup before the long run

- mapping.md: added rule 14, account-iban-or-other (approved by Walter), marked as a project rule for synthetic data.
- Read k2_2026-11-15/LOCKED_STRINGS.md (allowed for this one file). Copied only the strings core needs and the banned-phrase list into docs/locked-strings.md, all marked draft pending approval.
- fixtures/hook-probe.txt was still on disk when this session started (untracked). Left alone.

## Long run: task 1 and task 2 up to 2i

- 16:33, task 1.1: scaffold (React 19.3.1, Vite 8.3.8, TypeScript 7.0.2, Vitest 5.1.1, fast-check 4.11.0). 2 tests passing, tsc clean. Surprise: npm picked TypeScript 7 (the native compiler); tsc --noEmit ran without config changes.
- 2026-11-23 16:44, task 1.2: A5 manifest, tests/fixture-manifest.json with SHA-256 of the 9 named files (hook-probe.txt not listed). 5 tests passing. Surprise: none.
- 09:00, task 1.3: types.ts frozen; strings.ts and countries.ts (249 alpha-2 codes, [VERIFY]) written in full; 17 stub modules with the design.md signatures. tsc clean, 27 tests passing. Surprise: the content filter blocked one shell command earlier in this step (an empty result); repeated the work in smaller pieces.
- 09:02, task 2b: money.ts, rules.ts (all eight rules), plus townCandidate and creditorLastAddressLine in address.ts. 46 tests passing. Surprise: the parallel plan had hidden dependencies (outcome and address import money and rules; findings imports townCandidate), so I built these first and ran the other five in parallel.
- 09:08, tasks 2a, 2c, 2d, 2e, 2f: run in parallel by five sub-agents, each owning only its files. 99 tests passing across 17 files, tsc clean. Nobody touched types.ts, strings.ts, fixtures/ or expected/. Surprises: (1) mid-run, tsc and one xml test failed for the other agents because the xml agent was still working; it settled by the end. (2) readAddress keeps all address lines when more than 2 remain, although mapping.md says max 2 AdrLine; no fixture has more than 2, so this is noted, not resolved. (3) the expected file puts the PT hint on the country finding only; findings.ts does the same.
- 09:12, tasks 2g and 2h: mapper (11 slice paths; F01's derived creditor town and country too) and repair. Written by me rather than by sub-agents: both are small and depend on code I had just reviewed. 113 tests passing, tsc clean. Decision: with an IN_MESSAGE town finding, a country-only proposal is allowed only when no list row matches for the chosen country (spec is silent on this).
- 09:23, task 2i: pipeline.ts, tests/fixtures/f04-slice.test.ts (9 tests: 11 slice paths before and after, TwnNm and Ctry absent before, return equals expectedReturn, town finding line 13, changed paths exactly TwnNm Porto and Ctry PT, nothing-else-changed pass then ACCEPTED) and PR12 (300 runs, own literal allowlist, own diff). 123 tests passing across 21 files, tsc clean.
- 09:23, rehearsal (not 2j): injected the title-case bug into repair.ts, ran PR12 and the slice test, restored repair.ts with git checkout. PR12 failed on its first run, counterexample {"CdtTrfTxInf/Cdtr/Nm":"AA", Ctry "PT"}, assertion "expected [ 'CdtTrfTxInf/Cdtr/Nm' ] to deeply equal []". The slice test failed 3 tests naming CdtTrfTxInf/Cdtr/Nm, before "ALBERTO DAS ALMAS", after "Alberto Das Almas". Nothing committed from the rehearsal.
- Stopped before 2j for Walter.
- 2026-11-24 14:26, task 2j (planted bug, on camera; second real run, the first was the unrecorded rehearsal at 09:23): title-case bug added to confirmRepair in src/core/repair.ts. PR12 failed on its first run, shrunk 10 times, counterexample {"CdtTrfTxInf/Cdtr/Nm":"AA","CdtTrfTxInf/Cdtr/PstlAdr/Ctry":"PT"}. The F04 slice test failed 3 tests naming CdtTrfTxInf/Cdtr/Nm, before "ALBERTO DAS ALMAS", after "Alberto Das Almas". Undone with git checkout -- src/core/repair.ts; full suite green, 123 passed in 21 files. Nothing from the bug committed.
- 2026-11-24 14:36, Part A (HK1 fix): checked .kiro/hooks/hk1-fixture-guard.json against kiro.dev/docs/hooks (types, actions, management, whats-new-v1). Wrong: timeout was inside action (docs: on the hook, hooks[].timeout), which a strict schema check rejects; the matcher was a hand-made regex instead of the documented write tag; enabled was missing (defaults true). Fixed all three. Script now honours HK1_LOG_FILE so tests/guard-fixtures.test.ts (5 tests) can pipe payloads without touching fixtures/ or the real log. 128 tests passing. Surprise: the createHook tool itself wrote timeout inside action. Not tested on a fixture; Walter tests in a new session. fixtures/hook-probe.txt is still on disk; left alone.
- 15:21, task 3: mapper now writes all 27 F04 paths (constants and clock, :71A:, debtor, accounts, agents with absent-defaults, remittance). F04 before-repair map equals the 27 unchangedValues exactly, after-repair equals them plus the 2 changedPaths, counts 29/2/27; findings compared on item, kind, line, source text, candidate text and hint present (Walter's decision). R38a read-back with @xmldom/xmldom (dev only): values equal, AdrLine order and TwnNm, Ctry first. PR13 (200 runs), PR14 (200 runs). 146 tests passing. Surprise: none; my own 2g test 'exactly 11 slice paths' had to be widened to 27, which was expected.
- 15:28, task 4 (sub-agent): impossible :32A: date or amount and invalid :33B: now INVALID (R5.2); afterRepairStatus in repair.ts; F08 27/1/26 still RETURNED naming TwnNm, town left unresolved, next action Ask the sender for the town; F07 REFUSED line 16; F06 INVALID; F01 ACCEPTED; PR6, PR15, PR16 (200 runs each); A11, A14, A15, A16. No expected value disagreed with the code.
- 15:28, task 5 (sub-agent): status.ts (written by me before dispatch, because the receipt reads it) tested: Not checked after edit and revert, receiver Skipped on a failed check; A9 full sequence 29/3/26 then 29/2/27; PR7 (200 runs); places.json grown to 40 rows in 12 countries, the three rows other tests use kept.
- 15:28, task 6 (sub-agent): buildReceipt; F04 and F08 receipts, Not checked after edit, FAILED with path, values and counts and receiver Skipped; PR8 (200 runs). 185 tests passing across 38 files after merging 4, 5 and 6. Surprises: (1) task 6 saw a transient places.test failure while task 5 was mid-change; gone after both finished. (2) PowerShell in this session sometimes returns no output at all; one chained command ran its commits silently. I now check git log separately.
- 15:33, AdrLine note from 2a-2f resolved without a code change: mapping.md rule 2 (max 2) is the derived case, where a valid :59: or :50K: (name plus at most 3 address lines) always leaves at most 2; rule 3 and R12.2 keep every line in the unsettled case. No fixture has 3 address lines. Two tests in address.test.ts pin both behaviours.
- 15:33, task 7: honesty test (banned phrases with the exact LS-03 and LS-16 exceptions, over core strings, receipts, docs and README when it exists; no network import in src/core; no Number or parseFloat on amounts), PR1 (300 runs), PR3 (200), PR2 (F01, F04, F08), PR5 (300), coverage-line script and test. 204 tests passing across 42 files, tsc clean. Coverage line: 3 of 3 cases match the hand-written expected values; 2500 property cases pass. Surprise: a comment in strings.ts named a banned word; reworded it.

## 2026-11-24 15:42, wire-desk spec

- Read (allowed by Walter): 02_SPEC_wire-board_PASTE.md, PICK_SHEET_K5.md, optA_ledger_desk_v4.html, optA_v4/ASSETS.md. Copied the five textures to public/assets/ and listed them in NOTICE.md as AI-generated concept textures.
- Wrote .kiro/specs/wire-desk/requirements.md (U1 to U36, EARS), design.md and tasks.md (8 tasks). No UI code.
- Surprises: (1) the five design PNGs and C3 were not visible to the agent in the chat; the spec works from the mockup HTML and the pick sheet. (2) the mockup loads Google Fonts and types its own data; the spec self-hosts fonts and takes every value from wire-core. (3) the mockup's evidence paths (tests/repair.property.test.ts, fixture-guard.kiro.hook) do not exist; the spec uses the real ones.
- Stopped for Walter's approval before task 1.

## wire-desk long run

- 2026-11-24 16:44, wire-desk task 1: app shell, tokens (light and dark), self-hosted fonts, frozen state (desk.ts), selectors, component props and layout slots; payment card with landing stamp, quiet line, About this run, theme toggle, source slip (line 13 highlighted), glowing empty boxes, Review address; plain-language test; fit-check script (playwright-core with installed Edge 158, no download). 224 tests passing (20 UI), tsc clean, fit check 22 passed. Screenshots T1-f04-returned in dark and light at 1440x900 and 390x844 (other states not built yet). Surprises: (1) jsdom does not open a details element on Enter, so that check runs in real Edge in the fit check; (2) the first phone screenshot showed the header controls over the title; fixed by wrapping the masthead; (3) PowerShell output in this session is unreliable, so I run checks through cmd.
- 16:57, wire-desk task 2 (sub-agent): RepairPanel with nothing preselected, the core's hint, town options from placeCandidates, Confirm label from proposeRepair, Cancel; focus moves to its heading; boxes fill with SET BY A PERSON; F08 left unresolved. 11 new tests. Surprise: with BR chosen for F04 the core allows a country-only repair (no matching town), so Confirm reads 'Confirm country BR only; the town stays unresolved'; the UI follows the core.
- 16:57, wire-desk task 5 (sub-agent): DetailPanel dialog (path, value, class, rule, source, note) and TableView (findings, every path before and after with class and Details, results); Table view button in the header. 6 new tests. Surprise: the agent wrote a helper batch file outside the workspace (C:\Users\ingem\r.cmd) to run commands; left for Walter to delete.
- 16:57, wire-desk task 6 (sub-agent): EvidenceStrip with real paths (test checks they exist), Footer (LS-20, LS-03, LS-10, not-affiliated line), build-status script and buildStatusLine, shared tests/banned.ts. 7 new tests. After merging 2, 5 and 6: 248 tests passing, tsc clean, fit check 22 passed. Surprise: Vitest loads twice and fails every suite when started from a lowercase c: drive path; all runs now use C:\.
- 18:50, wire-desk task 3 (sub-agent): CheckPanel with the core's counts line, one tick per compared path filling left to right, receiver line with 'Nothing is sent.', wax seal, LS-19, build line, amount row with Edit, FAILED row with Revert inside it, full comparison table; stamp fades to 0.25 on a pass. 9 new tests. Fit check: FAILED row and Revert fully visible together at 1440x900 and 390x844 in both themes.
- 18:50, wire-desk task 4: the sub-agent was cancelled mid-run (Walter interrupted the session) after writing ChangeCase.tsx, RefusedScreen.tsx and case.css but no tests. I removed a leftover unused variable and wrote ChangeCase.test.tsx, RefusedScreen.test.tsx and tests/ui/f08.test.tsx (11 tests). Surprise: the F08 test found the no-town lines and the hint shown twice while the repair panel is open; the findings under the boxes now show on the returned screen only. 268 tests passing, tsc clean, fit check 42 passed (every state reachable).
