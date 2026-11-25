#!/usr/bin/env node
// Fit check and screenshots (wire-desk U35, U6.4). Real browser: the installed Microsoft Edge via playwright-core
// (no browser download). Builds the app, serves dist/ with `vite preview`, drives the UI and measures it.
//
// Usage: node scripts/fit-check.mjs [--task T1] [--shots] [--skip-build]
//   --task   prefix for screenshot names (default "check")
//   --prod   assert the production build line (3 of 3); use after `npm run build` with --skip-build
//   --shots  save screenshots of every reachable state to docs/screens/ (or --out <folder>)
//
// data-testid contract (later tasks must keep these):
//   slip-line-13, box-town, box-country, review, select-country, select-town, confirm, edit-amount,
//   amount-input, apply-amount, run-check, revert, fail-row, counts-line, refused, case-option-F04|F08|F07
import { spawn, spawnSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const task = args.includes('--task') ? args[args.indexOf('--task') + 1] : 'check';
const shots = args.includes('--shots');
const skipBuild = args.includes('--skip-build');
// --prod: the site was built by `npm run build` (not the dev server); also assert the build line says 3 of 3.
const prod = args.includes('--prod');
const outArg = args.includes('--out') ? args[args.indexOf('--out') + 1] : 'docs/screens';
const PORT = 4179;
const BASE = `http://localhost:${PORT}/`;
const SIZES = [
  { w: 1440, h: 900 },
  { w: 390, h: 844 },
];
const THEMES = ['dark', 'light'];
const vite = join(root, 'node_modules/vite/bin/vite.js');

const results = [];
const record = (ok, name, detail = '') => {
  results.push({ ok, name, detail });
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? `  (${detail})` : ''}`);
};

async function waitForServer(url, ms = 20000) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    try {
      const r = await fetch(url);
      if (r.ok) return;
    } catch {
      /* not up yet */
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error('preview server did not start');
}

/** Bounding box of a test id, or null when it is not on the page. */
async function box(page, id) {
  const el = page.getByTestId(id).first();
  if ((await el.count()) === 0) return null;
  return el.boundingBox();
}

function inViewport(b, w, h) {
  return b !== null && b.x >= 0 && b.y >= 0 && b.x + b.width <= w + 0.5 && b.y + b.height <= h + 0.5;
}

async function noSideways(page) {
  return page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1);
}

/** Open a page and wait for the title; reload once if headless Edge stalls on the first load (seen about once in 120 loads). */
async function open(page, url) {
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      await page.goto(url, { timeout: 15000 });
      await page.waitForSelector('h1', { timeout: 10000 });
      await page.evaluate(() => document.fonts.ready);
      return;
    } catch (e) {
      if (attempt === 1) throw e;
    }
  }
}
/** Click a test id; retry once if the browser stalls while scrolling it into view (seen once in headless Edge at 390 px). */
async function click(page, id) {
  const el = page.getByTestId(id);
  try {
    await el.click({ timeout: 10000 });
  } catch {
    await el.scrollIntoViewIfNeeded();
    await el.click({ timeout: 10000 });
  }
}

/** Words and shapes that must not appear in the first view (U23 plus the evidence strip's vocabulary). */
const FIRST_VIEW_JARGON = [
  /TwnNm/, /Ctry/, /CdtTrfTxInf/, /GrpHdr/, /pacs\.008/i, /MT103/i, /UETR/, /\bBIC\b/, /BICFI/, /allowlist/i, /provenance/i,
  /absent-default/i, /[A-Za-z]+\/[A-Za-z@][A-Za-z]*\//, /:[0-9]{2}[A-Z]?:/, /core subset/i, /\bBEN\b/,
  /property test/i, /fixtures?\b/i, /\.kiro/, /\.(?:ts|tsx|mjs|json|md)\b/, /spec requirement/i, /\bhook\b/i, /\bPR12\b/, /\bR37\b/, /HK1/, /docs\//, /scripts\//, /src\//,
];

/** The text a person can see without scrolling: every rendered text node whose box meets the viewport. */
async function firstViewText(page) {
  return page.evaluate(() => {
    const out = [];
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      const text = (n.textContent ?? '').trim();
      if (!text) continue;
      const el = n.parentElement;
      if (!el || ['SCRIPT', 'STYLE'].includes(el.tagName)) continue;
      // Text inside a closed <details> is not shown, although this Edge still reports a box for it.
      let hidden = false;
      for (let a = el; a; a = a.parentElement) {
        if (a.tagName === 'SUMMARY') break;
        if (a.tagName === 'DETAILS' && !a.open) {
          hidden = true;
          break;
        }
      }
      if (hidden) continue;
      const style = getComputedStyle(el);
      if (style.visibility === 'hidden' || style.display === 'none' || Number.parseFloat(style.opacity) === 0) continue;
      const range = document.createRange();
      range.selectNodeContents(n);
      const r = range.getBoundingClientRect();
      if (r.width > 0 && r.height > 0 && r.top < window.innerHeight && r.bottom > 0 && r.left < window.innerWidth && r.right > 0) out.push(text);
    }
    return out.join('\n');
  });
}

async function has(page, id) {
  return (await page.getByTestId(id).count()) > 0;
}

// ---------- state drivers (each returns false when the UI for it is not built yet) ----------

async function toRepaired(page) {
  if (!(await has(page, 'review'))) return false;
  await click(page, 'review');
  if (!(await has(page, 'select-country'))) return false;
  await page.getByTestId('select-country').selectOption('PT');
  if (await has(page, 'select-town')) await page.getByTestId('select-town').selectOption('pt-porto');
  await click(page, 'confirm');
  return has(page, 'counts-line');
}

async function toFailed(page) {
  if (!(await toRepaired(page)) || !(await has(page, 'edit-amount'))) return false;
  await page.getByTestId('edit-amount').click();
  await page.getByTestId('amount-input').fill('3100.00');
  await click(page, 'apply-amount');
  await click(page, 'run-check');
  return has(page, 'fail-row');
}

async function toCase(page, key) {
  const change = page.getByRole('button', { name: 'Change case' });
  await change.click();
  if (!(await has(page, `case-option-${key}`))) return false;
  await page.getByTestId(`case-option-${key}`).click();
  return true;
}

const STATES = [
  { name: 'f04-returned', go: async () => true },
  { name: 'f04-repaired', go: toRepaired },
  { name: 'f04-failed', go: toFailed },
  { name: 'f08-returned', go: (p) => toCase(p, 'F08') },
  { name: 'f07-refused', go: async (p) => (await toCase(p, 'F07')) && has(p, 'refused') },
];

async function main() {
  if (!skipBuild) {
    const b = spawnSync(process.execPath, [vite, 'build'], { cwd: root, encoding: 'utf8' });
    if (b.status !== 0) {
      console.error(b.stdout, b.stderr);
      process.exit(2);
    }
  }
  const server = spawn(process.execPath, [vite, 'preview', '--port', String(PORT), '--strictPort'], { cwd: root, stdio: 'ignore' });
  const outDir = resolve(root, outArg);
  if (shots) mkdirSync(outDir, { recursive: true });
  const saved = [];
  let browser;
  try {
    await waitForServer(BASE);
    browser = await chromium.launch({ channel: 'msedge', headless: true });
    for (const { w, h } of SIZES) {
      for (const theme of THEMES) {
        for (const st of STATES) {
          const ctx = await browser.newContext({ viewport: { width: w, height: h }, colorScheme: theme, reducedMotion: 'reduce' });
          const page = await ctx.newPage();
          await open(page, BASE);
          const reached = await st.go(page);
          const tag = `${st.name} ${theme} ${w}x${h}`;
          if (!reached) {
            console.log(`skip ${tag}  (not built yet)`);
            await ctx.close();
            continue;
          }
          record(await noSideways(page), `no sideways scroll: ${tag}`);
          // Finding 4: the first view is plain; the evidence strip sits below it and is fully visible once scrolled to.
          {
            await page.evaluate(() => window.scrollTo(0, 0));
            const visible = await firstViewText(page);
            const hits = FIRST_VIEW_JARGON.filter((r) => r.test(visible)).map((r) => r.source);
            record(hits.length === 0, `first view has no technical words: ${tag}`, hits.join(' '));
            const stripTop = await page.evaluate(() => document.querySelector('.evidence-strip')?.getBoundingClientRect().top ?? -1);
            record(stripTop >= h, `evidence strip starts below the fold: ${tag}`, `top ${Math.round(stripTop)} of ${h}`);
            await page.locator('.evidence-strip').scrollIntoViewIfNeeded();
            await page.evaluate(() => document.querySelector('.evidence-strip')?.scrollIntoView({ block: 'center' }));
            const cards = await page.locator('.evidence-card').evaluateAll((els) =>
              els.map((e) => {
                const r = e.getBoundingClientRect();
                return r.top >= -1 && r.bottom <= window.innerHeight + 1 && r.left >= -1 && r.right <= window.innerWidth + 1;
              }),
            );
            record(cards.length === 3 && cards.every(Boolean), `all three evidence cards fully visible when scrolled to: ${tag}`, cards.join(','));
            await page.evaluate(() => window.scrollTo(0, 0));
          }
          if (st.name === 'f04-returned') {
            await page.evaluate(() => window.scrollTo(0, 0));
            for (const id of ['slip-line-13', 'box-town', 'box-country', 'review']) {
              const b = await box(page, id);
              record(inViewport(b, w, h), `first view shows ${id}: ${tag}`, b ? `bottom ${Math.round(b.y + b.height)} of ${h}` : 'missing');
            }
            if (theme === 'dark') {
              await page.getByText('About this run').focus();
              await page.keyboard.press('Enter');
              const open = await page.evaluate(() => document.querySelector('details.about')?.open === true);
              record(open, `About this run opens with Enter: ${w}x${h}`);
              await page.keyboard.press('Enter');
            }
          }
          if (prod && st.name === 'f04-repaired') {
            const line = await page.getByTestId('build-line').textContent();
            record(/^Expected values prepared independently of the translation: 3 of 3 cases match, checked in the build/.test(line ?? ''), `production build line reads 3 of 3: ${tag}`, line ?? 'missing');
          }
          if (st.name === 'f04-failed') {
            // At 1440x900 the whole failed state fits in the first view (Walter's T8 review).
            if (w >= 1100) {
              await page.evaluate(() => window.scrollTo(0, 0));
              for (const id of ['fail-row', 'revert', 'counts-line', 'ticks', 'receiver-line', 'amount-row']) {
                const b = await box(page, id);
                record(inViewport(b, w, h), `failed state shows ${id} without scrolling: ${tag}`, b ? `bottom ${Math.round(b.y + b.height)} of ${h}` : 'missing');
              }
            }
            // Revert is a real button: at least 44 px high, reachable by Tab, with a visible focus ring.
            const rb = await box(page, 'revert');
            record(rb !== null && rb.height >= 44, `Revert is at least 44 px high: ${tag}`, rb ? `${Math.round(rb.height)} px` : 'missing');
            await page.evaluate(() => (document.activeElement instanceof HTMLElement ? document.activeElement : null)?.blur());
            let reachedRevert = false;
            for (let i = 0; i < 80 && !reachedRevert; i++) {
              await page.keyboard.press('Tab');
              reachedRevert = await page.evaluate(() => document.activeElement?.getAttribute('data-testid') === 'revert');
            }
            const ring = reachedRevert
              ? await page.evaluate(() => {
                  const s = getComputedStyle(document.activeElement);
                  return s.outlineStyle !== 'none' && Number.parseFloat(s.outlineWidth) >= 2;
                })
              : false;
            record(reachedRevert && ring, `Revert reachable by Tab with a visible focus ring: ${tag}`);
            await page.getByTestId('fail-row').scrollIntoViewIfNeeded();
            const fr = await box(page, 'fail-row');
            const rv = await box(page, 'revert');
            record(inViewport(fr, w, h) && inViewport(rv, w, h), `FAILED row and Revert fully visible together: ${tag}`);
          }
          if (shots) {
            await page.evaluate(() => {
              (document.activeElement instanceof HTMLElement ? document.activeElement : null)?.blur();
              window.scrollTo(0, 0);
            });
            const file = `${task}-${st.name}-${theme}-${w}x${h}.png`;
            await page.screenshot({ path: join(outDir, file) });
            saved.push(file);
          }
          await ctx.close();
        }
      }
    }
    // Capture scenes (?scene=...): each reaches its screen on load, says RUN: REPLAY, and does not scroll sideways.
    const SCENE_EXPECT = {
      'f04-returned': 'review',
      'f04-review': 'confirm',
      'f04-repaired': 'counts-line',
      'f04-failed': 'fail-row',
      'f04-reverted': 'run-check',
      f08: 'review',
      f07: 'refused',
    };
    for (const { w, h } of SIZES) {
      for (const [scene, testId] of Object.entries(SCENE_EXPECT)) {
        const ctx = await browser.newContext({ viewport: { width: w, height: h }, colorScheme: 'dark', reducedMotion: 'reduce' });
        const page = await ctx.newPage();
        await open(page, `${BASE}?scene=${scene}`);
        const tag = `scene ${scene} ${w}x${h}`;
        record(await has(page, testId), `${tag} reaches ${testId}`);
        record((await page.getByTestId('replay-tag').count()) === 1, `${tag} shows RUN: REPLAY on the frame`);
        await page.getByText('About this run').click();
        const text = await page.locator('details.about').textContent();
        record(/RUN: REPLAY/.test(text ?? '') && !/RUN: LIVE/.test(text ?? ''), `${tag} About this run says RUN: REPLAY`);
        record(await noSideways(page), `${tag} no sideways scroll`);
        if (shots) {
          await page.getByText('About this run').click();
          await page.evaluate(() => window.scrollTo(0, 0));
          const file = `${task}-scene-${scene}-dark-${w}x${h}.png`;
          await page.screenshot({ path: join(outDir, file) });
          saved.push(file);
        }
        await ctx.close();
      }
    }
  } finally {
    await browser?.close();
    server.kill();
  }
  if (saved.length) console.log(`saved ${saved.length} screenshots to docs/screens/:\n  ${saved.join('\n  ')}`);
  const failed = results.filter((r) => !r.ok).length;
  console.log(`${results.length - failed} passed, ${failed} failed`);
  process.exit(failed ? 1 : 0);
}

main().catch((e) => {
  console.error(e);
  process.exit(2);
});
