// Task 2h. Repair: propose (validate, change nothing) and confirm (write allowlisted paths only).
import { REPAIR_ALLOWLIST } from './allowlist';
import { isAlpha2 } from './countries';
import { placeCandidates } from './places';
import { TEXT, confirmBothLabel, confirmCountryOnlyLabel } from './strings';
import type {
  ConfirmationRecord,
  Finding,
  Instant,
  LeafPath,
  PlaceRow,
  Proposal,
  OutputModel,
  Provenance,
  ReceiverResult,
  RepairChoice,
  Translation,
} from './types';

const TWN: LeafPath = 'CdtTrfTxInf/Cdtr/PstlAdr/TwnNm';
const CTRY: LeafPath = 'CdtTrfTxInf/Cdtr/PstlAdr/Ctry';

/** Validates a choice against the findings and the place list. Never changes the translation. */
export function proposeRepair(
  translation: Translation,
  findings: readonly Finding[],
  choice: RepairChoice,
  places: readonly PlaceRow[],
): Proposal {
  void translation;
  const country = choice.country;
  if (country === null || country === '') return { ok: false, message: TEXT.chooseCountryFirst };
  if (!isAlpha2(country)) return { ok: false, message: TEXT.countryNotValid };

  const town = findings.find((f) => f.item === 'town');
  const candidates = town ? placeCandidates(places, country, town.candidateText) : [];

  if (choice.placeEntryId !== null) {
    const row = candidates.find((r) => r.id === choice.placeEntryId);
    if (!row) return { ok: false, message: TEXT.townNotInList };
    return {
      ok: true,
      kind: 'town-and-country',
      label: confirmBothLabel(row.name, country),
      choice,
      values: Object.freeze({ [TWN]: row.name, [CTRY]: country }),
    };
  }

  // No town chosen. Allowed only when there is nothing to choose:
  // the town finding is NEVER_SUPPLIED, or no list row matches for this country.
  if (town && town.kind === 'IN_MESSAGE_NOT_IN_OWN_FIELD' && candidates.length > 0) {
    return { ok: false, message: 'Choose the town from the list, or choose another country.' };
  }
  return {
    ok: true,
    kind: 'country-only',
    label: confirmCountryOnlyLabel(country),
    choice,
    values: Object.freeze({ [CTRY]: country }),
  };
}

/** Applies a valid proposal. Only allowlisted paths change; each written value is set-by-person. */
export function confirmRepair(
  translation: Translation,
  proposal: Proposal,
  places: readonly PlaceRow[],
  instant: Instant,
): { translation: Translation; record: ConfirmationRecord } {
  if (!proposal.ok) throw new Error('repair: cannot confirm a refused proposal');
  const paths = Object.keys(proposal.values);
  for (const p of paths) {
    if (!REPAIR_ALLOWLIST.includes(p)) throw new Error(`repair: path not on the allowlist: ${p}`);
  }
  const placeEntryId = proposal.kind === 'town-and-country' ? proposal.choice.placeEntryId : null;
  if (placeEntryId !== null && !places.some((r) => r.id === placeEntryId)) {
    throw new Error(`repair: unknown place entry ${placeEntryId}`);
  }

  // Defence in depth (R13, R34): a proposal built by hand must still carry a valid country and a listed town.
  const ctry = proposal.values[CTRY];
  const twn = proposal.values[TWN];
  if (ctry !== undefined && !isAlpha2(ctry)) throw new Error(`repair: not a valid country code: ${ctry}`);
  if (twn !== undefined) {
    const row = places.find((r) => r.id === placeEntryId);
    if (!row || row.name !== twn || row.country !== ctry) throw new Error('repair: the town is not the chosen place-list entry for that country');
  }
  const model = { ...translation.model, ...proposal.values };
  const written = new Set(paths);
  const provenance: Provenance[] = translation.provenance.filter((r) => !written.has(r.path));
  for (const p of paths) {
    const value = proposal.values[p] as string;
    const record: Provenance = { path: p, value, class: 'set-by-person', from: 'person' };
    if (p === TWN && placeEntryId !== null) record.placeEntryId = placeEntryId;
    provenance.push(record);
  }

  return {
    translation: { model: Object.freeze(model), provenance: Object.freeze(provenance) },
    record: Object.freeze({ values: proposal.values, placeEntryId, at: instant }),
  };
}

/** Status after a repair: is the town resolved, did the receiver still return it, what remains. */
export function afterRepairStatus(
  model: OutputModel,
  receiver: ReceiverResult,
): { townStatus: 'resolved' | 'left unresolved'; stillReturned: boolean; remainingFailedPaths: LeafPath[]; nextAction: string | null } {
  const townStatus = Object.hasOwn(model, TWN) ? 'resolved' : 'left unresolved';
  if (receiver.outcome === 'RETURNED') {
    return {
      townStatus,
      stillReturned: true,
      remainingFailedPaths: [...receiver.failedPaths],
      nextAction: receiver.failedPaths.includes(TWN) ? TEXT.askSenderForTown : null,
    };
  }
  return { townStatus, stillReturned: false, remainingFailedPaths: [], nextAction: null };
}