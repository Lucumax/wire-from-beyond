---
inclusion: fileMatch
fileMatchPattern: ["src/core/**", "src/data/**", "fixtures/**", "expected/**"]
---

<!-- DRAFT by Claude, Nov 1 2026, outside Kiro; K5 edit Nov 22 2026 (old product name removed, unsourced rule 5 deleted, town pattern narrowed, path model added, option F cut; K5b: mandatory-family check order, last-line rule). Create in Kiro, then merge/edit there. Status column: V = read in a public source on Nov 1; S = needs a second source before it is relied on. -->

# MT103 to pacs.008 (core subset) mapping reference

Second public source for the charge codes and the 71F counterpart (ChrgsInf): Bank of America, "pacs.008 and MT103 commercial payments formatting guide" (code list BEN to CRED, OUR to DEBT, SHA to SHAR; V, read Nov 15). Mandatory-field and 71A/71F/57a usage rules: Swift "Standards MT November 2023, Category 1, Message Reference Guide", MT 103 pages, as hosted publicly by BNY Mellon (V, read Nov 15).

Primary public source: J.P. Morgan, "Migration to ISO 20022: useful information, hints and tips" (March 2025). A second public source per row is still to be added (see prep/fixtures/FIXTURES_SOURCES.md). Swift's own translation rules are behind a login and are NOT used.

| MT103 | Meaning | pacs.008.001.08 target | Class | Status |
|---|---|---|---|---|
| Block 1 sender BIC | Sending bank | CdtTrfTxInf/InstgAgt/FinInstnId/BICFI | derived (BIC12 to BIC11) | V |
| Block 2 receiver BIC | Receiving bank | CdtTrfTxInf/InstdAgt/FinInstnId/BICFI | derived | V |
| Block 3 {121:} | UETR | PmtId/UETR | copied | V |
| :20: | Sender's reference | PmtId/InstrId; GrpHdr/MsgId (rule: MsgId = :20:) | copied / derived | V (InstrId), S (MsgId rule) |
| :23B: | Bank operation code | no target; must equal CRED else STOP | check | S |
| :32A: | Value date, currency, amount | IntrBkSttlmDt, IntrBkSttlmAmt/@Ccy | derived (no float) | V |
| :33B: | Instructed currency/amount | InstdAmt | derived | V |
| :50K: (:50F: CUT in K5, stops as unsupported) | Ordering customer | Dbtr (Nm, PstlAdr), DbtrAcct | copied / derived | V (50F), S (50K) |
| :52A: | Ordering institution | DbtrAgt; absent means sender BIC | copied / absent-default | V |
| :57A: | Account-with institution | CdtrAgt; absent means the receiver is the account-with institution, so the receiver BIC is used and labelled "defaulted to the receiving bank (assumption)" | copied / absent-default | V (Swift MT103 usage rule: "When field 57a is not present, it means that the Receiver is also the account with institution") |
| :59: (:59F: CUT in K5, stops as unsupported) | Beneficiary | Cdtr (Nm, PstlAdr), CdtrAcct | copied / derived | V (59), S (59F) |
| :70: | Remittance info | RmtInf/Ustrd | copied | V |
| :71A: | Charges | ChrgBr: SHA to SHAR, OUR to DEBT. BEN is NOT translated: named limitation "BEN needs :71F:, outside the core subset" (REFUSED; there is no core-only mode in K5) | derived / limitation | V (SHA, OUR, BEN to SHAR, DEBT, CRED in two public guides; BEN rule C14 in Swift MT103 reference) |

Mandatory in MT103 (Swift MT103 reference, Standards MT November 2023, Presence sections; V): :20:, :23B:, :32A:, :50a:, :59a:, :71A:. Check order (K5b, wire-core R2): first the mandatory tag families in any option (:50a: is :50A:, :50F: or :50K:; :59a: is :59:, :59A: or :59F:); a family missing in every option is INVALID. Only then the subset rules below, which give REFUSED. Core subset (K5): :50K: for :50a: and :59: for :59a:. Other options (:50F:, :59F:, :50A:, :59A:) are outside the core subset and STOP naming the tag. A :33B: currency different from :32A: also STOPs (it needs :36:, rule C1, outside the subset). :33B: is conditional (mandatory when :71F: or :71G: is present, rule C15), :70: and :52a: are optional.

Charge rule (V, Swift MT103 reference rule C14): :71A: OUR means :71F: is not allowed; SHA means :71F: is optional; BEN means at least one :71F: is mandatory. :71F: is outside the core subset, so BEN stops. Wherever :71F: is present it stops anyway under the unsupported-tag rule.

Constants (not in the MT103): GrpHdr/NbOfTxs = 1; GrpHdr/SttlmInf/SttlmMtd = INDA (assumption, flagged); PmtId/EndToEndId = NOTPROVIDED; GrpHdr/CreDtTm = injected clock.

Not translated (STOP by default): :13C:, :23E:, :26T:, :36:, :53a: to :56a:, :71F:, :71G:, :72:, :77B:, any other message type or letter option not listed above.

Address rules (the only place Wire from Beyond interprets free text)
1. CUT in K5: option F lines (`1/`, `2/`, `3/CC/Town`). Option F stops as unsupported; no shipped case uses it.
2. Free text: the LAST line is `TOWN CC` when CC is a valid ISO 3166-1 alpha-2 code and TOWN has letters and spaces only. Then TwnNm and Ctry are "derived" and remaining lines go to AdrLine (max 2).
3. Otherwise TwnNm and Ctry are "unsettled" (never guessed); the lines are kept in AdrLine; the person decides.
4. Agent fields identified by BIC need no address.
5. Deleted in K5 (Opus A11): the old line claimed a free open-source Swift address model with no source. Do not restore it unless a source is read and cited. LS-17 already says other approaches exist.

Element order in CdtTrfTxInf follows the XSD: PmtId, IntrBkSttlmAmt, IntrBkSttlmDt, InstdAmt, ChrgBr, InstgAgt, InstdAgt, Dbtr, DbtrAcct, DbtrAgt, CdtrAgt, Cdtr, CdtrAcct, RmtInf (as in the JPMorgan sample; the XSD is the authority, but no XSD check runs in K5). Inside PstlAdr the writer puts TwnNm and Ctry before AdrLine [VERIFY against the XSD if it is ever downloaded]. The nothing-else-changed check compares order only against this schema order, never by sibling position.

Address repair rules (K4, Nov 18; used by the returned-payment flow; wire-core R31 to R37)
6. Simulated receiver rule, `receiver-policy.v1` (made up for the demonstration, not any bank's or network's rule): the creditor postal address needs a town (`Cdtr/PstlAdr/TwnNm`) and a country (`Cdtr/PstlAdr/Ctry`) in their own fields. No deadline is attached to it.
7. Candidate town text (K5, Codex A2): only when the creditor's last address line (the last line of :59: after the account and name lines; no other line is tested) matches the one recognised pattern exactly: a leading postcode token of four digits, a hyphen and three digits, one space, then words of letters only (`^[0-9]{4}-[0-9]{3} ([A-Z]+( [A-Z]+)*)$`). The candidate text is the part after the postcode ("4000-001 PORTO" gives "PORTO"). Any other line gives no candidate: "RUA DAS FLORES 12" is a street, not a town, and "PORTO 4000-001" does not match. It never fills a field by itself.
8. Place candidates: only rows of the bundled place-name list whose country equals the country the person chose and whose normalized name (uppercase, accents stripped, spaces collapsed) equals the normalized candidate text. Zero candidates is a valid answer.
9. Hint: when the account number on the :59: line starts with two letters that form a valid ISO 3166 alpha-2 code, show it as "a hint, not a fact". Never preselect it.
10. Repair allowlist: `CdtTrfTxInf/Cdtr/PstlAdr/TwnNm` and `CdtTrfTxInf/Cdtr/PstlAdr/Ctry` only. The original address lines stay in `AdrLine` exactly as sent, even when the chosen town repeats one of them (the town appears twice after the F04 repair). Say so with LS-19: "Address lines are kept exactly as sent, so the check can show nothing else changed; a full repair would also tidy them." The stored town is the place list row's name exactly as the list gives it ("Porto").
11. Words: "could not find the town", never "deleted" or "dropped" for text that is still in the output.
12. Path model (K5, Opus A8): a leaf path is the element names from `GrpHdr` or `CdtTrfTxInf` down to the leaf, joined by `/`; a repeated element is indexed within elements of the same name, from 0 (`AdrLine[0]`); attributes are `/@Ccy`. Adding TwnNm or Ctry changes no AdrLine index.
13. Country-only repair (K5): when no line gives a town, a person may confirm the country alone; one path changes and the town stays "left unresolved", so the simulated receiver still returns the instruction.
14. Account rule `account-iban-or-other` (approved by Walter, Nov 23 2026; a project rule for the synthetic data, not a Swift or bank rule): the account on the first line of :50K: or :59: (the text after `/`) goes to `DbtrAcct/Id/IBAN` or `CdtrAcct/Id/IBAN` when it matches `^[A-Z]{2}[0-9]{2}[A-Z0-9]{11,30}$`, otherwise to `DbtrAcct/Id/Othr/Id` or `CdtrAcct/Id/Othr/Id`. Class "derived". No IBAN checksum is checked, because the fixture accounts are made up ("PT21999999990001234567890" gives IBAN, "987654321" gives Othr/Id).
