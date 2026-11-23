# Testing and fixtures

## Read-only files

Everything under `fixtures/` and `expected/` is read-only for the agent. The expected files are hand-written, independent of the mapper and the production parser. Never regenerate or edit them to make a test pass. If a test disagrees with an expected file, report it and let the user decide. Some files ask the user to check them against the fixture before first use (for example F08).

## Determinism

Tests inject the clock `2026-11-02T09:00:00Z`. `GrpHdr/CreDtTm` must equal it. Never read the system time in translation code.

## Leaf path model

- A leaf path is the element names from `GrpHdr` or `CdtTrfTxInf` down to the leaf, joined by `/`.
- A repeated element carries its index among same-named siblings, from 0: `AdrLine[0]`, `AdrLine[1]`.
- Attributes are `/@Name`, for example `IntrBkSttlmAmt/@Ccy`.
- Inserting `TwnNm` or `Ctry` before the `AdrLine` elements does not change any `AdrLine` index.
- Element order is checked only against the schema order in `mapping.md`, not by position among siblings.

## Comparison counts

Compared = every leaf path present before or after the repair. A path present only after the repair counts as changed (added). Changed + unchanged = compared.

| Case | Compared | Changed | Unchanged |
|---|---|---|---|
| `WFB-RETURN-01` | 29 | 2 | 27 |
| `WFB-ABSENT-01` (country only) | 27 | 1 | 26 |

## Mapping

The translation rules live in `mapping.md` (schema element order, address rules, repair rules, constants). Money and date formats live in `tech.md`. Do not restate them here. One convention seen in the expected files is in neither:

- A `:50K:` or `:59:` account line `/...` becomes `Othr/Id`, or `IBAN` when it is an IBAN (`PT21...`).

If `mapping.md` gains this rule, delete it from this list.

## Test coverage to keep

- F04, F08 and F07 against their expected files in `expected/returns/`. F01 and F06 are test-only inputs with no expected file.
- Tests read expected files with plain `JSON.parse` and keep their own literal copy of the two-path repair allowlist. They never import the production constant.
- Refused case: assert no XML, no simulated return, no repair offered.
- Absent case: assert `expectedTownCandidates` is empty and the town stays unresolved after a country-only repair.
