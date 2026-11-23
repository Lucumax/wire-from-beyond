# Field survival

Every input field ends in exactly one of three places: an output field, a named refusal, or a finding shown to a person. Nothing disappears without a trace.

## Provenance classes

Every output field returns `{ path, value, class, from, rule? }`.

| Class | Meaning | Example (synthetic) |
|---|---|---|
| copied | Value taken as is from an input field | `:70:` to `RmtInf/Ustrd` |
| derived | Value computed from an input field by a named rule | `:71A:SHA` to `ChrgBr` `SHAR` |
| constant | Fixed value, not in the input | `NbOfTxs` `1`, `EndToEndId` `NOTPROVIDED` |
| clock | From the injected clock | `GrpHdr/CreDtTm` |
| absent-default | Input field absent, a stated default used | `:57A:` absent means the receiver BIC, labelled as an assumption |
| set-by-person | A person chose the value | a repaired town or country |

## Check order

1. Invalid first: not the expected message type, or a mandatory field family missing in every option.
2. Refused second: a readable message that uses something outside the supported subset. Name the tag and the line. Do not offer a partial "core only" output.
3. Only then translate.

## Unsupported means stop

Any tag, option or code the translator does not read stops the translation by name. Examples: a charges code that needs a field outside the subset, an option letter the code does not read, a currency mismatch that needs an exchange rate field.

## Path model

A leaf path is the element names from the top group (for example `GrpHdr` or `CdtTrfTxInf`) down to the leaf, joined by `/`. A repeated element is indexed within elements of the same name, from 0: `AdrLine[0]`. Attributes are `/@Name`. Inserting a sibling of a different name does not change any index.
