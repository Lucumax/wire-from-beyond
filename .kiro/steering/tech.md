---
inclusion: always
---

<!-- DRAFT by Claude, Nov 1 2026, outside Kiro; K5 edit Nov 22 2026 (schema check cut, path model, two themes and toggle, contrast rule). Create in Kiro, then merge/edit there. -->

# Tech constraints: Wire from Beyond

- Language: TypeScript, strict mode. Static web app (Vite + React proposed; the Kiro design step may propose otherwise, Walter approves). No server, no database, no login, no API keys, no AI model call at run time.
- All translation runs in the visitor's browser and in Node tests. The core library (`src/core`) has no DOM and no network imports.
- Inputs are the bundled fixtures only (F04, F08, F07 in the app; F01 and F06 in tests). There is no paste box.
- Money and dates: never use floating point for amounts. Parse the MT decimal comma into a decimal string and keep it a string or integer minor units. YYMMDD becomes YYYY-MM-DD with a stated century rule (00-79 is 20xx).
- Output: a flat model of leaf paths to string values for pacs.008.001.08 (version recorded in `docs/schema-version.md`), serialised as XML in the XSD's element order. Escape all text for XML. Path model: element names from `GrpHdr` or `CdtTrfTxInf` to the leaf, a repeated element indexed within its own name from 0 (`AdrLine[0]`), attributes as `/@Ccy`.
- Tests: Vitest for unit tests; fast-check (or whichever library Kiro's Correctness feature uses) for property tests. Every task ends with the whole suite green. Property tests are written for the invariants in product.md. Tests compare with the independently prepared files in `expected/returns/`, read with plain `JSON.parse`, and hold their own literal copy of the two-path repair allowlist (never import the production constant).
- No XSD schema check in this version (cut in K5). Never claim the output is schema-valid or schema-validated.
- Time: inject a clock. Tests use the instant 2026-11-02T09:00:00Z.
- Dependencies: keep few; each new one needs a line in `docs/dependencies.md` (name, licence, why). MIT for the repo.
- Theming: a light and a dark token set as CSS custom properties on `:root` with a `[data-theme]` override, starting from prefers-color-scheme, with a manual toggle in the header, from the first UI commit (OS H20). WCAG AA in both themes. Rust (#B5462F on ink, 3.45:1) is for large marks only; labels and body text use the light text token.
- Accessibility: keyboard path for the whole flow, visible focus rings, `prefers-reduced-motion` honoured, a plain table view of every screen, works at 390 px.
- Never read or write outside the project folder. Never run network commands except `npm install`.
