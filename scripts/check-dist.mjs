#!/usr/bin/env node
// Checks that the built site in dist/ references nothing outside dist/ (wire-desk U36: static and local).
// Resource references checked: HTML src/href/srcset, CSS url() and @import, JS strings that name a built asset path,
// and absolute URLs passed to fetch, dynamic import, workers, XHR open and WebSocket.
// Absolute http(s) or protocol-relative resource references fail. Plain text URLs inside JS (for example
// a library's error-help link) are not resource loads and are not checked.
// Usage: node scripts/check-dist.mjs [distDir]   (runs automatically after `npm run build`)
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

/** Every resource reference in one file's text, by file type. */
export function referencesIn(kind, text) {
  const refs = [];
  if (kind === 'html') {
    for (const m of text.matchAll(/\b(?:src|href)\s*=\s*["']([^"']+)["']/gi)) refs.push(m[1]);
  }
  if (kind === 'css' || kind === 'html') {
    for (const m of text.matchAll(/url\(\s*["']?([^"')]+)["']?\s*\)/gi)) refs.push(m[1]);
  }
  if (kind === 'css' || kind === 'html') {
    for (const m of text.matchAll(/@import\s+(?:url\(\s*)?["']?([^"');\s]+)/gi)) refs.push(m[1]);
  }
  if (kind === 'html') {
    for (const m of text.matchAll(/\bsrcset\s*=\s*["']([^"']+)["']/gi)) for (const part of m[1].split(',')) refs.push(part.trim().split(/\s+/)[0]);
  }
  if (kind === 'js') {
    for (const m of text.matchAll(/["'`](\/assets\/[^"'`]+)["'`]/g)) refs.push(m[1]);
    // Absolute URLs that are actually loaded: fetch, dynamic import, workers, XHR.
    for (const m of text.matchAll(/\b(?:fetch|import|importScripts|Worker|EventSource|WebSocket)\(\s*["'`]((?:https?|wss?):\/\/[^"'`]+|\/\/[^"'`]+)["'`]/g)) refs.push(m[1]);
    for (const m of text.matchAll(/\.open\(\s*["'`][A-Z]+["'`]\s*,\s*["'`]((?:https?:)?\/\/[^"'`]+)["'`]/g)) refs.push(m[1]);
  }
  // Skip inline data, fragment references (also URL-encoded "%23", as used inside inline SVG data URLs) and URNs.
  return [...new Set(refs)].filter((r) => !r.startsWith('data:') && !r.startsWith('#') && !/^%23/i.test(r) && !r.startsWith('urn:'));
}

/** Problems for one reference made from a file at fromDir inside distDir. */
export function problemFor(ref, fromDir, distDir) {
  if (/^(https?:)?\/\//i.test(ref)) return `external reference ${ref}`;
  if (/^[a-z][a-z0-9+.-]*:/i.test(ref)) return `non-file reference ${ref}`;
  const clean = ref.split(/[?#]/)[0];
  const target = clean.startsWith('/') ? join(distDir, clean) : resolve(fromDir, clean);
  const rel = relative(distDir, target);
  if (rel.startsWith('..') || rel.split(sep)[0] === '..') return `reference outside dist/: ${ref}`;
  if (!existsSync(target)) return `missing file in dist/: ${ref}`;
  return null;
}

function walk(dir) {
  return readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}

export function checkDist(distDir) {
  const problems = [];
  let files = 0;
  let refs = 0;
  for (const file of walk(distDir)) {
    const kind = file.endsWith('.html') ? 'html' : file.endsWith('.css') ? 'css' : file.endsWith('.js') ? 'js' : null;
    if (!kind) continue;
    files += 1;
    for (const ref of referencesIn(kind, readFileSync(file, 'utf8'))) {
      refs += 1;
      const p = problemFor(ref, dirname(file), distDir);
      if (p) problems.push(`${relative(distDir, file)}: ${p}`);
    }
  }
  return { files, refs, problems };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
  const dist = resolve(root, process.argv[2] ?? 'dist');
  if (!existsSync(join(dist, 'index.html'))) {
    console.error(`No ${relative(root, dist)}/index.html. Run npm run build first.`);
    process.exit(2);
  }
  const { files, refs, problems } = checkDist(dist);
  for (const p of problems) console.log(`FAIL ${p}`);
  console.log(`check-dist: ${files} files, ${refs} references, ${problems.length} problems`);
  process.exit(problems.length ? 1 : 0);
}
