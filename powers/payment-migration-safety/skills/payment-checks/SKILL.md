---
name: payment-checks
description: Use when you need evidence that a payment-record translation or repair changed nothing outside an allowlist of paths. Runs a dependency-free Node script on two JSON path-to-value maps.
---

# Payment checks

## check-preservation.mjs

Compares two JSON files that map output paths to string values (before and after) against a JSON list of allowed paths.

```
node scripts/check-preservation.mjs <before.json> <after.json> <allowed.json>
```

It prints:

- the changed paths,
- compared (every path in either file), changed (value differs, or the path is in only one file) and unchanged,
- the first changed path that is not in the allowed list, with both values.

Exit code 1 when such a path exists, or when an input is not a flat object of string values (an amount written as a JSON number is rejected and named). Exit code 0 otherwise. Exit code 2 on wrong usage or unreadable files.

## Test

```
node scripts/check-preservation.test.mjs
```

Runs on tiny synthetic data in a temporary folder. Node 18 or later, no dependencies.

The output of this script is evidence, not proof. It is not a schema check and not a CBPR+ conformance check.
