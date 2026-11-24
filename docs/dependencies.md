# Dependencies

Every dependency needs a line here: name, version installed, licence, why. Keep the list short (tech.md).

## Runtime

| Name | Version | Licence | Why |
|---|---|---|---|
| react | 19.3.1 | MIT | UI (wire-desk) |
| react-dom | 19.3.1 | MIT | UI rendering (wire-desk) |

`src/core` imports none of these.

## Development

| Name | Version | Licence | Why |
|---|---|---|---|
| typescript | 7.0.2 | Apache-2.0 | strict type checking |
| vite | 8.3.8 | MIT | dev server and static build |
| @vitejs/plugin-react | 6.3.0 | MIT | React support in Vite |
| vitest | 5.1.1 | MIT | unit tests |
| fast-check | 4.11.0 | MIT | property tests |
| @types/react | 19.3.0 | MIT | React types |
| @types/react-dom | 19.3.0 | MIT | React DOM types |
| @types/node | 26.6.6 | MIT | Node types for tests (`node:fs`, `node:crypto`) |
| @xmldom/xmldom | 0.9.12 | MIT | test-only XML parser for the F04 read-back (R38a); never imported by `src/` |

## Data

| Name | Source | Licence | Why |
|---|---|---|---|
| `src/data/places.json` | hand-written demo list of about 40 towns, labelled demo list, not complete; synthetic; MIT (this repo) | MIT (this repo) | town candidates (R34) |
| `src/data/iso3166-alpha2.json` | ISO 3166-1 alpha-2 codes typed from the public list [VERIFY against the ISO list] | codes are facts; file MIT (this repo) | country checks (R12, R13) |
