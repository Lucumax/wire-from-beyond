// U29 to U31, U33, U34.2: the five must-have moments, and reduced motion turns every animation off.
import { describe, expect, it } from 'vitest';
import { reach } from './states';

describe('must-have moments', () => {
  it('1. the RETURNED stamp lands once on the payment card', async () => {
    const { screen } = await reach('f04-returned');
    expect(screen.getByTestId('stamp')).toHaveClass('is-landing');
  });

  it('2. the empty boxes glow until filled, and the glow goes as each is set', async () => {
    const before = await reach('f04-returned');
    expect(before.screen.getByTestId('box-town')).toHaveAttribute('data-state', 'empty');
    expect(before.screen.getByTestId('box-country')).toHaveAttribute('data-state', 'empty');
    expect(before.container.querySelector('.app')).toHaveClass('motion');
    before.unmount();
    const after = await reach('f04-repaired');
    expect(after.screen.getByTestId('box-town')).toHaveAttribute('data-state', 'filled');
    expect(after.screen.getByTestId('box-country')).toHaveAttribute('data-state', 'filled');
  });

  it('3. the check lands: real counts, ticks filling, pass line and the wax seal', async () => {
    const { screen } = await reach('f04-repaired');
    expect(screen.getByTestId('counts-line')).toHaveTextContent('27 unchanged. 2 changed, both by you.');
    expect(screen.getByTestId('ticks')).toHaveClass('is-filling');
    expect(screen.getByTestId('ticks').querySelectorAll('li')).toHaveLength(29);
    expect(screen.getByTestId('receiver-line')).toHaveTextContent('Passes this simulated check. Nothing is sent.');
    expect(screen.getByTestId('seal')).toHaveClass('is-pressing');
  });

  it('4. break it: Not checked, FAILED in red with Revert beside it, then back to the pass', async () => {
    const edited = await reach('f04-edited');
    expect(edited.screen.getByTestId('counts-line')).toHaveTextContent('Not checked');
    edited.unmount();
    const failed = await reach('f04-failed');
    const row = failed.screen.getByTestId('fail-row');
    expect(row).toHaveTextContent('FAILED. Amount: USD 310.00 to USD 3100.00, not on the repair list');
    expect(row).toContainElement(failed.screen.getByTestId('revert'));
    failed.unmount();
    const back = await reach('f04-reverted');
    expect(back.screen.getByTestId('counts-line')).toHaveTextContent('Not checked');
    await back.user.click(back.screen.getByTestId('run-check'));
    expect(back.screen.getByTestId('counts-line')).toHaveTextContent('27 unchanged. 2 changed, both by you.');
  });

  it('5. the repaired stamp fades to a quarter', async () => {
    const { screen } = await reach('f04-repaired');
    expect(screen.getByTestId('stamp').style.opacity).toBe('0.25');
  });
});

describe('reduced motion', () => {
  it('no animation classes with reduced motion', async () => {
    const { container, screen } = await reach('f04-repaired', { reducedMotion: true });
    expect(container.querySelector('.app')).not.toHaveClass('motion');
    expect(screen.getByTestId('stamp')).not.toHaveClass('is-landing');
    expect(screen.getByTestId('ticks')).not.toHaveClass('is-filling');
    expect(screen.getByTestId('seal')).not.toHaveClass('is-pressing');
  });

  it('every CSS animation sits behind .motion or a reduced-motion guard', async () => {
    const { readFileSync, readdirSync } = await import('node:fs');
    const { resolve } = await import('node:path');
    const dir = resolve(import.meta.dirname, '../../src/ui/styles');
    const css = readdirSync(dir).filter((f) => f.endsWith('.css')).map((f) => [f, readFileSync(resolve(dir, f), 'utf8')] as const);
    const all = css.map(([, c]) => c).join('\n');
    expect(all).toMatch(/@media \(prefers-reduced-motion: reduce\)[\s\S]*animation: none !important/);
    for (const [file, c] of css) {
      for (const rule of c.matchAll(/([^{}]+)\{[^{}]*\banimation:\s*(?!none)[a-z-]+[^{}]*\}/g)) {
        const selector = (rule[1] as string).trim();
        if (selector.startsWith('@keyframes') || /^[0-9%]/.test(selector)) continue;
        expect(selector.includes('.motion') || selector.includes('.is-landing'), `${file}: ${selector}`).toBe(true);
      }
    }
  });
});
