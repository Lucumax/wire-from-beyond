// HK1 fixture guard. Reads the hook JSON from stdin.
// Blocks write tools whose path-like tool_input values point under fixtures/ or expected/.
// Logs one line per event to docs/kiro-log.md: time, hook name, tool name,
// key names of tool_input, blocked|allowed. Never logs values or payload text.
import { appendFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve, relative, sep, isAbsolute } from 'node:path';
import { fileURLToPath } from 'node:url';

const HOOK_NAME = 'HK1';
// Kiro blocks a PreToolUse action on exit code 2 (exit 1 is a silent failure that does not block).
const BLOCK_EXIT_CODE = 2;
const MESSAGE = 'Fixtures and expected outputs are read-only. Fix the code or the requirement, not the data.';
const PROTECTED = ['fixtures', 'expected'];
const PATH_KEY = /path|file|target|dest|source|src|from|^to$|uri/i;

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
// HK1_LOG_FILE lets the self-test write to a temporary file instead of the real log.
const logFile = process.env.HK1_LOG_FILE ? resolve(process.env.HK1_LOG_FILE) : resolve(root, 'docs', 'kiro-log.md');

function readStdin() {
  return new Promise((done) => {
    let data = '';
    process.stdin.setEncoding('utf8');
    process.stdin.on('data', (c) => (data += c));
    process.stdin.on('end', () => done(data));
    process.stdin.on('error', () => done(data));
  });
}

function pathValues(input) {
  const out = [];
  const walk = (value, keyIsPath) => {
    if (typeof value === 'string') {
      if (keyIsPath) out.push(value);
    } else if (Array.isArray(value)) {
      for (const v of value) walk(v, keyIsPath);
    } else if (value && typeof value === 'object') {
      for (const [k, v] of Object.entries(value)) walk(v, PATH_KEY.test(k));
    }
  };
  walk(input, false);
  return out;
}

function isProtected(p) {
  const clean = p.replace(/^file:\/\/\/?/i, '');
  const abs = isAbsolute(clean) ? resolve(clean) : resolve(root, clean);
  const rel = relative(root, abs);
  if (rel.startsWith('..') || isAbsolute(rel)) return false;
  const first = rel.split(sep)[0].toLowerCase();
  return PROTECTED.includes(first);
}

function safe(text) {
  return String(text ?? 'unknown').replace(/[^A-Za-z0-9_.:-]/g, '_').slice(0, 60);
}

const raw = await readStdin();
let payload = {};
try {
  payload = JSON.parse(raw);
} catch {
  payload = {};
}
const input = payload.tool_input && typeof payload.tool_input === 'object' ? payload.tool_input : {};
const keys = Object.keys(input).map(safe);
const blocked = pathValues(input).some(isProtected);

try {
  mkdirSync(dirname(logFile), { recursive: true });
  const line = `${new Date().toISOString()} | ${HOOK_NAME} | ${safe(payload.tool_name)} | keys: ${keys.join(',') || '-'} | ${blocked ? 'blocked' : 'allowed'}\n`;
  appendFileSync(logFile, line);
} catch {
  // Logging must never change the decision.
}

if (blocked) {
  process.stderr.write(MESSAGE + '\n');
  process.exit(BLOCK_EXIT_CODE);
}
process.exit(0);
