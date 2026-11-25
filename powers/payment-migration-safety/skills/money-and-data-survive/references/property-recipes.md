# Property recipes

Write one property test per invariant. The examples use fast-check style but the ideas work with any property-test library. Generated data is synthetic.

## Amount round trip

For any amount string `d{1,12},d{0,2}`, the output amount equals the input with the comma turned into a point and padded to the currency's decimals. No float appears on the way. Also assert the output is a `string`.

## Nothing invented

For any valid input, every output path has a provenance class, and every `copied` or `derived` field names an input field that exists.

## Unsupported means stop

For any valid input with one unsupported tag inserted, the result is a refusal that names that tag and its line, and no output is produced.

## Money never moves

For any valid input, amount, currency, value date and bank codes in the output equal those in the input. For any repair, they are equal before and after.

## Repair touches only the allowlist

For any translated output and any person choice on allowlisted paths, the preservation check reports changed paths that are a subset of the allowlist, and changed + unchanged = compared.

## Any other edit is caught

For any translated output and any single edit to a path outside the allowlist (change, delete or add), the preservation check fails and names that path.

## Town candidate is strict

For any string that does not match the recognised pattern, there is no candidate. For any `NNNN-NNN WORDS` with capital-letter words, the candidate is exactly `WORDS`.

## Determinism

With the clock injected, translating the same input twice gives byte-identical output.

## Tips

- Keep your own literal copy of the allowlist in tests. Never import the production constant.
- Read independently prepared expected files with plain `JSON.parse`. Never regenerate them from the code under test.
