// Drives the real app to each screen state (task 8). Values come from the core; nothing is typed but the
// test's own edit "3100.00".
import { renderApp } from './helpers';

export type StateName = 'f04-returned' | 'f04-review' | 'f04-reviewing' | 'f04-repaired' | 'f04-edited' | 'f04-failed' | 'f04-reverted' | 'f08-returned' | 'f08-repaired' | 'f07-refused';

export const STATE_NAMES: readonly StateName[] = [
  'f04-returned', 'f04-review', 'f04-reviewing', 'f04-repaired', 'f04-edited', 'f04-failed', 'f04-reverted', 'f08-returned', 'f08-repaired', 'f07-refused',
];

export async function reach(name: StateName, opts: { dark?: boolean; reducedMotion?: boolean } = {}) {
  const r = renderApp(opts);
  const { user, screen } = r;
  const changeCase = async (key: 'F08' | 'F07') => {
    await user.click(screen.getByRole('button', { name: 'Change case' }));
    await user.click(screen.getByTestId(`case-option-${key}`));
  };
  const repairF04 = async () => {
    await user.click(screen.getByTestId('review'));
    await user.selectOptions(screen.getByTestId('select-country'), 'PT');
    await user.selectOptions(screen.getByTestId('select-town'), 'pt-porto');
    await user.click(screen.getByTestId('confirm'));
  };
  const edit = async () => {
    await user.click(screen.getByTestId('edit-amount'));
    await user.clear(screen.getByTestId('amount-input'));
    await user.type(screen.getByTestId('amount-input'), '3100.00');
    await user.click(screen.getByTestId('apply-amount'));
  };
  switch (name) {
    case 'f04-returned':
      break;
    case 'f04-review':
      await user.click(screen.getByTestId('review'));
      await user.selectOptions(screen.getByTestId('select-country'), 'PT');
      await user.selectOptions(screen.getByTestId('select-town'), 'pt-porto');
      break;
    case 'f04-reviewing':
      await user.click(screen.getByTestId('review'));
      await user.selectOptions(screen.getByTestId('select-country'), 'PT');
      break;
    case 'f04-repaired':
      await repairF04();
      break;
    case 'f04-edited':
      await repairF04();
      await edit();
      break;
    case 'f04-failed':
      await repairF04();
      await edit();
      await user.click(screen.getByTestId('run-check'));
      break;
    case 'f04-reverted':
      await repairF04();
      await edit();
      await user.click(screen.getByTestId('run-check'));
      await user.click(screen.getByTestId('revert'));
      break;
    case 'f08-returned':
      await changeCase('F08');
      break;
    case 'f08-repaired':
      await changeCase('F08');
      await user.click(screen.getByTestId('review'));
      await user.selectOptions(screen.getByTestId('select-country'), 'PT');
      await user.click(screen.getByTestId('confirm'));
      break;
    case 'f07-refused':
      await changeCase('F07');
      break;
  }
  return r;
}

/** Every text a person can see or hear on the page (visible text plus accessible names), dialogs included. */
export function allUiText(container: HTMLElement): string {
  const parts = [container.textContent ?? ''];
  for (const el of container.querySelectorAll<HTMLElement>('[aria-label],[title],[alt]')) {
    parts.push(el.getAttribute('aria-label') ?? '', el.getAttribute('title') ?? '', el.getAttribute('alt') ?? '');
  }
  return parts.join('\n');
}
