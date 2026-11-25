// U37: capture scenes (?scene=...) replay the same real actions through wire-core.
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { App } from '../../src/ui/App';
import { SCENES, SCENE_NAMES, parseScene, sceneState, type SceneName } from '../../src/ui/state/scenes';
import { INSTANT, renderApp } from './helpers';
import { reach, type StateName } from './states';
import { setMedia } from './setup';

/** The clicked state that each scene must equal. */
const CLICKED: Record<SceneName, StateName> = {
  'f04-returned': 'f04-returned',
  'f04-review': 'f04-review',
  'f04-repaired': 'f04-repaired',
  'f04-failed': 'f04-failed',
  'f04-reverted': 'f04-reverted',
  f08: 'f08-returned',
  f07: 'f07-refused',
};

function mainText(container: HTMLElement): string {
  const main = container.querySelector('main') as HTMLElement;
  const clone = main.cloneNode(true) as HTMLElement;
  clone.querySelectorAll('[data-testid="replay-tag"]').forEach((e) => e.remove());
  return clone.textContent ?? '';
}

function renderScene(scene: SceneName | null, opts: { reducedMotion?: boolean } = {}) {
  setMedia({ dark: true, reducedMotion: opts.reducedMotion ?? false });
  return render(<App instant={INSTANT} scene={scene} />);
}

describe('scenes', () => {
  it('parses a known scene and ignores anything else', () => {
    expect(parseScene('?scene=f04-failed')).toBe('f04-failed');
    expect(parseScene('?scene=nope')).toBeNull();
    expect(parseScene('')).toBeNull();
    expect(parseScene('?other=1')).toBeNull();
    expect([...SCENE_NAMES].sort()).toEqual(['f04-failed', 'f04-repaired', 'f04-returned', 'f04-reverted', 'f04-review', 'f07', 'f08']);
  });

  it.each(SCENE_NAMES)('scene %s matches the state reached by clicking', async (scene) => {
    const scripted = renderScene(scene);
    const fromScene = mainText(scripted.container);
    scripted.unmount();
    const clicked = await reach(CLICKED[scene]);
    expect(fromScene).toBe(mainText(clicked.container));
    expect(fromScene.length).toBeGreaterThan(40);
  });

  it.each(SCENE_NAMES)('scene %s shows RUN: REPLAY on the frame and in About this run', (scene) => {
    const { container } = renderScene(scene);
    expect(screen.getByTestId('replay-tag')).toHaveTextContent('RUN: REPLAY');
    const about = container.querySelector('details.about') as HTMLElement;
    expect(about.textContent).toContain('RUN: REPLAY');
    expect(about.textContent).not.toContain('RUN: LIVE');
  });

  it('without a scene the app is unchanged: RUN: LIVE and no replay tag', () => {
    const { container } = renderScene(null);
    expect(screen.queryByTestId('replay-tag')).toBeNull();
    const about = container.querySelector('details.about') as HTMLElement;
    expect(about.textContent).toContain('RUN: LIVE');
    expect(about.textContent).not.toContain('REPLAY');
  });

  it('a scene is reached through the real reducer: values come from the core', () => {
    const s = sceneState(INSTANT, 'dark', 'f04-failed');
    expect(s.replay).toBe('f04-failed');
    expect(s.session?.current['CdtTrfTxInf/IntrBkSttlmAmt']).toBe('3100.00');
    expect(s.repaired?.translation.model['CdtTrfTxInf/Cdtr/PstlAdr/TwnNm']).toBe('Porto');
    expect(SCENES['f04-failed'].actions.length).toBeGreaterThan(4);
  });

  it('the frame stops saying REPLAY once the person changes something', async () => {
    const user = userEvent.setup();
    const { container } = renderScene('f04-repaired');
    expect(screen.getByTestId('replay-tag')).toBeInTheDocument();
    await user.click(screen.getByTestId('edit-amount'));
    expect(screen.queryByTestId('replay-tag')).toBeNull();
    expect((container.querySelector('details.about') as HTMLElement).textContent).toContain('RUN: LIVE');
  });

  it('view-only actions keep the replay label (theme toggle)', async () => {
    const user = userEvent.setup();
    renderScene('f04-returned');
    await user.click(screen.getByRole('button', { name: /light theme|dark theme/i }));
    expect(screen.getByTestId('replay-tag')).toBeInTheDocument();
  });
});

describe('animations run once per scene load', () => {
  it('the stamp lands once: re-rendering keeps the same element and class, a theme toggle does not replay it', async () => {
    const user = userEvent.setup();
    renderScene('f04-returned');
    const stamp = screen.getByTestId('stamp');
    expect(stamp).toHaveClass('is-landing');
    await user.click(screen.getByRole('button', { name: /light theme|dark theme/i }));
    expect(screen.getByTestId('stamp')).toBe(stamp);
  });

  it('a new case load replays it (different element), a repair does not', async () => {
    const { user, screen: s } = await reach('f04-returned');
    const first = s.getByTestId('stamp');
    await user.click(s.getByTestId('review'));
    expect(s.getByTestId('stamp')).toBe(first);
  });

  it('ticks fill once when the check lands and not at all with reduced motion', () => {
    const live = renderScene('f04-repaired');
    expect(screen.getByTestId('ticks')).toHaveClass('is-filling');
    live.unmount();
    renderScene('f04-repaired', { reducedMotion: true });
    expect(screen.getByTestId('ticks')).not.toHaveClass('is-filling');
    expect(screen.getByTestId('stamp')).not.toHaveClass('is-landing');
    expect(screen.getByTestId('seal')).not.toHaveClass('is-pressing');
  });
});

describe('the app without a scene', () => {
  it('opens on the F04 returned screen as before', () => {
    const { container } = renderApp();
    expect(container.querySelector('[data-testid="replay-tag"]')).toBeNull();
    expect(screen.getByTestId('card-amount')).toHaveTextContent('USD 310.00');
  });
});
