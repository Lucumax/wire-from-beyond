# Money rules

## Amounts

- Never parse an amount into a JavaScript `number` or any binary float.
- An MT amount uses a decimal comma: `310,00`. Convert it to a decimal string with a point, `310.00`, by text operations only. Alternatively keep integer minor units (`31000`) plus the currency.
- Keep the digits. `1250,00` becomes `1250.00`, never `1250` or `1.25e3`.
- In JSON, write amounts as strings: `"310.00"`, never `310`.
- The currency travels with the amount as its own field, for example `IntrBkSttlmAmt/@Ccy`.

## Dates

- `YYMMDD` becomes `YYYY-MM-DD`. State the century rule in code and in a test (example rule: `00` to `79` is 20xx).
- Do not parse a value date through a time zone. `261105` is `2026-11-05`, whatever the machine's zone.

## Never changes

Amount, currency, value date and bank codes (BICs) never change between input and output, and never change in a repair. A BIC may be derived in form (for example a 12-character header BIC to an 11-character BICFI) but the bank it names stays the same.

## Mismatch is a stop

When an instructed currency differs from the settlement currency and the rule for it (an exchange rate field) is outside what the code reads, stop and name the field. Do not convert.

## Examples (synthetic)

| Input | Output |
|---|---|
| `:32A:261105USD310,00` | `IntrBkSttlmDt` `2026-11-05`, `IntrBkSttlmAmt` `310.00`, `@Ccy` `USD` |
| `:33B:USD310,00` | `InstdAmt` `310.00`, `@Ccy` `USD` |
