import fs from 'node:fs';
import path from 'node:path';

type FileCategory = 'declarative_data' | 'logic_ui';

interface LongFunctionWarning {
  file: string;
  name: string;
  startLine: number;
  length: number;
}

const LARGE_FILE_ADVISORY_LINES = 900;
const LONG_FUNCTION_ADVISORY_LINES = 120;
const SCAN_ROOTS = ['src', 'scripts'];
const CORE_LAYER_PREFIXES = [
  'src/game/',
  'src/systems/',
  'src/ui/',
  'src/components/',
  'src/store/',
  'src/i18n/',
  'src/types/',
];

const rootDir = process.cwd();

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

function getPackIdFromPath(relPosix: string): string | null {
  const match = relPosix.match(/^src\/data\/packs\/([^/]+)\//);
  return match ? match[1]! : null;
}

function isCoreLayerFile(relPosix: string): boolean {
  return CORE_LAYER_PREFIXES.some((prefix) => relPosix.startsWith(prefix));
}

function stripCommentsPreserveStrings(src: string): string {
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
      if (ch === '\'') state = 'single';
      else if (ch === '"') state = 'double';
      else if (ch === '`') state = 'template';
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

    if (ch === '\\') {
      out += ch + next;
      i += 2;
      continue;
    }
    const closing = state === 'single' ? '\'' : state === 'double' ? '"' : '`';
    if (ch === closing) state = 'code';
    out += ch;
    i++;
  }
  return out;
}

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
      if (ch === '\'' || ch === '"' || ch === '`') {
        state = ch === '\'' ? 'single' : ch === '"' ? 'double' : 'template';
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

function extractImportSpecifiers(rawContent: string): string[] {
  const noComments = stripCommentsPreserveStrings(rawContent);
  const specifiers: string[] = [];
  const patterns = [
    /(?:^|[\n;])\s*(?:import|export)\s+(?:type\s+)?(?:[\s\S]*?\s+from\s+)?['"]([^'"]+)['"]/g,
    /\bimport\s*\(\s*['"]([^'"]+)['"]\s*\)/g,
  ];
  for (const re of patterns) {
    let m: RegExpExecArray | null;
    while ((m = re.exec(noComments)) !== null) {
      if (m[1]) specifiers.push(m[1]);
    }
  }
  return specifiers;
}

function resolveImportToRelPosix(
  fromRelPosix: string,
  specifier: string,
  knownFiles: ReadonlySet<string>,
): string | null {
  let candidateBase: string;
  if (specifier.startsWith('@/')) {
    candidateBase = `src/${specifier.slice(2)}`;
  } else if (specifier.startsWith('./') || specifier.startsWith('../')) {
    candidateBase = path.posix.normalize(path.posix.join(path.posix.dirname(fromRelPosix), specifier));
  } else {
    return null; // external package
  }

  const candidates = [
    candidateBase,
    `${candidateBase}.ts`,
    `${candidateBase}.tsx`,
    `${candidateBase}/index.ts`,
    `${candidateBase}/index.tsx`,
  ];
  for (const c of candidates) {
    if (knownFiles.has(c)) return c;
  }
  return candidateBase;
}

function findCyclesInSubset(
  graph: Map<string, string[]>,
  predicate: (file: string) => boolean,
): string[][] {
  const state = new Map<string, 'visiting' | 'done'>();
  const stack: string[] = [];
  const seenCycleKeys = new Set<string>();
  const cycles: string[][] = [];

  const dfs = (node: string) => {
    state.set(node, 'visiting');
    stack.push(node);

    for (const next of graph.get(node) ?? []) {
      if (!predicate(next)) continue;
      const nextState = state.get(next);
      if (nextState === 'visiting') {
        const idx = stack.indexOf(next);
        if (idx >= 0) {
          const cycle = [...stack.slice(idx), next];
          const canonical = [...cycle.slice(0, -1)].sort().join('|');
          if (!seenCycleKeys.has(canonical)) {
            seenCycleKeys.add(canonical);
            cycles.push(cycle);
          }
        }
      } else if (!nextState) {
        dfs(next);
      }
    }

    stack.pop();
    state.set(node, 'done');
  };

  for (const node of [...graph.keys()].sort()) {
    if (predicate(node) && !state.has(node)) {
      dfs(node);
    }
  }
  return cycles;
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

  const fnDecl = trimmed.match(
    /^(?:export\s+)?(?:default\s+)?(?:async\s+)?function\s+([A-Za-z_$][\w$]*)\s*(?:<[^>]*>)?\s*\(/,
  );
  if (fnDecl) return fnDecl[1]!;

  if (depth === 0) {
    const arrowDecl = trimmed.match(
      /^(?:export\s+)?const\s+([A-Za-z_$][\w$]*)\s*(?::[^=]+)?=\s*(?:async\s+)?(?:\([^)]*\)|[A-Za-z_$][\w$]*)\s*(?::[^=]+)?=>\s*\{/,
    );
    if (arrowDecl) return arrowDecl[1]!;
  }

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
          if (span > LONG_FUNCTION_ADVISORY_LINES) {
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
        pendingFn = null;
      }
    }

    if (pendingFn && lineNum - pendingFn.startLine > 12) {
      pendingFn = null;
    }
  }

  return warnings;
}

function main(): void {
  const absFiles = SCAN_ROOTS.flatMap((dir) => collectTsFiles(path.join(rootDir, dir))).sort();
  const relFiles = absFiles.map((abs) => toPosix(path.relative(rootDir, abs)));
  const knownFiles = new Set(relFiles);

  const boundaryErrors: string[] = [];
  const cycleErrors: string[] = [];
  const largeFileAdvisories: Array<{ file: string; lines: number }> = [];
  const longFnAdvisories: LongFunctionWarning[] = [];
  const importGraph = new Map<string, string[]>();

  for (let i = 0; i < absFiles.length; i++) {
    const absPath = absFiles[i]!;
    const relPosix = relFiles[i]!;
    const content = fs.readFileSync(absPath, 'utf8');
    const category = classifyFile(relPosix);

    // 1. Static import graph & pack boundary enforcement (hard failure)
    const specifiers = extractImportSpecifiers(content);
    const resolvedTargets: string[] = [];
    const sourcePack = getPackIdFromPath(relPosix);
    const sourceIsCore = isCoreLayerFile(relPosix);

    for (const spec of specifiers) {
      const target = resolveImportToRelPosix(relPosix, spec, knownFiles);
      if (!target) continue;
      resolvedTargets.push(target);

      const targetPack = getPackIdFromPath(target);
      if (!targetPack) continue;

      if (sourcePack && sourcePack !== targetPack) {
        boundaryErrors.push(
          `[PACK_BOUNDARY] ${relPosix} imports from sibling pack "${targetPack}" (${spec}). Cross-pack links must use central registries or declarative IDs.`,
        );
      } else if (sourceIsCore) {
        boundaryErrors.push(
          `[PACK_BOUNDARY] Core/UI module ${relPosix} directly imports pack "${targetPack}" (${spec}). Register packs only through src/data/registries.ts.`,
        );
      }
    }
    importGraph.set(relPosix, resolvedTargets);

    // 2. Non-blocking advisory size & long-function heads-up (logic/UI files only)
    if (category === 'logic_ui') {
      const lines = countLines(content);
      if (lines > LARGE_FILE_ADVISORY_LINES) {
        largeFileAdvisories.push({ file: relPosix, lines });
      }
      longFnAdvisories.push(...findLongFunctions(relPosix, content));
    }
  }

  // 3. Circular dependency check inside src/systems/ and src/store/
  const cycles = findCyclesInSubset(
    importGraph,
    (f) => f.startsWith('src/systems/') || f.startsWith('src/store/'),
  );
  for (const cycle of cycles) {
    cycleErrors.push(`[CIRCULAR_DEP] ${cycle.join(' -> ')}`);
  }

  largeFileAdvisories.sort((a, b) => b.lines - a.lines || a.file.localeCompare(b.file));
  longFnAdvisories.sort((a, b) => b.length - a.length || a.file.localeCompare(b.file));

  const totalErrors = boundaryErrors.length + cycleErrors.length;

  console.log('============================================================');
  console.log('Oath & Vault — Architectural & Code Health Check');
  console.log('============================================================');
  console.log(`Files scanned:         ${absFiles.length}`);
  console.log(`Pack boundary errors:  ${boundaryErrors.length} (blocking)`);
  console.log(`Circular dep errors:   ${cycleErrors.length} (blocking in src/systems/ & src/store/)`);
  console.log(`Large file advisories: ${largeFileAdvisories.length} (> ${LARGE_FILE_ADVISORY_LINES} lines, non-blocking)`);
  console.log(`Long fn advisories:    ${longFnAdvisories.length} (> ${LONG_FUNCTION_ADVISORY_LINES} lines, non-blocking)`);

  if (largeFileAdvisories.length > 0) {
    console.log(`\nLarge File Advisories (> ${LARGE_FILE_ADVISORY_LINES} lines, non-blocking — split only on distinct responsibilities):`);
    for (const item of largeFileAdvisories) {
      console.log(`  - ${item.file} (${item.lines} lines)`);
    }
  }

  if (longFnAdvisories.length > 0) {
    console.log(`\nLong Function Advisories (> ${LONG_FUNCTION_ADVISORY_LINES} lines, non-blocking):`);
    for (const fn of longFnAdvisories) {
      console.log(`  - ${fn.file}:${fn.startLine} ${fn.name}() (${fn.length} lines)`);
    }
  }

  if (totalErrors > 0) {
    console.error('\nArchitectural Health Failures:');
    for (const e of [...boundaryErrors, ...cycleErrors]) {
      console.error(`  ✗ ${e}`);
    }
    process.exit(1);
  }

  console.log('\n✓ Pack boundaries and core dependency graph passed with 0 errors.');
}

main();
