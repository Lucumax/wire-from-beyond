// Desk state, held in memory only. FROZEN after wire-desk task 1: change only through the orchestrator.
// The reducer calls wire-core's public functions and nothing else computes a value, a diff or a count.
import { contentHash } from '../../core/hash';
import { runCase } from '../../core/pipeline';
import { PLACES } from '../../core/places';
import { RECEIVER_POLICY_V1 } from '../../core/receiver';
import { confirmRepair, proposeRepair } from '../../core/repair';
import { editValue, revert, runCheck, startSession } from '../../core/status';
import type {
  CaseResult,
  CheckSession,
  ConfirmationRecord,
  Instant,
  LeafPath,
  RepairChoice,
  Translation,
} from '../../core/types';
import { CASES, type CaseKey } from '../cases';

export type Stage = 'returned' | 'reviewing' | 'repaired';
export type Theme = 'light' | 'dark';

/** The only editable path (U6.1). */
export const AMOUNT_PATH: LeafPath = 'CdtTrfTxInf/IntrBkSttlmAmt';

export interface DeskState {
  instant: Instant;
  caseKey: CaseKey;
  result: CaseResult;
  stage: Stage;
  choice: RepairChoice;
  repaired: { translation: Translation; record: ConfirmationRecord } | null;
  session: CheckSession | null;
  /** Non-null while the amount field is open. */
  draftAmount: string | null;
  theme: Theme;
  detailPath: LeafPath | null;
  tableOpen: boolean;
  caseListOpen: boolean;
  /** Bumped on every case load so the stamp lands once per case (U29). */
  loadId: number;
  /** The capture scene this state was replayed from (U9.3, U37); null for a live session. Cleared by any data-changing action. */
  replay: string | null;
}

export type DeskAction =
  | { type: 'selectCase'; caseKey: CaseKey }
  | { type: 'review' }
  | { type: 'chooseCountry'; country: string | null }
  | { type: 'chooseTown'; placeEntryId: string | null }
  | { type: 'confirm' }
  | { type: 'cancel' }
  | { type: 'startEdit' }
  | { type: 'setDraft'; value: string }
  | { type: 'applyEdit' }
  | { type: 'cancelEdit' }
  | { type: 'check' }
  | { type: 'revert' }
  | { type: 'openDetail'; path: LeafPath }
  | { type: 'closeDetail' }
  | { type: 'toggleTable' }
  | { type: 'toggleTheme' }
  | { type: 'openCaseList' }
  | { type: 'closeCaseList' };

const NO_CHOICE: RepairChoice = Object.freeze({ country: null, placeEntryId: null });

/** A decimal string as typed: digits, optionally a point and digits. Kept a string. */
export const AMOUNT_TEXT = /^[0-9]+(\.[0-9]+)?$/;

export function initialState(instant: Instant, theme: Theme, caseKey: CaseKey = 'F04', loadId = 0): DeskState {
  return {
    instant,
    caseKey,
    result: runCase(CASES[caseKey].text, instant),
    stage: 'returned',
    choice: NO_CHOICE,
    repaired: null,
    session: null,
    draftAmount: null,
    theme,
    detailPath: null,
    tableOpen: false,
    caseListOpen: false,
    loadId,
    replay: null,
  };
}

/** Actions that only change what is shown, not any result: a replayed frame stays a replay through them. */
const VIEW_ONLY: ReadonlySet<DeskAction['type']> = new Set(['toggleTheme', 'toggleTable', 'openCaseList', 'closeCaseList', 'openDetail', 'closeDetail']);

/** The reducer. A replayed scene turns into a live session as soon as an action changes data (U9.3). */
export function deskReducer(state: DeskState, action: DeskAction): DeskState {
  const next = reduceDesk(state, action);
  if (next === state || state.replay === null || VIEW_ONLY.has(action.type)) return next;
  return { ...next, replay: null };
}

function reduceDesk(state: DeskState, action: DeskAction): DeskState {
  switch (action.type) {
    case 'selectCase':
      return { ...initialState(state.instant, state.theme, action.caseKey, state.loadId + 1), tableOpen: state.tableOpen };
    case 'review':
      return state.result.translation && state.stage === 'returned' ? { ...state, stage: 'reviewing' } : state;
    case 'chooseCountry':
      return { ...state, choice: { country: action.country, placeEntryId: null } };
    case 'chooseTown':
      return { ...state, choice: { ...state.choice, placeEntryId: action.placeEntryId } };
    case 'confirm': {
      const t = state.result.translation;
      if (!t || state.stage !== 'reviewing') return state;
      const proposal = proposeRepair(t, state.result.findings, state.choice, PLACES);
      if (!proposal.ok) return state;
      const repaired = confirmRepair(t, proposal, PLACES, state.instant);
      const session = runCheck(startSession(t.model, repaired.translation.model), RECEIVER_POLICY_V1);
      return { ...state, stage: 'repaired', repaired, session };
    }
    case 'cancel':
      return state.stage === 'reviewing' ? { ...state, stage: 'returned', choice: NO_CHOICE } : state;
    case 'startEdit': {
      if (!state.session || !state.repaired) return state;
      // One edit at a time: Revert undoes the last edit only, so a second edit is refused until the first is reverted.
      if (contentHash(state.session.current) !== contentHash(state.repaired.translation.model)) return state;
      return { ...state, draftAmount: state.session.current[AMOUNT_PATH] ?? '' };
    }
    case 'setDraft':
      return state.draftAmount === null ? state : { ...state, draftAmount: action.value };
    case 'applyEdit': {
      if (!state.session || state.draftAmount === null || !AMOUNT_TEXT.test(state.draftAmount)) return state;
      if (state.draftAmount === state.session.current[AMOUNT_PATH]) return { ...state, draftAmount: null };
      return { ...state, session: editValue(state.session, AMOUNT_PATH, state.draftAmount), draftAmount: null };
    }
    case 'cancelEdit':
      return { ...state, draftAmount: null };
    case 'check':
      return state.session ? { ...state, session: runCheck(state.session, RECEIVER_POLICY_V1), draftAmount: null } : state;
    case 'revert':
      return state.session ? { ...state, session: revert(state.session), draftAmount: null } : state;
    case 'openDetail':
      return { ...state, detailPath: action.path };
    case 'closeDetail':
      return { ...state, detailPath: null };
    case 'toggleTable':
      return { ...state, tableOpen: !state.tableOpen };
    case 'toggleTheme':
      return { ...state, theme: state.theme === 'dark' ? 'light' : 'dark' };
    case 'openCaseList':
      return { ...state, caseListOpen: true };
    case 'closeCaseList':
      return { ...state, caseListOpen: false };
  }
}
