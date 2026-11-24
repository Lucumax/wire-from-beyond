// Pure view models from DeskState. FROZEN after wire-desk task 1 (add, do not change).
// Every value comes from wire-core output; the UI only chooses words and layout.
import { contentHash } from '../../core/hash';
import { PLACES, placeCandidates } from '../../core/places';
import { afterRepairStatus, proposeRepair } from '../../core/repair';
import { visibleStatus } from '../../core/status';
import { LS, TEXT, hintText } from '../../core/strings';
import type { Finding, LeafPath, NecStatus, OutputModel, PlaceRow, Proposal, ReceiverStatus } from '../../core/types';
import { AMOUNT_PATH, type DeskState } from './desk';

export const PATHS = Object.freeze({
  amount: AMOUNT_PATH,
  ccy: 'CdtTrfTxInf/IntrBkSttlmAmt/@Ccy',
  date: 'CdtTrfTxInf/IntrBkSttlmDt',
  beneficiary: 'CdtTrfTxInf/Cdtr/Nm',
  reference: 'CdtTrfTxInf/RmtInf/Ustrd',
  town: 'CdtTrfTxInf/Cdtr/PstlAdr/TwnNm',
  country: 'CdtTrfTxInf/Cdtr/PstlAdr/Ctry',
});

/** Plain names for the few paths the plain zone may mention (U23). */
export const PLAIN_LABELS: Readonly<Record<LeafPath, string>> = Object.freeze({
  [PATHS.amount]: 'Amount',
  [PATHS.town]: 'Town',
  [PATHS.country]: 'Country',
  [PATHS.date]: 'Value date',
  [PATHS.reference]: 'Reference',
  [PATHS.beneficiary]: 'Beneficiary',
});

/** The output the screen shows now: the session's current output once repaired, else the translation. */
export function currentModel(state: DeskState): OutputModel | null {
  return state.session?.current ?? state.result.translation?.model ?? null;
}

export function statuses(state: DeskState): { nec: NecStatus; receiver: ReceiverStatus } | null {
  return state.session ? visibleStatus(state.session) : null;
}

// ---------- payment card ----------

export interface CardView {
  amount: string;
  currency: string;
  beneficiary: string;
  valueDate: string;
  reference: string | null;
  reason: string | null;
  /** 0.25 once the simulated receiver passes the shown output (U33), else 1. */
  stampOpacity: number;
  returned: boolean;
}

export function cardView(state: DeskState): CardView | null {
  const m = currentModel(state);
  if (!m) return null;
  const r = state.result.receiver;
  const s = statuses(state);
  const passed = s?.receiver.kind === 'RESULT' && s.receiver.result.outcome === 'ACCEPTED_BY_SIMULATED_CHECK';
  return {
    amount: m[PATHS.amount] ?? '',
    currency: m[PATHS.ccy] ?? '',
    beneficiary: m[PATHS.beneficiary] ?? '',
    valueDate: m[PATHS.date] ?? '',
    reference: m[PATHS.reference] ?? null,
    reason: r?.outcome === 'RETURNED' ? r.reasonText : null,
    stampOpacity: passed ? 0.25 : 1,
    returned: r?.outcome === 'RETURNED',
  };
}

// ---------- source slip ----------

export interface SlipLine {
  lineNo: number;
  text: string;
  highlighted: boolean;
}

/** The old message's beneficiary lines after the account line, with the town finding's line highlighted (U19). */
export function slipView(state: DeskState): SlipLine[] {
  const f59 = state.result.parsed.fields.find((f) => f.tag === ':59:');
  if (!f59) return [];
  const lines = f59.lines[0]?.text.startsWith('/') ? f59.lines.slice(1) : f59.lines;
  const town = townFinding(state);
  const hl = town?.kind === 'IN_MESSAGE_NOT_IN_OWN_FIELD' ? town.sourceLineNumber : null;
  return lines.map((l) => ({ lineNo: l.lineNo, text: l.text, highlighted: l.lineNo === hl }));
}

export function townFinding(state: DeskState): Finding | undefined {
  return state.result.findings.find((f) => f.item === 'town');
}

export function countryFinding(state: DeskState): Finding | undefined {
  return state.result.findings.find((f) => f.item === 'country');
}

// ---------- address boxes ----------

export interface BoxView {
  label: 'Town' | 'Country';
  value: string | null;
  setByPerson: boolean;
  leftUnresolved: boolean;
  findingText: string[];
  hint: string | null;
}

export function boxesView(state: DeskState): [BoxView, BoxView] | null {
  const m = currentModel(state);
  if (!m) return null;
  const prov = state.repaired?.translation.provenance ?? state.result.translation?.provenance ?? [];
  const setBy = (p: LeafPath) => prov.some((r) => r.path === p && r.class === 'set-by-person');
  const tf = townFinding(state);
  const cf = countryFinding(state);
  return [
    {
      label: 'Town',
      value: m[PATHS.town] ?? null,
      setByPerson: setBy(PATHS.town),
      leftUnresolved: state.stage === 'repaired' && m[PATHS.town] === undefined,
      findingText: tf ? [...tf.text] : [],
      hint: null,
    },
    {
      label: 'Country',
      value: m[PATHS.country] ?? null,
      setByPerson: setBy(PATHS.country),
      leftUnresolved: false,
      findingText: cf ? [...cf.text] : [],
      hint: cf?.hint ?? null,
    },
  ];
}

// ---------- repair panel ----------

export interface CountryOption {
  code: string;
  name: string;
}

export interface RepairView {
  mode: 'town-and-country' | 'country-only';
  countries: CountryOption[];
  hint: string | null;
  candidates: PlaceRow[];
  /** Plain message when the chosen country has no town that matches the message text. */
  noCandidateText: string | null;
  proposal: Proposal;
  confirmLabel: string;
  canConfirm: boolean;
  noTownLines: string[];
}

function countryName(code: string): string {
  try {
    return new Intl.DisplayNames(['en'], { type: 'region' }).of(code) ?? code;
  } catch {
    return code;
  }
}

export function repairView(state: DeskState): RepairView | null {
  const t = state.result.translation;
  if (!t) return null;
  const tf = townFinding(state);
  const mode = tf?.kind === 'IN_MESSAGE_NOT_IN_OWN_FIELD' ? 'town-and-country' : 'country-only';
  const codes = [...new Set(PLACES.map((r) => r.country))];
  const countries = codes.map((code) => ({ code, name: countryName(code) })).sort((a, b) => a.name.localeCompare(b.name));
  const country = state.choice.country;
  const candidates = mode === 'town-and-country' && country ? placeCandidates(PLACES, country, tf?.candidateText ?? null) : [];
  const proposal = proposeRepair(t, state.result.findings, state.choice, PLACES);
  return {
    mode,
    countries,
    hint: countryFinding(state)?.hint ?? null,
    candidates,
    noCandidateText: mode === 'town-and-country' && country && candidates.length === 0 ? TEXT.noTownCandidate : null,
    proposal,
    confirmLabel: proposal.ok ? proposal.label : 'Confirm',
    canConfirm: proposal.ok,
    noTownLines: mode === 'country-only' ? [...LS.neverSuppliedTown] : [],
  };
}

// ---------- check panel ----------

export type TickKind = 'unchanged' | 'byYou' | 'offending';

export interface CheckView {
  notChecked: boolean;
  pass: boolean;
  failed: boolean;
  compared: number;
  changed: number;
  unchanged: number;
  /** One per compared path, in the core's sorted path order. */
  ticks: { path: LeafPath; kind: TickKind }[];
  countsLine: string;
  failRow: { label: string; text: string; path: LeafPath } | null;
  receiverLine: string;
  receiverKind: 'pass' | 'returned' | 'skipped' | 'notChecked';
  nextAction: string | null;
  byYou: number;
  edited: boolean;
}

export function checkView(state: DeskState): CheckView | null {
  const s = state.session;
  const rec = state.repaired?.record;
  if (!s || !rec) return null;
  const v = visibleStatus(s);
  const byYouPaths = new Set(Object.keys(rec.values));
  const byYou = byYouPaths.size;
  const edited = state.repaired !== null && contentHash(s.current) !== contentHash(state.repaired.translation.model);

  if (v.nec.kind === 'NOT_CHECKED') {
    return {
      notChecked: true, pass: false, failed: false, compared: 0, changed: 0, unchanged: 0, ticks: [],
      countsLine: TEXT.notChecked, failRow: null, receiverLine: TEXT.notChecked, receiverKind: 'notChecked',
      nextAction: null, byYou, edited,
    };
  }
  const nec = v.nec;
  const changedSet = new Set(nec.changedPaths);
  // Paths in the core's order (sorted union); the count must equal the core's `compared`.
  const all = [...new Set([...Object.keys(s.base), ...Object.keys(s.current)])].sort();
  const ticks = all.map((path) => ({
    path,
    kind: (!changedSet.has(path) ? 'unchanged' : byYouPaths.has(path) ? 'byYou' : 'offending') as TickKind,
  }));
  if (ticks.length !== nec.compared) throw new Error('ui: tick count differs from the core count');

  const pass = nec.kind === 'PASS';
  const others = nec.changed - byYou;
  const countsLine = pass
    ? nec.changed === 1
      ? `${nec.unchanged} unchanged. 1 changed, by you.`
      : `${nec.unchanged} unchanged. ${nec.changed} changed, both by you.`
    : `${nec.unchanged} unchanged. ${nec.changed} changed: ${byYou} by you, ${others} not on the repair list.`;

  let failRow: CheckView['failRow'] = null;
  if (!pass && nec.firstOffending) {
    const fo = nec.firstOffending;
    const label = PLAIN_LABELS[fo.path] ?? 'A value outside the repair';
    const ccy = fo.path === PATHS.amount ? `${s.current[PATHS.ccy] ?? ''} ` : '';
    const show = (x: string | null) => (x === null ? '(absent)' : `${ccy}${x}`);
    failRow = { label, path: fo.path, text: `FAILED. ${label}: ${show(fo.before)} to ${show(fo.after)}, not on the repair list` };
  }

  let receiverLine: string = TEXT.notChecked;
  let receiverKind: CheckView['receiverKind'] = 'notChecked';
  let nextAction: string | null = null;
  if (v.receiver.kind === 'SKIPPED') {
    receiverLine = v.receiver.text;
    receiverKind = 'skipped';
  } else if (v.receiver.kind === 'RESULT') {
    if (v.receiver.result.outcome === 'ACCEPTED_BY_SIMULATED_CHECK') {
      receiverLine = `Passes this simulated check. ${LS.nothingIsSent}`;
      receiverKind = 'pass';
    } else {
      const after = afterRepairStatus(s.current, v.receiver.result);
      receiverLine = after.remainingFailedPaths.includes(PATHS.town)
        ? 'Still returned: the town is missing.'
        : `${LS.simulatedInstructionReturned}.`;
      receiverKind = 'returned';
      nextAction = after.nextAction ? `Next: ${after.nextAction.charAt(0).toLowerCase()}${after.nextAction.slice(1)}.` : null;
    }
  }
  return {
    notChecked: false, pass, failed: !pass, compared: nec.compared, changed: nec.changed, unchanged: nec.unchanged,
    ticks, countsLine, failRow, receiverLine, receiverKind, nextAction, byYou, edited,
  };
}

/** The core's hint text for a two-letter account prefix (kept here so components need no core import). */
export { hintText };
