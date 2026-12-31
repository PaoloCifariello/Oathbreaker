import fs from 'node:fs';
import path from 'node:path';

type FileCategory = 'declarative_data' | 'logic_ui';

interface Budget {
  warn: number;
  fail: number;
  label: string;
}

interface BaselineEntry {
  maxLines: number;
  plannedSeam: string;
}

interface BaselineFile {
  description?: string;
  files: Record<string, BaselineEntry>;
}

interface LongFunctionWarning {
  file: string;
  name: string;
  startLine: number;
  length: number;
}

const BUDGETS: Record<FileCategory, Budget> = {
  logic_ui: { warn: 400, fail: 600, label: 'logic/UI' },
  declarative_data: { warn: 700, fail: 1000, label: 'declarative data' },
};

const LONG_FUNCTION_WARN_LINES = 120;
const RATCHET_REMINDER_DELTA = 30;
const SCAN_ROOTS = ['src', 'scripts'];

const rootDir = process.cwd();
const baselinePath = path.join(rootDir, 'scripts', 'codeHealthBaseline.json');

function toPosix(relPath: string): string {
  return relPath.split(path.sep).join('/');
}

function collectTsFiles(dir: string, out: string[] = []): string[] {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith('.') || entry.name === 'node_modules' || entry.name === 'dist') {
      continue;
    }
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      collectTsFiles(full, out);
    } else if (entry.isFile() && (entry.name.endsWith('.ts') || entry.name.endsWith('.tsx'))) {
      out.push(full);
    }
  }
  return out;
}

function classifyFile(relPosix: string): FileCategory {
  if (relPosix.startsWith('src/i18n/locales/')) {
    return 'declarative_data';
  }
  if (relPosix.startsWith('src/data/')) {
    const base = path.posix.basename(relPosix);
    const isDataPath =
      relPosix.includes('/maps/') ||
      relPosix.includes('/dialogues/') ||
      /^(locales|maps|items|dialogueRules|palettes|npcs|enemies|quests|ancestries|coreAssets|track).*\.ts$/.test(
        base,
      );
    if (isDataPath) {
      return 'declarative_data';
    }
  }
  return 'logic_ui';
}

function countLines(content: string): number {
  if (content.length === 0) return 0;
  return content.replace(/\r\n/g, '\n').replace(/\n$/, '').split('\n').length;
}

/**
 * Strips comments and string/template contents while preserving line count,
 * so brace-depth scanning for long functions is resilient without heavy AST deps.
 */
function stripCommentsAndStrings(src: string): string {
  let out = '';
  let i = 0;
  const n = src.length;
  let state: 'code' | 'line_comment' | 'block_comment' | 'single' | 'double' | 'template' = 'code';

  while (i < n) {
    const ch = src[i]!;
    const next = src[i + 1] ?? '';

    if (state === 'code') {
      if (ch === '/' && next === '/') {
        state = 'line_comment';
        out += '  ';
        i += 2;
        continue;
      }
      if (ch === '/' && next === '*') {
        state = 'block_comment';
        out += '  ';
        i += 2;
        continue;
      }
      if (ch === '\'') {
        state = 'single';
        out += ' ';
        i++;
        continue;
      }
      if (ch === '"') {
        state = 'double';
        out += ' ';
        i++;
        continue;
      }
      if (ch === '`') {
        state = 'template';
        out += ' ';
        i++;
        continue;
      }
      out += ch;
      i++;
      continue;
    }

    if (state === 'line_comment') {
      if (ch === '\n') {
        state = 'code';
        out += '\n';
      } else {
        out += ' ';
      }
      i++;
      continue;
    }

    if (state === 'block_comment') {
      if (ch === '*' && next === '/') {
        state = 'code';
        out += '  ';
        i += 2;
        continue;
      }
      out += ch === '\n' ? '\n' : ' ';
      i++;
      continue;
    }

    // String or template literal
    if (ch === '\\') {
      out += next === '\n' ? ' \n' : '  ';
      i += 2;
      continue;
    }
    const closing = state === 'single' ? '\'' : state === 'double' ? '"' : '`';
    if (ch === closing) {
      state = 'code';
      out += ' ';
      i++;
      continue;
    }
    out += ch === '\n' ? '\n' : ' ';
    i++;
  }
  return out;
}

const IGNORED_METHOD_NAMES = new Set([
  'if',
  'for',
  'while',
  'switch',
  'catch',
  'else',
  'try',
  'do',
  'return',
  'new',
  'typeof',
  'throw',
]);

function detectFunctionHeader(line: string, depth: number, inClass: boolean): string | null {
  const trimmed = line.trim();
  if (!trimmed) return null;

  // Top-level or nested `function foo(`
  const fnDecl = trimmed.match(/^(?:export\s+)?(?:default\s+)?(?:async\s+)?function\s+([A-Za-z_$][\w$]*)\s*(?:<[^>]*>)?\s*\(/);
  if (fnDecl) return fnDecl[1]!;

  // Top-level arrow function: `export const foo = (...) => {`
  if (depth === 0) {
    const arrowDecl = trimmed.match(/^(?:export\s+)?const\s+([A-Za-z_$][\w$]*)\s*(?::[^=]+)?=\s*(?:async\s+)?(?:\([^)]*\)|[A-Za-z_$][\w$]*)\s*(?::[^=]+)?=>\s*\{/);
    if (arrowDecl) return arrowDecl[1]!;
  }

  // Class method at depth 1 inside a class body
  if (inClass && depth === 1) {
    const methodMatch = trimmed.match(
      /^(?:(?:public|private|protected|static|readonly|override|async|get|set)\s+)*([A-Za-z_$][\w$]*)\s*(?:<[^>]*>)?\s*\(/,
    );
    if (methodMatch && !IGNORED_METHOD_NAMES.has(methodMatch[1]!)) {
      return methodMatch[1]!;
    }
  }

  return null;
}

function findLongFunctions(relPosix: string, rawContent: string): LongFunctionWarning[] {
  const clean = stripCommentsAndStrings(rawContent.replace(/\r\n/g, '\n'));
  const lines = clean.split('\n');
  const warnings: LongFunctionWarning[] = [];

  let depth = 0;
  let classDepth: number | null = null;
  let pendingFn: { name: string; startLine: number; baseDepth: number } | null = null;
  let activeFn: { name: string; startLine: number; bodyDepth: number } | null = null;

  for (let idx = 0; idx < lines.length; idx++) {
    const line = lines[idx]!;
    const lineNum = idx + 1;
    const trimmed = line.trim();

    if (classDepth === null && /^(?:export\s+)?(?:abstract\s+)?class\s+[A-Za-z_$][\w$]*/.test(trimmed)) {
      classDepth = depth;
    }

    if (!activeFn && !pendingFn) {
      const candidate = detectFunctionHeader(line, depth, classDepth !== null);
      if (candidate) {
        pendingFn = { name: candidate, startLine: lineNum, baseDepth: depth };
      }
    }

    for (let c = 0; c < line.length; c++) {
      const ch = line[c]!;
      if (ch === '{') {
        depth++;
        if (pendingFn && depth === pendingFn.baseDepth + 1) {
          activeFn = { name: pendingFn.name, startLine: pendingFn.startLine, bodyDepth: depth };
          pendingFn = null;
        }
      } else if (ch === '}') {
        if (activeFn && depth === activeFn.bodyDepth) {
          const span = lineNum - activeFn.startLine + 1;
          if (span > LONG_FUNCTION_WARN_LINES) {
            warnings.push({
              file: relPosix,
              name: activeFn.name,
              startLine: activeFn.startLine,
              length: span,
            });
          }
          activeFn = null;
        }
        depth = Math.max(0, depth - 1);
        if (classDepth !== null && depth <= classDepth) {
          classDepth = null;
        }
      } else if (ch === ';' && pendingFn && depth === pendingFn.baseDepth) {
        // Signature-only line (interface/overload/call without body)
        pendingFn = null;
      }
    }

    // Drop pending header if it didn't open a block within 12 lines (multi-line params max)
    if (pendingFn && lineNum - pendingFn.startLine > 12) {
      pendingFn = null;
    }
  }

  return warnings;
}

function loadBaseline(): BaselineFile {
  if (!fs.existsSync(baselinePath)) {
    return { files: {} };
  }
  return JSON.parse(fs.readFileSync(baselinePath, 'utf8')) as BaselineFile;
}

function main(): void {
  const baseline = loadBaseline();
  const absFiles = SCAN_ROOTS.flatMap((dir) => collectTsFiles(path.join(rootDir, dir))).sort();

  const errors: string[] = [];
  const sizeWarnings: string[] = [];
  const ratchetReminders: string[] = [];
  const longFnWarnings: LongFunctionWarning[] = [];
  const seenFiles = new Set<string>();

  for (const absPath of absFiles) {
    const relPosix = toPosix(path.relative(rootDir, absPath));
    seenFiles.add(relPosix);

    const content = fs.readFileSync(absPath, 'utf8');
    const lines = countLines(content);
    const category = classifyFile(relPosix);
    const budget = BUDGETS[category];
    const baseEntry = baseline.files[relPosix];

    if (baseEntry) {
      if (lines > baseEntry.maxLines) {
        errors.push(
          `[BASELINE_EXCEEDED] ${relPosix}: ${lines} lines > baseline maxLines ${baseEntry.maxLines} (+${lines - baseEntry.maxLines}). Extract a focused module instead of growing this monolith (seam: ${baseEntry.plannedSeam})`,
        );
      } else if (lines <= budget.fail) {
        ratchetReminders.push(
          `[RATCHET_CLEAR] ${relPosix} is now ${lines} lines (<= ${budget.fail}). Remove it from scripts/codeHealthBaseline.json!`,
        );
      } else if (baseEntry.maxLines - lines >= RATCHET_REMINDER_DELTA) {
        ratchetReminders.push(
          `[RATCHET_LOWER] ${relPosix} shrank to ${lines} lines (baseline ${baseEntry.maxLines}, -${baseEntry.maxLines - lines}). Lower maxLines in scripts/codeHealthBaseline.json in this commit!`,
        );
      }
    } else if (lines > budget.fail) {
      errors.push(
        `[OVER_BUDGET] ${relPosix}: ${lines} lines > ${budget.fail} (${budget.label}). Split into cohesive 150-400 line modules.`,
      );
    } else if (lines >= budget.warn) {
      sizeWarnings.push(
        `[NEAR_BUDGET] ${relPosix}: ${lines} lines (warn >= ${budget.warn}, fail > ${budget.fail}, ${budget.label})`,
      );
    }

    if (category === 'logic_ui') {
      longFnWarnings.push(...findLongFunctions(relPosix, content));
    }
  }

  for (const baseFile of Object.keys(baseline.files)) {
    if (!seenFiles.has(baseFile)) {
      ratchetReminders.push(
        `[RATCHET_STALE] ${baseFile} no longer exists. Remove it from scripts/codeHealthBaseline.json.`,
      );
    }
  }

  longFnWarnings.sort((a, b) => b.length - a.length || a.file.localeCompare(b.file));

  console.log('============================================================');
  console.log('Oath & Vault — Code Health & Ratchet Check');
  console.log('============================================================');
  console.log(`Files scanned:     ${absFiles.length}`);
  console.log(`Baseline ratchet:  ${Object.keys(baseline.files).length} legacy monoliths frozen`);
  console.log(`Size warnings:     ${sizeWarnings.length}`);
  console.log(`Long fn warnings:  ${longFnWarnings.length} (> ${LONG_FUNCTION_WARN_LINES} lines, non-blocking)`);
  console.log(`Ratchet reminders: ${ratchetReminders.length}`);
  console.log(`Errors:            ${errors.length}`);

  if (sizeWarnings.length > 0) {
    console.log('\nFile Size Warnings (non-blocking):');
    for (const w of sizeWarnings) console.log(`  - ${w}`);
  }

  if (longFnWarnings.length > 0) {
    console.log(`\nLong Function Warnings (> ${LONG_FUNCTION_WARN_LINES} lines, non-blocking):`);
    for (const fn of longFnWarnings) {
      console.log(`  - ${fn.file}:${fn.startLine} ${fn.name}() (${fn.length} lines)`);
    }
  }

  if (ratchetReminders.length > 0) {
    console.log('\nRatchet Reminders:');
    for (const r of ratchetReminders) console.log(`  - ${r}`);
  }

  if (errors.length > 0) {
    console.error('\nCode Health Failures:');
    for (const e of errors) console.error(`  ✗ ${e}`);
    process.exit(1);
  }

  console.log('\n✓ Code health ratchet passed with 0 errors.');
}

main();
