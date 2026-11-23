# Locked strings used by wire-core

Copied exactly from the prep file `k2_2026-11-15/LOCKED_STRINGS.md` (K6 version, read Mon Nov 23 2026). Only the strings the core tasks need and the banned-phrase list are here. The full file stays in the prep folder.

**Status: every wording below is a DRAFT pending Walter's approval** (the source marks each one `[PENDING Walter]`). Do not treat any of them as approved.

## Strings

| ID | Exact text | Used by |
|---|---|---|
| LS-01 short | `Made-up example` | every case (R18, R41) |
| LS-02 short | `All cases are made-up, and only the core fields are covered. The receiving bank is simulated. Nothing is sent.` | receipt limits (R26) |
| LS-03 | `Not CBPR+ compliant, and not checked against the official XML schema. The output uses the pacs.008.001.08 element names and order taken from public bank guides. Nothing here shows that a bank or payment network would accept it.` | limits; first sentence is the exact `compliant` exception (R42) |
| LS-10 | `This message instructed a payment. It does not show that the payment was made.` | R21 |
| LS-14 short | `Nothing is sent.` | next to any pass (R42) |
| LS-14 status | `Simulated instruction returned` | status noun (R42) |
| LS-15 | `Returned: beneficiary address incomplete (made-up example)` | receiver reason text (R31) |
| LS-16 phrase | `evidence, not proof` | exact `proof` exception (R42) |
| LS-17 town | `The town is in the old message, but the new format could not find it to put in its own field.` | findings (R33) |
| LS-17 never | `The message never supplied this.` | country or missing town finding (R33) |
| LS-17 hint | `The account number starts with [XX]: a hint, not a fact.` | finding hint (R33); `[XX]` is the two letters |
| LS-17 no town | `The message never supplied a town. There is nothing to restore.` then `The app reads a town only from a line like 4000-001 PORTO. No line here has one.` | R33, R40 |
| LS-19 | `Address lines are kept exactly as sent, so the check can show nothing else changed; a full repair would also tidy them.` | R35, receipt (R26) |
| LS-20 | `In this demo, "returned" means the simulated receiving bank sent the simulated instruction back. Real banks may reject a payment like this earlier, before it settles. Nothing is sent.` | R46 |
| LS-21 | `Made-up example · Simulated receiver · Nothing is sent.` (middle dots U+00B7, one space each side) | first view (R18) |

Receipt labels (from LS-01 and the K6 note): `WORLD: SYNTHETIC`, `READER: RULE-BASED`, `RECEIVER: SIMULATED`.

## Wording differences between the spec and these strings

Recorded here, not resolved. The spec text in requirements.md quotes some findings in other words:

- R33 IN_MESSAGE_NOT_IN_OWN_FIELD: spec "the translation kept this text in an address line and could not find the town to put in its own field" vs LS-17 town line above.
- R33 hint: spec "the account number starts with PT: a hint, not a fact" vs LS-17 hint "The account number starts with PT: a hint, not a fact." (capital T only).

## Banned phrases (task 7, R42)

Apply to public strings: core strings, the receipt, README and docs. First remove the two exact excepted texts, then grep (case-insensitive).

Exceptions (remove first):
- `Not CBPR+ compliant, and not checked against the official XML schema.`
- `evidence, not proof`

Banned:
`every new field`, `no message can tell`, `retired` (unless inside a quoted source), `BEN to CRED`, `SEANCE-`, `deleted the town`, `dropped the town`, `town was deleted`, `town was dropped`, `bounced because`, `accepted by the bank`, `14 November`, `deadline` (unless the line says no deadline is stated), `proves`, `proof`, `the only way`, `first of its kind`, `RR03`, `BE04` (unless a verified entry labelled illustrative), `schema-valid`, `schema-validated`, `validated against the schema`, `money was sent`, `sent to Porto`, `a bank accepted`, `accepted by a bank`, `Sign in with Google`, `compliant`, `Old-format payments still arrive`.

From LS-03 (also banned): `certified`, `production-ready`, `bank-grade`, `used by banks`, `CBPR+ ready`.

From LS-14 (banned next to the receiver): `settled`, `cleared`, `delivered`, any real bank name.

Note: the steering, the spec and this file quote banned phrases in order to ban them. Task 7 decides which files count as public strings; this file and `.kiro/` are expected to be excluded.
