// Task 1.3: every core module exports its named functions (design.md module table).
import { describe, expect, it } from 'vitest';
import * as address from '../src/core/address';
import * as allowlist from '../src/core/allowlist';
import * as countries from '../src/core/countries';
import * as findings from '../src/core/findings';
import * as hash from '../src/core/hash';
import * as map from '../src/core/map';
import * as money from '../src/core/money';
import * as outcome from '../src/core/outcome';
import * as parse from '../src/core/parse';
import * as pipeline from '../src/core/pipeline';
import * as places from '../src/core/places';
import * as preservation from '../src/core/preservation';
import * as receipt from '../src/core/receipt';
import * as receiver from '../src/core/receiver';
import * as repair from '../src/core/repair';
import * as rules from '../src/core/rules';
import * as status from '../src/core/status';
import * as strings from '../src/core/strings';
import * as xml from '../src/core/xml';

const table: [string, Record<string, unknown>, string[]][] = [
  ['parse', parse, ['parseMt103']],
  ['outcome', outcome, ['decideOutcome']],
  ['money', money, ['readAmount', 'readCcyAmount', 'readDate']],
  ['rules', rules, ['RULES']],
  ['countries', countries, ['isAlpha2']],
  ['address', address, ['readAddress', 'townCandidate', 'creditorLastAddressLine']],
  ['places', places, ['normalizeName', 'placeCandidates', 'PLACES']],
  ['receiver', receiver, ['RECEIVER_POLICY_V1', 'simulateReceiverCheck']],
  ['findings', findings, ['buildFindings']],
  ['allowlist', allowlist, ['REPAIR_ALLOWLIST']],
  ['preservation', preservation, ['checkNothingElseChanged']],
  ['hash', hash, ['contentHash']],
  ['xml', xml, ['escapeXmlText', 'writeXml', 'SCHEMA_ORDER']],
  ['map', map, ['mapToModel']],
  ['repair', repair, ['proposeRepair', 'confirmRepair']],
  ['status', status, ['startSession', 'editValue', 'revert', 'runCheck', 'visibleStatus']],
  ['receipt', receipt, ['buildReceipt']],
  ['strings', strings, ['LS', 'TEXT', 'hintText', 'confirmBothLabel', 'confirmCountryOnlyLabel']],
  ['pipeline', pipeline, ['runCase']],
];

describe('core exports', () => {
  it.each(table)('every core module exports its named functions: %s', (_name, mod, names) => {
    for (const n of names) expect(mod[n], n).toBeDefined();
  });

  it('rule table has the eight named rules', () => {
    expect(Object.keys(rules.RULES).sort()).toEqual(
      [
        'account-iban-or-other',
        'bic12-to-bic11',
        'last-line-town-country',
        'msgid-from-20',
        'mt-decimal',
        'our-to-debt',
        'sha-to-shar',
        'yymmdd-century',
      ].sort(),
    );
  });
});
