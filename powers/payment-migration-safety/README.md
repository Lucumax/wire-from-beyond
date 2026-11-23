# payment-migration-safety

A Kiro power that helps Kiro write payment-migration code (for example MT103 to pacs.008) in which money and data cannot silently disappear.

## Skills

- `money-and-data-survive`: rules and references for writing or reviewing code that converts payment records between formats. Covers money precision, field survival, address handling, property-test recipes and the confirmed-repair pattern.
- `payment-checks`: a dependency-free Node script, `check-preservation.mjs`, that compares two path-to-value maps and fails when anything outside an allowlist changed.

## Install

1. In Kiro, open the Powers panel.
2. Choose Add Custom Power.
3. Choose Import power from a folder and select this folder (`payment-migration-safety`).

## Run the check script

```
node skills/payment-checks/scripts/check-preservation.mjs before.json after.json allowed.json
node skills/payment-checks/scripts/check-preservation.test.mjs
```

Node 18 or later. No dependencies.

## Limits

- Synthetic examples only. Every example in this power is made up.
- These are not Swift's rules. Swift's own translation rules are not used.
- This is not a CBPR+ conformance check and not a schema check.
- Not for production use.

Not affiliated with or endorsed by Swift, Kiro or Amazon Web Services.

License: MIT.
