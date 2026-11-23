---
name: money-and-data-survive
description: Use when writing or reviewing code that converts payment records between formats (for example MT103 to pacs.008), so that amounts, currencies, dates, bank codes and address data are never silently lost, changed or invented.
---

# Money and data survive

Use this skill whenever code reads a payment record in one format and writes it in another, or repairs a translated record.

## Core rules

1. Amount, currency, value date and bank codes never change in translation or in repair.
2. Never use floating point for an amount. Keep it a decimal string or integer minor units. See `references/money-rules.md`.
3. No output value is invented. Every output field carries a provenance class: copied, derived (with the rule named), constant, clock, absent-default or set-by-person. See `references/field-survival.md`.
4. Anything the translator cannot read is refused by name (tag and line). It is never dropped and never approximated.
5. Missing address data is never filled in by the code. A town or country is set only when the message carries it in a recognised form, or a person chooses it. See `references/address-rules.md`.
6. A repair changes only paths on an explicit allowlist and only after a person confirms it. Everything else is compared before and after. See `references/repair-pattern.md`.
7. Every invariant above gets a property test. See `references/property-recipes.md`.

## Words

- Say "could not find the town", never "deleted" or "dropped", when the text is still in the output.
- Say "evidence", never "proof", for property tests and preservation checks.
- Never say "compliant", "schema-valid" or "production-ready" unless such a check really ran.

## References

- `references/money-rules.md`
- `references/field-survival.md`
- `references/address-rules.md`
- `references/property-recipes.md`
- `references/repair-pattern.md`

All examples are synthetic. These are not Swift's rules and not a CBPR+ conformance check.
