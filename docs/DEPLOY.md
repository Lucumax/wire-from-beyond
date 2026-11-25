# Deploy Wire from Beyond (Cloudflare Pages, Direct Upload)

The app is a static site. Building it needs no account. Only the upload needs your own Cloudflare login. Nothing in this repo holds a key or a token, and none should be added.

Source: Cloudflare docs, "Direct Upload" (developers.cloudflare.com/pages/get-started/direct-upload/, page dated 21 April 2026, read 24 November 2026). Check that page again on the day; Cloudflare may change the commands.

## 1. Build (no login)

Node.js 22.22.2 or later in the 22 line, 24.15.0 or later in the 24 line, or 26 and up (see `engines` in `package.json`; the build was tested with Node 24.18 and npm 11). From a clean checkout:

```sh
npm ci
npm run build
```

What `npm run build` does:

1. `prebuild` runs `scripts/build-status.mjs`, which runs the whole test suite once and writes the line "K of 3 cases match the expected values prepared independently of the translation" for the check panel (git-ignored file `src/ui/generated/build-status.json`).
2. `build` runs `tsc --noEmit` and `vite build`. The site goes to `dist/`.
3. `postbuild` runs `scripts/check-dist.mjs`, which fails the build if anything in `dist/` points outside `dist/` (no external fonts, no external scripts, no missing files).

Check it locally (no login):

```sh
npm run preview          # serves dist/ at http://localhost:4173
npm run preview-check    # starts the preview, fetches the page, the script and one texture, stops
```

## 2. Log in to Cloudflare (you, once)

This is the only step that needs your account. It opens a browser window to sign in and stores the login on your machine, not in the repo.

```sh
npx wrangler login
```

`npx` downloads Wrangler (Cloudflare's command-line tool) the first time. It is not a project dependency.

## 3. Create the project (you, once)

```sh
npx wrangler pages project create
```

Wrangler asks for:

- the project name: `wire-from-beyond` (if it is taken, Cloudflare adds a few random characters);
- the production branch: `main`.

Wrangler saves both in `node_modules/.cache/wrangler`, so later deploys reuse them.

## 4. Deploy (you, each time)

```sh
npm run build
npx wrangler pages deploy dist
```

Where the URL appears:

- Wrangler prints the deployment URL at the end of the deploy command.
- The production site is at `https://<PROJECT_NAME>.pages.dev` (for example `https://wire-from-beyond.pages.dev` if the name was free).
- The Cloudflare dashboard lists it under **Workers & Pages**, then the project.

A preview deployment on another branch:

```sh
npx wrangler pages deploy dist --branch=<BRANCH_NAME>
```

It is served at `https://<BRANCH_NAME>.<PROJECT_NAME>.pages.dev`.

Record the URL in `docs/kiro-diary.md`.

## Without the command line

The dashboard also takes a folder: **Workers & Pages** > **Create application** > **Get started** > **Drag and drop your files**, enter the project name, drop the `dist` folder, then **Deploy site**.

## Notes

- A Direct Upload project cannot be switched to Git integration later (Cloudflare docs); a Git-connected site would be a new project.
- Limits per the docs: 20,000 files and 25 MiB per file with Wrangler. `dist/` has about 40 files, all well under 1 MiB.
- The app makes no network request while it runs: fonts, textures and the three cases are inside `dist/`.
