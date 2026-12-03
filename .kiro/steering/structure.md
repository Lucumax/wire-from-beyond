---
inclusion: always
---

<!-- DRAFT by Claude, Nov 1 2026, outside Kiro; K5 edit Nov 22 2026 (MCP folder cut, expected/returns is the only expected-files location, the power folder added). Create in Kiro, then merge/edit there. -->

# Structure

```
/.kiro/                          specs, steering, hooks, settings (committed; never in .gitignore)
/src/core/                       parser, outcome, mapper, money+date reader, address and town-candidate rule, receiver check, findings, repair, preservation check, receipt (no DOM)
/src/ui/                         return desk: returned instruction, side by side, repair, check, "how this check was built", receipt print view, detail panel, table view
/src/data/                       place list, receiver policy, return reasons, mapping table
/powers/payment-migration-safety/  the Kiro power (skills only)
/fixtures/mt103/                 synthetic inputs (F01, F04, F06, F07, F08)        READ-ONLY for the agent by steering rule (HK1 hook written to guard them. Seen firing on Dec 2, 2026: it blocked an edit to a fixture file in a live Kiro session (log line in docs/kiro-log.md))
/expected/returns/               expected values prepared independently of the translation (the only location)   READ-ONLY for the agent by steering rule (HK1 hook written to guard them. Seen firing on Dec 2, 2026: it blocked an edit to a fixture file in a live Kiro session (log line in docs/kiro-log.md))
/tests/cases/                    small edge-case inputs Kiro writes (not fixtures)
/docs/                           kiro-diary.md (kept by the agent), kiro-log.md (written by the HK1 script when the hook fires), dependencies.md, DEPLOY.md, KIRO_USAGE.md
/scripts/                        hook scripts (guard-fixtures, log-event)
```

Cut in K5: `/tools/grimoire/` (the MCP server) and `/schemas/` (no XSD check).

Rules
- `fixtures/` and `expected/` change only when Walter edits them by hand. If a test fails, fix the code or the requirement, never the data. Say so in the chat if the data looks wrong and stop.
- Do not read or open files outside this workspace unless Walter asks in the chat.
- File names: kebab-case for files, PascalCase for React components.
- Each core module exports pure functions and has a sibling `*.test.ts` and `*.property.test.ts` where an invariant applies.
- Provenance is data: every translated field returns `{ path, value, class, from, rule? }`.
