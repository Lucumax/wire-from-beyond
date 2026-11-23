# Address rules

Free-text address lines are the one place where translation code is tempted to guess. Do not.

## Reading a free-text address

1. If the last line is `TOWN CC`, where `CC` is a valid ISO 3166-1 alpha-2 code and `TOWN` has letters and spaces only, the town and country are derived into their own fields. The other lines go to address lines.
2. Otherwise the town and country stay unsettled. Keep every line as an address line, exactly as sent. A person decides.
3. Agents identified by a BIC need no address.

## Town candidate

A candidate town text exists only when the creditor's last address line matches one recognised pattern exactly. Example pattern: `^[0-9]{4}-[0-9]{3} ([A-Z]+( [A-Z]+)*)$`, a postcode of four digits, a hyphen and three digits, one space, then one or more words of capital letters only.

- `4000-001 PORTO` gives the candidate `PORTO`.
- `RUA DAS FLORES 12` gives no candidate. It is a street, not a town.
- `PORTO 4000-001` gives no candidate. It does not match.

A candidate never fills a field by itself.

## Place candidates

Offer only rows of a bundled place-name list whose country equals the country the person chose and whose normalised name (uppercase, accents stripped, spaces collapsed) equals the normalised candidate. Zero candidates is a valid answer. The stored town is the list row's name exactly as the list gives it (`Porto`), not the message text (`PORTO`).

## Hints are not facts

When an account number starts with two letters that form a valid country code (for example `PT21...`), show it as "a hint, not a fact". Never preselect it.

## Words

Say "could not find the town", never "deleted" or "dropped", when the text is still in an address line.
