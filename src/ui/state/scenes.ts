// Capture scenes for the demo film (?scene=...). A scene is a list of the same user actions a person clicks,
// replayed through the same reducer and wire-core. Nothing is typed in except the choices and the one test edit
// a person makes ("3100.00" in the amount field). Without the parameter the app is unchanged.
import type { Instant } from '../../core/types';
import { deskReducer, initialState, type DeskAction, type DeskState, type Theme } from './desk';

export const SCENE_NAMES = ['f04-returned', 'f04-review', 'f04-repaired', 'f04-failed', 'f04-reverted', 'f08', 'f07'] as const;
export type SceneName = (typeof SCENE_NAMES)[number];

const REPAIR_F04: DeskAction[] = [
  { type: 'review' },
  { type: 'chooseCountry', country: 'PT' },
  { type: 'chooseTown', placeEntryId: 'pt-porto' },
  { type: 'confirm' },
];
const EDIT_AMOUNT: DeskAction[] = [{ type: 'startEdit' }, { type: 'setDraft', value: '3100.00' }, { type: 'applyEdit' }];

/** What each scene shows, in the actions that reach it. */
export const SCENES: Readonly<Record<SceneName, { caseKey: 'F04' | 'F08' | 'F07'; actions: readonly DeskAction[]; describes: string }>> = {
  'f04-returned': { caseKey: 'F04', actions: [], describes: 'The returned instruction, as the app opens.' },
  'f04-review': {
    caseKey: 'F04',
    actions: REPAIR_F04.slice(0, 3),
    describes: 'Review address pressed, Portugal and Porto chosen, ready to Confirm.',
  },
  'f04-repaired': { caseKey: 'F04', actions: REPAIR_F04, describes: 'Confirmed, with the check passing (the counts come from the core).' },
  'f04-failed': {
    caseKey: 'F04',
    actions: [...REPAIR_F04, ...EDIT_AMOUNT, { type: 'check' }],
    describes: 'Amount edited and checked: FAILED, Revert beside it, receiver skipped.',
  },
  'f04-reverted': {
    caseKey: 'F04',
    actions: [...REPAIR_F04, ...EDIT_AMOUNT, { type: 'check' }, { type: 'revert' }],
    describes: 'Reverted: both results show Not checked until Check.',
  },
  f08: { caseKey: 'F08', actions: [], describes: 'The town was never supplied.' },
  f07: { caseKey: 'F07', actions: [], describes: 'Refused: a charges option the app does not read.' },
};

/** The scene named in a query string, or null when absent or unknown (the app then behaves as normal). */
export function parseScene(search: string): SceneName | null {
  const value = new URLSearchParams(search).get('scene');
  return (SCENE_NAMES as readonly string[]).includes(value ?? '') ? (value as SceneName) : null;
}

/** Replays the scene's actions through the real reducer and marks the state as a replay. */
export function sceneState(instant: Instant, theme: Theme, scene: SceneName): DeskState {
  const { caseKey, actions } = SCENES[scene];
  const end = actions.reduce(deskReducer, initialState(instant, theme, caseKey));
  return { ...end, replay: scene };
}
