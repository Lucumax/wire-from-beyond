---
inclusion: always
---

<!-- DRAFT by Claude, Nov 1 2026, rewritten Nov 18 2026 (K4) and edited Nov 22 2026 (K5: three cases, no paste, no schema check, outcomes, glossary) for the "returned payment" version, outside Kiro; K5b gate fixes the same evening (check order, stop order, "compliant" exception). Walter: create the steering file with Kiro's "Generate Steering Docs" first, then replace/merge this text and edit it in Kiro. Disclose in the README: "steering text drafted with a separate LLM assistant, then entered and edited in Kiro". -->

# Product: Wire from Beyond

Wire from Beyond helps a person see what an old-format payment message (an old bank text format, MT103) did and did not carry when it was translated to the new format (ISO 20022, pacs.008) and a simulated receiving bank sent the simulated instruction back because the beneficiary address was incomplete. It shows the detail that did not make it into its own field, lets a person confirm a small repair to the town and country, and checks that nothing else changed. It is a teaching and review aid with three bundled made-up cases. It sends nothing and it does not diagnose real returned payments.

Context line (allowed wording only): receiving banks increasingly need a town and a country in their own fields. Never state a deadline. Swift deferred its structured-address requirement and has given no new date. Never call structured addresses a current universal rule. Coexistence of the two formats ended on 22 November 2025 for cross-border payments; more than 98% of payment instructions are now sent in the new format (Swift page dated 27 Aug 2026).

Glossary (LS-20): the demo uses "returned" for a simulated instruction sent back by the simulated receiving bank. Real banks may reject such a payment earlier, before settlement. Nothing is sent.

## Who it is for
A payments repair or investigations analyst, and a developer migrating payment code. Judges are Kiro and AWS staff and developers: they may know nothing about payments, so the working screen uses plain words ("old message", "new format") and no jargon.

## The three cases (the whole product)
- F04, "Returned: no town or country": the town is in the message as "4000-001 PORTO", the country was never supplied; a person confirms Porto and PT; 2 changed, 27 unchanged; passes the simulated check. The app opens on this case.
- F08, "Returned: the town was never supplied": no line gives a town; a person may confirm the country alone; 1 changed; the town stays "left unresolved" and the instruction stays returned.
- F07, "Refused: a charges line the app does not read": BEN without :71F:; the translator stops; no return, no repair.

## Non-negotiable promises (each must be testable)
1. Amount, currency, value date and bank codes never change in translation or in repair.
2. No output value is invented. Every output field carries a provenance class: copied, derived (with the rule named), constant, clock, absent-default, or set-by-person.
3. Missing address data is never filled in by the app. A country is set only when the message carries a valid country token or a person chooses it. A town is suggested only when a message line matches the one recognised postcode-plus-town pattern (a postcode of four digits, a hyphen and three digits, one space, then one or more words of capital letters only; mapping.md rule 7), and only from the bundled place-name list for the country the person chose.
4. A repair changes only two paths (creditor town and country) and only after a person presses Confirm. Everything else is compared before and after, and any other difference fails the check.
5. Every case ends in one named outcome: invalid, refused, or translated; a translated case is then returned or passes the simulated check. Invalid is decided first (not an MT103, or a mandatory tag family missing in every option), refused second (a readable message using something outside the core subset). Refused and invalid cases show the reason and "Choose another case".
6. The simulated receiver check and the nothing-else-changed check are two separate results, each tied to the exact output checked. Editing the output turns both to "Not checked" until Check runs again. Check runs the nothing-else-changed check first; when it fails, the simulated receiver check is skipped and shown as skipped, never as a pass (an amount edit fails with 29 compared, 3 changed, 26 unchanged). Revert shows "Not checked" again until Check. Never say "compliant", "schema-valid" or "production-ready" in any public string: no schema check runs in this version. The one exception is the exact locked sentence LS-03, "Not CBPR+ compliant, and not checked against the official XML schema."
7. The receiving bank is simulated, its rule is made up for the demonstration, and a pass means "passes this simulated check", never "accepted" or "settled". Never say or imply that money was sent.

## Wording rules
- Say "could not find the town", never "deleted" or "dropped" when the text is still in the output.
- Show a return reason code only when src/data/return-reasons.json marks it verified, and label it illustrative.
- Do not claim to be the only way to fix postal data in payment messages.
- After a repair the address lines stay exactly as sent; say so (LS-19).

## Synthetic data only
Every fixture is invented and labelled "made-up example". There is no paste box. Nothing leaves the browser: no network request while translating, checking or repairing.

## Voice and claims
- Plain English, short sentences, no jargon without a one-line gloss.
- Say "evidence", never "proof", for property tests and for the nothing-else-changed check.
- Not affiliated with or endorsed by Swift, Kiro or Amazon Web Services. Do not use any Swift logo.
- Disclosure line wherever the build is described: "LLM-assisted development I specified, directed and reviewed."
- Run labels (K6): the first view shows one quiet line, "Made-up example · Simulated receiver · Nothing is sent.", not a row of chips. The four labels WORLD: SYNTHETIC, RUN: LIVE, READER: RULE-BASED (no AI model inside the app), RECEIVER: SIMULATED sit in an "About this run" details element, one keyboard action away. Result frames keep the line "Ran in this browser · Rule-based reader · Simulated receiver". Any replayed result says RUN: REPLAY on its own frame.
