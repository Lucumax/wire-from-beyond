#!/usr/bin/env node
// Starts `vite preview` for a built folder, fetches the page and one asset, then stops.
// Usage: node scripts/preview-check.mjs [projectDir]   (default: this repo)
import { spawn } from 'node:child_process';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const dir = resolve(root, process.argv[2] ?? '.');
const PORT = 4180;
const server = spawn(process.execPath, [join(dir, 'node_modules/vite/bin/vite.js'), 'preview', '--port', String(PORT), '--strictPort'], { cwd: dir, stdio: 'ignore' });
let code = 1;
try {
  let html = '';
  for (let i = 0; i < 80 && !html; i++) {
    await new Promise((r) => setTimeout(r, 250));
    try {
      const r = await fetch(`http://localhost:${PORT}/`);
      if (r.ok) html = await r.text();
    } catch {
      /* not up yet */
    }
  }
  const script = /src="(\/assets\/[^"]+\.js)"/.exec(html)?.[1];
  const js = script ? await fetch(`http://localhost:${PORT}${script}`) : null;
  const stamp = await fetch(`http://localhost:${PORT}/assets/stamp_returned_C3.webp`);
  const title = /<title>([^<]+)<\/title>/.exec(html)?.[1];
  console.log(`preview: page ${html ? 'ok' : 'missing'}, title "${title}", script ${js?.ok ? 'ok' : 'missing'}, stamp ${stamp.ok ? 'ok' : 'missing'}`);
  code = html && js?.ok && stamp.ok && title === 'Wire from Beyond' ? 0 : 1;
} finally {
  // Wait for the server to stop and let Node exit on its own (process.exit here trips a libuv assertion on Windows).
  await new Promise((r) => { server.once('exit', r); server.kill(); });
}
process.exitCode = code;
