# Wire from Beyond

Repair a returned payment instruction, and check that nothing else changed.

A made-up payment written in an old bank format comes back from a simulated receiving bank because the beneficiary's town and country are not in their own fields. Wire from Beyond shows what the translation to the new format did and did not carry, lets a person fill in the town and country, and then checks every other value to show that nothing else changed.

All cases are made-up, and only the core fields are covered. The receiving bank is simulated. Nothing is sent.

## How it works

1. The app reads the old message and translates it to the new format, noting where every value came from.
2. A simulated receiving bank sends it back because the town and country are missing, and the app shows where the town was in the old message.
3. You choose the country and the town and press Confirm; the app compares every value before and after, and shows the simulated check again.

## Run it locally

You need Node.js 20 or later.

```sh
npm ci
npm run dev        # open the address it prints
npm test           # the whole test suite
npm run build      # static site in dist/
npm run preview    # serve dist/ locally
```

Deploying to Cloudflare Pages is described in [docs/DEPLOY.md](docs/DEPLOY.md).

## The three cases

| Case | What happens |
|---|---|
| Returned: no town or country | The town is in the old message as "4000-001 PORTO" but not in its own field, and the country was never supplied. You choose Portugal and Porto; 2 values change and 27 stay the same, and the simulated check passes. The app opens on this case. |
| Returned: the town was never supplied | No line gives a town, so the app offers none. You may confirm the country alone; 1 value changes, the town stays unresolved, and the instruction stays returned. Next step: ask the sender for the town. |
| Refused: a charges line the app does not read | The charges line needs a field outside what the app reads. The translation stops and says which line; there is no return and no repair. |

Try the "break it" step: after a repair, edit the amount and press Check. The check fails, names the amount and both values, and skips the simulated receiver. Revert, then Check, to get the pass back.

## Limits

- Synthetic data only. Every person, bank and account number is invented. Do not put real payment data into it.
- The receiving bank is simulated. Its rule (a beneficiary address needs a town and a country in their own fields) is made up for this demonstration and is not any real bank's or network's rule.
- Nothing is sent. The app runs in your browser and makes no network request while it translates, checks or repairs.
- Not Swift's rules. The field mapping follows public bank guides, not Swift's own translation rules.
- Not CBPR+ compliant, and not checked against the official XML schema. The output uses the pacs.008.001.08 element names and order taken from public bank guides. Nothing here shows that a bank or payment network would accept it.
- This message instructed a payment. It does not show that the payment was made.
- In this demo, "returned" means the simulated receiving bank sent the simulated instruction back. Real banks may reject a payment like this earlier, before it settles. Nothing is sent.
- Address lines are kept exactly as sent, so the check can show nothing else changed; a full repair would also tidy them.
- Other approaches exist, including published work by the network operator on using AI for postal data.

## For developers

- `src/core/`: the translation library (TypeScript, no browser or network code): parser, outcome, mapper, simulated receiver, findings, repair, nothing-else-changed check, receipt content.
- `src/ui/`: the return desk (React).
- `fixtures/mt103/` and `expected/returns/`: the made-up input messages and the hand-written expected answers. Both are read-only for the agent.
- `.kiro/`: the specs (`wire-core`, `wire-desk`), steering files and the HK1 hook.
- `powers/payment-migration-safety/`: a Kiro power with rules for payment-migration code.
- How Kiro was used: [docs/KIRO_USAGE.md](docs/KIRO_USAGE.md).

The checks are evidence, not proof: property tests and the nothing-else-changed check cover the supported fields of three made-up cases.

## Disclosure

Prep text (spec drafts, sample payment files, expected answers, mockup textures) was drafted with a separate LLM assistant, then entered and edited in Kiro by me; Kiro wrote all the code.

The textures in `public/assets/` are AI-generated concept textures (see [NOTICE.md](NOTICE.md)).

Swift, SWIFT, ISO and ISO 20022 are names or marks of their respective owners and are used here only to name file formats. Wire from Beyond is an independent project built for the Kiroween Hackathon 2026. It is not affiliated with, endorsed by or sponsored by Swift, ISO, Kiro or Amazon Web Services.

## Licence

MIT. See [LICENSE](LICENSE).
