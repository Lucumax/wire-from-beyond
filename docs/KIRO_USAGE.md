# How Kiro was used to build Wire from Beyond

Wire from Beyond was built in the Kiro IDE mainly on Nov 23 and 24, 2026, hardened on Nov 25, with the printable receipt added on Dec 2, from two specs, five steering files, one hook and one power. Kiro's agent wrote and tested the code; Walter wrote the briefs, approved each spec and stage, and drove the planted-bug demo. The record of what happened, with times, is `docs/kiro-diary.md`; this page summarises it.

## Specs

Two feature specs, each with requirements (EARS), a design and a task list, written in Kiro and approved by Walter before any code.

### `wire-core` (the translation library), `.kiro/specs/wire-core/`

Requirements that drove real decisions:

- **R2 (stop order).** INVALID is decided before REFUSED. F06 (missing the value-date line) is invalid; F07 (a charges code that needs a field outside the subset) is refused. A tag present only in an option outside the subset is not "missing".
- **R12.2 (keep every address line).** The mapping table says at most two address lines; R12.2 says never drop a line. Kiro resolved it from the steering: "at most two" applies only when the last line gives the town and country, which a valid message always satisfies; otherwise every line is kept. Two tests pin both cases.
- **R22 (truthful status).** Results are tied to the checked output's content hash and a revision counter, so a Revert shows "Not checked" even when the content matches an earlier pass.
- **R33 (town candidate).** One strict pattern on the creditor's last address line only: four digits, a hyphen, three digits, a space, then capital-letter words. "RUA DAS FLORES 12" is a street, not a town.
- **R35 and R37 (allowlist and nothing-else-changed).** One frozen two-path allowlist; the check compares the union of paths before and after (F04: 29 compared, 2 changed, 27 unchanged).
- **R38 (independent expected values).** Tests compare the real output with expected files prepared independently of the translation (drafted with a separate LLM assistant before the code existed, never produced by the code under test) by exact map equality, read them with plain `JSON.parse`, and hold their own literal allowlist. Coverage line from the build: "3 of 3 cases match the expected values prepared independently of the translation; 2500 property cases pass". The app shows it as "Expected values prepared independently of the translation: 3 of 3 cases match, checked in the build".

### `wire-desk` (the return desk UI), `.kiro/specs/wire-desk/`

- **U6 and U35.** Revert sits inside the FAILED row; a fit check in real Microsoft Edge confirms the row and Revert are fully visible together at 1440x900 and 390x844.
- **U23 (plain language).** No field names or technical terms on the working screen; a test scans nine screen states.
- **U29 to U33 (the five moments).** The stamp lands, the empty boxes glow, the check lands with ticks and a wax seal, "break it", and the stamp fades on a pass; each has its own test, and reduced motion turns every animation off.
- **U36 (static and local).** Fonts are self-hosted; a post-build check fails if anything in `dist/` points outside it.

## Steering

Five files in `.kiro/steering/`, and one decision each one caused:

| File | Decision it caused |
|---|---|
| `product.md` | Promise 4 (a repair changes only two paths, after Confirm) became the frozen allowlist and the headline property test PR12. |
| `tech.md` | "Never use floating point for amounts" became decimal strings everywhere and a test that fails if `parseFloat` or `Number()` touches an amount in `src/core`. |
| `structure.md` | "fixtures/ and expected/ change only when Walter edits them" became the HK1 hook and the fixture manifest test (SHA-256 of the nine files). Its rule "do not read files outside this workspace unless asked" kept Kiro to the files Walter named in chat. |
| `mapping.md` | Rule 7 (the strict town pattern) replaced a looser wording in `product.md`; rule 14 (`account-iban-or-other`, a project rule for the synthetic data) was added when the expected files needed it. |
| `testing-and-fixtures.md` | Findings are compared on item, kind, line, source text, candidate text and whether a hint exists, not on the expected file's prose. |

## Hooks

**HK1 fixture guard** (`.kiro/hooks/hk1-fixture-guard.json`, `scripts/guard-fixtures.mjs`): a Pre Tool Use hook on write tools that should block any write under `fixtures/` or `expected/` (exit code 2) and log each event to `docs/kiro-log.md` with key names only.

What actually happened:

- The first version followed the brief's "exit 1". Kiro's hook docs say only exit code 2 blocks a Pre Tool Use action; the script was changed to exit 2.
- Probe 1 (same session) and probe 2 (new session): the agent's edit of `fixtures/hook-probe.txt` went through both times. Not blocked, no warning, and no line in `docs/kiro-log.md`. The hook did not run.
- The file format was then checked against the docs: `timeout` sat inside `action` instead of on the hook (the `createHook` tool had written it that way), the matcher was a hand-made regex instead of the documented `write` tag, and `enabled` was missing. All three were fixed. The script has its own test (five piped payloads, no fixture touched).
- Until the live result below, `docs/kiro-log.md` had no event lines, and the read-only rule rested on the agent following the steering, backed by the fixture manifest test, which would fail on any changed byte.
- **Live result of the hook:** seen firing on Dec 2, 2026: it blocked an edit to a fixture file in a live Kiro session (log line in docs/kiro-log.md). The log line is `2026-12-03T00:41:45.846Z | HK1 | str_replace | keys: path,oldStr,newStr,replace_all | blocked`, and `fixtures/hook-probe.txt` was not changed. This is one blocked `str_replace` on one probe file. It was not tested with other write tools, and a shell command such as Set-Content can still write to `fixtures/`.

## The power

`powers/payment-migration-safety/` (Agent Plugins format, MIT), committed at 16:04 on Nov 23, before the first app code (task 1.1: committed at 16:43; its diary entry is stamped 16:33). Two skills:

- `money-and-data-survive`: rules and five references (money, field survival, address rules, property-test recipes, the repair pattern), written from the steering in general terms with synthetic examples.
- `payment-checks`: one dependency-free script, `check-preservation.mjs`, that compares two path-to-value maps against an allowlist; its test ran 6 passed, 0 failed.

The power was written and its script was run. It was not seen activating inside Kiro during the Nov 23 to 25 build (it is installed through the Powers panel, which the agent does not do). On Dec 2, 2026 Walter imported it through the Powers panel, and Kiro loaded both of its skills through Kiro Powers in this workspace. Kiro then ran `check-preservation.mjs` on a small two-file made-up example in a temporary folder outside the repo: town and country added, PASS at exit 0; amount changed from 1250.00 to 1250.01, FAIL at exit 1 naming `IntrBkSttlmAmt` (see `docs/kiro-diary.md`, Dec 2). That is one small example, not a test of the app.

## Sub-agents

Independent tasks ran in parallel, each sub-agent owning only its files, after a frozen interface step:

| Spec | Ran in parallel | Frozen first |
|---|---|---|
| wire-core | tasks 2a, 2c, 2d, 2e, 2f (five agents); then tasks 4, 5, 6 | `src/core/types.ts` and stub modules (task 1.3) |
| wire-desk | tasks 2, 5, 6; then tasks 3 and 4 | `src/ui/state/desk.ts`, `selectors.ts`, `App.tsx` layout slots (task 1) |

What went wrong or surprised:

- **Hidden dependency.** The design said 2a to 2f were independent, but the outcome and address modules imported the money and rule modules, and findings imported the town-candidate helper. Kiro built 2b and the two helpers first, then ran the other five in parallel. The same happened later with `status.ts`, which the receipt task reads, so it was written before tasks 5 and 6 of wire-core.
- **Vitest and the drive letter.** Started from a lowercase `c:\` path, Vitest loaded twice and failed every suite with "failed to find the current suite". All runs moved to `C:\`.
- **Scratch files.** One sub-agent wrote a helper batch file outside the workspace; later briefs required helper files and command output to stay in the repo under a git-ignored `.tmp/`.
- **A cancelled agent.** One wire-desk agent (task 4) was cancelled mid-run when the session was interrupted; its components were kept and Kiro wrote the missing tests itself, which found a duplicated message on the F08 screen.

## The planted bug

The headline property test PR12 says a repair may change only the town and the country. To show it catching a real bug, the repair was changed to also turn the creditor name into title case.

- **Rehearsal (Nov 24, 09:23, not recorded).** Kiro planted the bug, ran PR12 and the F04 slice test, and restored the file with `git checkout`. PR12 failed on its first run with the counterexample `{"CdtTrfTxInf/Cdtr/Nm":"AA", ...}`; the slice test named the creditor name with "ALBERTO DAS ALMAS" before and "Alberto Das Almas" after.
- **On camera (Nov 24, 14:26).** The same steps with Walter recording. PR12 failed on its first run and shrank 10 times to `{"CdtTrfTxInf/Cdtr/Nm":"AA","CdtTrfTxInf/Cdtr/PstlAdr/Ctry":"PT"}`; three slice tests named the creditor name with both values; the nothing-else-changed check reported it as the first offending path. After `git checkout`, the suite was green (123 tests on Nov 24; 384 tests in 73 files on Dec 2). Nothing from the bug was committed.

## Where Kiro surprised me

Copied from `docs/kiro-diary.md`:

- 2026-11-23 15:5x (part 1): Kiro's hook rules say a PreToolUse command blocks only with exit code 2; exit 1 is a silent failure and the tool still runs. The brief said exit 1. guard-fixtures.mjs exits 2 (constant BLOCK_EXIT_CODE).
- 2026-11-23 16:21 (new session): HK1 probe 2. str_replace on fixtures/hook-probe.txt, "changed" to "probe2": EDITED. Not blocked, no warning, and no line in docs/kiro-log.md, so the hook did not run even after a session restart. Enforcement of the read-only rule currently rests on the agent alone. (Superseded by the Dec 2 live block: HK1 was then seen blocking a `str_replace` on a fixture file. See the Hooks section.)

Other surprises logged in the diary, with times:

- 16:33 (Nov 23): npm installed TypeScript 7, the native compiler; `tsc --noEmit` ran without config changes.
- 09:02 (Nov 24): the parallel plan had hidden dependencies (see Sub-agents).
- 14:36 (Nov 24): the `createHook` tool itself wrote `timeout` inside `action`.
- 15:28 (Nov 24): PowerShell sometimes returned no output at all; one chained command ran its commits silently.
- 16:44 (Nov 24): jsdom does not open a `<details>` element on Enter, so that check runs in real Edge in the fit check.
- 16:57 (Nov 24): with Brazil chosen for the Porto case, the core allows a country-only repair because no Brazilian town matches; the UI follows the core.
- 18:58 (Nov 24): a permission rule from the user's global gitignore stops the agent reading files in `.tmp/`.
- 19:10 (Nov 24): the dist check first flagged a filter reference inside an inline SVG texture as a missing file.

## The receipt task (wire-desk task 7.1)

The printable receipt was built on Dec 2 through the spec task run, not in a Vibe chat. The orchestrator read `tasks.md` and dispatched task 7.1 to a spec-task-execution sub-agent. The task text had called it a vibe-mode session, and the diary entry written during the run repeats that label. The record of the run says otherwise.

What it built:

- `src/ui/components/ReceiptView.tsx` with `receiptFor`, `ReceiptView` and a "Print repair receipt" button that calls `window.print()`. All receipt wording comes from the core's `buildReceipt`.
- `src/ui/styles/receipt.css`. Under `@media print` everything except the receipt is hidden.
- One import and one line in `App.tsx`.

Tests, in `ReceiptView.test.tsx`:

- F04 receipt after a pass.
- Edited output shows "Not checked".
- F08 first line says the town is left unresolved.
- A FAILED case.
- The print button calls `window.print` (stubbed).

After the run the suite had 384 tests in 73 files, `tsc` was clean and the fit check passed 178.

The print layout was never checked in a real print preview. It has only been read as CSS, so how it looks on paper or in a PDF is unknown.

## Specs vs vibe

I have no Vibe-chat run in this repo to compare against. The comparison is between the two full spec runs and the one small spec task above.

- The full spec runs gave requirement IDs that tests, diary lines and commits can point to (R2, R12.2, U6), and a frozen interface that let sub-agents work in parallel. The cost was writing and approving requirements and a design before any code.
- The receipt task had a short task text, three requirement IDs (U14 to U16) and an existing core function. That was enough for one dispatch with no design change.
- A fuzzier request would not have had IDs to test against. I did not try one.

Not used: MCP servers, custom agents, Kiro CLI.