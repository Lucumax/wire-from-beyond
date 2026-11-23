# Repair pattern

How to let a person fix a returned payment without anything else changing.

## Steps

1. A receiver check (real or simulated) names the failed paths, for example the creditor town and country.
2. Show findings: for each failed item, whether it was in the message but not in its own field, or never supplied. Show the source line when there is one.
3. Offer choices only for paths on the repair allowlist (one constant in code). Example allowlist: `CdtTrfTxInf/Cdtr/PstlAdr/TwnNm`, `CdtTrfTxInf/Cdtr/PstlAdr/Ctry`.
4. Apply nothing until a person confirms. Every applied value is `set-by-person`.
5. Run the preservation check first: compare every leaf path before and after. Then run the receiver check. If the preservation check fails, skip the receiver check and show it as skipped, never as a pass.
6. Any edit after a check turns both results to "Not checked" until the checks run again.

## Counting

- Compared = every path present before or after.
- Changed = value differs, or the path is present on one side only.
- Unchanged = compared - changed.

Synthetic example: a repair that adds a town and a country to a 27-path output compares 29 paths, 2 changed, 27 unchanged.

## Keep the original lines

The original address lines stay exactly as sent, even when the chosen town repeats one of them. Say so to the person: the lines are kept so the check can show nothing else changed.

## Partial repair

If no town can be found, a person may confirm the country alone. One path changes, the town stays "left unresolved", and the receiver check still fails. The only next step is to ask the sender. The code never guesses the town.

## Tool

`payment-checks` skill, `scripts/check-preservation.mjs`, implements the preservation check on two JSON path-to-value maps and an allowlist.
