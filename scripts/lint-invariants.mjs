#!/usr/bin/env node
/**
 * OAKTREE CLUB — Structural Invariant Linter
 *
 * Enforces non-negotiable architectural and WeChat Mini Program invariants.
 * Fails fast with exact file:line diagnostics so recurring bugs can never slip in.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

const errors = [];
const warnings = [];
const passed = [];

function rel(filePath) {
  return path.relative(ROOT, filePath);
}

function addError(filePath, line, rule, message) {
  const loc = line ? `${rel(filePath)}:${line}` : rel(filePath);
  errors.push(`[FAIL] (${rule}) ${loc} — ${message}`);
}

function addWarn(filePath, line, rule, message) {
  const loc = line ? `${rel(filePath)}:${line}` : rel(filePath);
  warnings.push(`[WARN] (${rule}) ${loc} — ${message}`);
}

function addPass(rule, detail) {
  passed.push(`[PASS] (${rule}) ${detail}`);
}

function walkFiles(dir, extensions) {
  const results = [];
  if (!fs.existsSync(dir)) return results;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === 'node_modules' || entry.name === '.git') continue;
      results.push(...walkFiles(full, extensions));
    } else if (!extensions || extensions.some((ext) => entry.name.endsWith(ext))) {
      results.push(full);
    }
  }
  return results;
}

function lineNumberAt(content, index) {
  let line = 1;
  for (let i = 0; i < index; i++) {
    if (content.charCodeAt(i) === 10) line++;
  }
  return line;
}

/**
 * Strip JS/TS comments and string/template literals while preserving line breaks,
 * so JSX tags like `<svg` are detected accurately without false-positives on
 * `svgToDataUri(\`<svg ...>\`)`.
 */
function stripJsStringsAndComments(source) {
  let out = '';
  let i = 0;
  const n = source.length;
  while (i < n) {
    const ch = source[i];
    const next = source[i + 1];

    // Line comment
    if (ch === '/' && next === '/') {
      while (i < n && source[i] !== '\n') {
        out += ' ';
        i++;
      }
      continue;
    }

    // Block comment
    if (ch === '/' && next === '*') {
      out += '  ';
      i += 2;
      while (i < n && !(source[i] === '*' && source[i + 1] === '/')) {
        out += source[i] === '\n' ? '\n' : ' ';
        i++;
      }
      if (i < n) {
        out += '  ';
        i += 2;
      }
      continue;
    }

    // Single or double quoted string
    if (ch === "'" || ch === '"') {
      const quote = ch;
      out += ' ';
      i++;
      while (i < n && source[i] !== quote) {
        if (source[i] === '\\' && i + 1 < n) {
          out += source[i + 1] === '\n' ? '\n' : '  ';
          i += 2;
          continue;
        }
        out += source[i] === '\n' ? '\n' : ' ';
        i++;
      }
      if (i < n) {
        out += ' ';
        i++;
      }
      continue;
    }

    // Template literal (handles nested ${...} conservatively)
    if (ch === '`') {
      out += ' ';
      i++;
      while (i < n && source[i] !== '`') {
        if (source[i] === '\\' && i + 1 < n) {
          out += source[i + 1] === '\n' ? '\n' : '  ';
          i += 2;
          continue;
        }
        out += source[i] === '\n' ? '\n' : ' ';
        i++;
      }
      if (i < n) {
        out += ' ';
        i++;
      }
      continue;
    }

    out += ch;
    i++;
  }
  return out;
}

function stripCssComments(source) {
  return source.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '));
}

// ---------------------------------------------------------------------------
// 1. Zero inline JSX <svg> tags in frontend/src/ (and zero <svg> in dist/weapp WXML)
// ---------------------------------------------------------------------------
function checkNoInlineSvg() {
  const rule = 'no-inline-svg';
  const srcDir = path.join(ROOT, 'frontend', 'src');
  const files = walkFiles(srcDir, ['.tsx', '.jsx']);
  let violations = 0;

  for (const file of files) {
    const raw = fs.readFileSync(file, 'utf8');
    const stripped = stripJsStringsAndComments(raw);
    const re = /<svg\b/gi;
    let m;
    while ((m = re.exec(stripped)) !== null) {
      violations++;
      addError(
        file,
        lineNumberAt(raw, m.index),
        rule,
        'Inline JSX <svg> tag breaks WeChat Mini Program WXML; use <Image src={svgToDataUri(...)} /> instead.'
      );
    }
  }

  const distWeappDir = path.join(ROOT, 'frontend', 'dist', 'weapp');
  if (fs.existsSync(distWeappDir)) {
    for (const file of walkFiles(distWeappDir, ['.wxml'])) {
      const raw = fs.readFileSync(file, 'utf8');
      const re = /<svg\b/gi;
      let m;
      while ((m = re.exec(raw)) !== null) {
        violations++;
        addError(
          file,
          lineNumberAt(raw, m.index),
          rule,
          'Compiled WXML contains <svg> tag which WeChat Mini Program cannot render.'
        );
      }
    }
  }

  if (violations === 0) {
    addPass(rule, `Scanned ${files.length} JSX/TSX files (and compiled WXML if present): 0 inline <svg> tags.`);
  }
}

// ---------------------------------------------------------------------------
// 2. Zero bare child pseudo-class selectors (e.g. `> :last-child`) in CSS/WXSS
// ---------------------------------------------------------------------------
function checkNoBareChildPseudoSelectors() {
  const rule = 'no-bare-child-pseudo';
  const targets = [
    ...walkFiles(path.join(ROOT, 'frontend', 'src'), ['.css', '.wxss', '.scss', '.less']),
    ...walkFiles(path.join(ROOT, 'frontend', 'dist', 'weapp'), ['.wxss']),
  ];
  let violations = 0;

  // Matches `> :last-child`, `>:first-child`, `> :nth-child(...)`, etc.
  const re = />\s*:[a-zA-Z-]+/g;

  for (const file of targets) {
    const raw = fs.readFileSync(file, 'utf8');
    const stripped = stripCssComments(raw);
    let m;
    while ((m = re.exec(stripped)) !== null) {
      violations++;
      addError(
        file,
        lineNumberAt(raw, m.index),
        rule,
        `Bare child pseudo-class selector "${m[0].trim()}" is unsupported in WeChat WXSS; qualify with a class or tag.`
      );
    }
  }

  if (violations === 0) {
    addPass(rule, `Scanned ${targets.length} CSS/WXSS files: 0 bare child pseudo-class selectors.`);
  }
}

// ---------------------------------------------------------------------------
// 3. Zero comma-formatted share counts (`shares.toLocaleString`, `formatUintWithCommas(shares)`)
// ---------------------------------------------------------------------------
function checkNoCommaFormattedShares() {
  const rule = 'no-comma-formatted-shares';
  const feFiles = walkFiles(path.join(ROOT, 'frontend', 'src'), ['.ts', '.tsx', '.js', '.jsx']);
  const beFiles = walkFiles(path.join(ROOT, 'backend', 'internal'), ['.go']).filter(
    (f) => !f.endsWith('_test.go')
  );
  let violations = 0;

  const feRe = /\b(?:[a-zA-Z0-9_.]*shares)\s*\)?\s*\.toLocaleString\s*\(/gi;
  for (const file of feFiles) {
    const raw = fs.readFileSync(file, 'utf8');
    const stripped = stripJsStringsAndComments(raw);
    let m;
    while ((m = feRe.exec(stripped)) !== null) {
      violations++;
      addError(
        file,
        lineNumberAt(raw, m.index),
        rule,
        `Share counts must not be comma-formatted ("${m[0].trim()}"); display raw integer shares.`
      );
    }
  }

  const beRe = /\bformatUintWithCommas\s*\(\s*[a-zA-Z0-9_.]*shares\b/gi;
  for (const file of beFiles) {
    const raw = fs.readFileSync(file, 'utf8');
    let m;
    while ((m = beRe.exec(raw)) !== null) {
      violations++;
      addError(
        file,
        lineNumberAt(raw, m.index),
        rule,
        `Backend share counts must not use formatUintWithCommas ("${m[0].trim()}"); use %d.`
      );
    }
  }

  if (violations === 0) {
    addPass(rule, `Scanned ${feFiles.length} frontend + ${beFiles.length} backend files: 0 comma-formatted share counts.`);
  }
}

// ---------------------------------------------------------------------------
// 4. Catalog single-source consistency across types.go, dev_seed.sql,
//    PixelCowIcon.tsx, and formatOwnerOutputLine in calculator.ts
// ---------------------------------------------------------------------------
function checkCatalogConsistency() {
  const rule = 'catalog-single-source';
  const typesPath = path.join(ROOT, 'backend', 'internal', 'model', 'types.go');
  const seedPath = path.join(ROOT, 'backend', 'sql', 'seeds', 'dev_seed.sql');
  const iconPath = path.join(ROOT, 'frontend', 'src', 'components', 'PixelCowIcon.tsx');
  const calcPath = path.join(ROOT, 'frontend', 'src', 'domain', 'calculator.ts');

  const typesSrc = fs.readFileSync(typesPath, 'utf8');
  const seedSrc = fs.readFileSync(seedPath, 'utf8');
  const iconSrc = fs.readFileSync(iconPath, 'utf8');
  const calcSrc = fs.readFileSync(calcPath, 'utf8');

  // Extract company entries from DefaultCompanies() in types.go
  const defaultCompaniesStart = typesSrc.indexOf('func DefaultCompanies()');
  const defaultCompaniesEnd = typesSrc.indexOf('return list', defaultCompaniesStart);
  if (defaultCompaniesStart === -1 || defaultCompaniesEnd === -1) {
    addError(typesPath, 1, rule, 'Could not locate DefaultCompanies() in types.go.');
    return;
  }
  const companiesBlock = typesSrc.slice(defaultCompaniesStart, defaultCompaniesEnd);
  const companyRe = /ID:\s*"([a-z0-9_]+)"[\s\S]*?Sector:\s*consts\.([A-Za-z0-9_]+)/g;
  const companies = [];
  let m;
  while ((m = companyRe.exec(companiesBlock)) !== null) {
    companies.push({
      id: m[1],
      sector: m[2],
      line: lineNumberAt(typesSrc, defaultCompaniesStart + m.index),
    });
  }

  if (companies.length !== 21) {
    addError(
      typesPath,
      lineNumberAt(typesSrc, defaultCompaniesStart),
      rule,
      `Expected 21 companies in DefaultCompanies(), found ${companies.length}.`
    );
  }

  let violations = 0;

  // 4a. Check backend/sql/seeds/dev_seed.sql
  const seedInsertStart = seedSrc.indexOf('INSERT INTO companies');
  const seedInsertEnd = seedSrc.indexOf('ON DUPLICATE KEY UPDATE', seedInsertStart);
  const seedBlock =
    seedInsertStart !== -1 && seedInsertEnd !== -1
      ? seedSrc.slice(seedInsertStart, seedInsertEnd)
      : seedSrc;
  const seedIdSet = new Set();
  const seedRowRe = /^\s*\('([a-z0-9_]+)'\s*,/gm;
  while ((m = seedRowRe.exec(seedBlock)) !== null) {
    seedIdSet.add(m[1]);
  }
  const typesIdSet = new Set(companies.map((c) => c.id));

  for (const c of companies) {
    if (!seedIdSet.has(c.id)) {
      violations++;
      addError(
        seedPath,
        lineNumberAt(seedSrc, Math.max(0, seedInsertStart)),
        rule,
        `Company "${c.id}" (defined at types.go:${c.line}) is missing from dev_seed.sql.`
      );
    }
  }
  for (const seedId of seedIdSet) {
    if (!typesIdSet.has(seedId)) {
      violations++;
      addError(
        seedPath,
        lineNumberAt(seedSrc, seedSrc.indexOf(`'${seedId}'`)),
        rule,
        `Company "${seedId}" exists in dev_seed.sql but not in types.go DefaultCompanies().`
      );
    }
  }

  // 4b. Check dedicated icon case in PixelCowIcon.tsx
  const iconFnStart = iconSrc.indexOf('function getCompanyWoodcutBody');
  const iconFnEnd = iconSrc.indexOf('function getSectorWoodcutBody', iconFnStart);
  const iconBlock =
    iconFnStart !== -1 && iconFnEnd !== -1 ? iconSrc.slice(iconFnStart, iconFnEnd) : iconSrc;
  const iconCases = new Set();
  const caseRe = /case\s+['"]([a-z0-9_]+)['"]\s*:/g;
  while ((m = caseRe.exec(iconBlock)) !== null) {
    iconCases.add(m[1]);
  }

  for (const c of companies) {
    if (!iconCases.has(c.id)) {
      violations++;
      addError(
        iconPath,
        lineNumberAt(iconSrc, Math.max(0, iconFnStart)),
        rule,
        `Company "${c.id}" is missing a dedicated woodcut icon case in PixelCowIcon.tsx.`
      );
    }
  }

  // 4c. Check formatOwnerOutputLine in calculator.ts
  const ownerFnStart = calcSrc.indexOf('export function formatOwnerOutputLine');
  if (ownerFnStart === -1) {
    violations++;
    addError(calcPath, 1, rule, 'Could not locate formatOwnerOutputLine in calculator.ts.');
  } else {
    const ownerBlock = calcSrc.slice(ownerFnStart);
    const hasBankBranch = /if\s*\(\s*c\.physical\.type\s*===\s*['"]bank['"]\s*\)/.test(ownerBlock);
    const explicitOwnerIds = new Set();
    const ownerCaseRe = /case\s+['"]([a-z0-9_]+)['"]\s*:|c\.id\s*===\s*['"]([a-z0-9_]+)['"]/g;
    while ((m = ownerCaseRe.exec(ownerBlock)) !== null) {
      explicitOwnerIds.add(m[1] || m[2]);
    }

    for (const c of companies) {
      const coveredByBankBranch = c.sector === 'SectorFinance' && hasBankBranch;
      if (!explicitOwnerIds.has(c.id) && !coveredByBankBranch) {
        violations++;
        addError(
          calcPath,
          lineNumberAt(calcSrc, ownerFnStart),
          rule,
          `Company "${c.id}" is missing an owner output case in formatOwnerOutputLine.`
        );
      }
    }
  }

  if (violations === 0) {
    addPass(
      rule,
      `All ${companies.length} companies synced across types.go, dev_seed.sql, PixelCowIcon.tsx, and formatOwnerOutputLine.`
    );
  }
}

// ---------------------------------------------------------------------------
// 5. dist/weapp bundle size budget check (< 1024 KB if dist/weapp exists)
// ---------------------------------------------------------------------------
function checkWeappBundleBudget() {
  const rule = 'weapp-bundle-budget';
  const distDir = path.join(ROOT, 'frontend', 'dist', 'weapp');
  const budgetBytes = 1024 * 1024; // 1024 KB

  if (!fs.existsSync(distDir)) {
    addPass(rule, 'frontend/dist/weapp does not exist yet (skipped).');
    return;
  }

  const files = walkFiles(distDir);
  let totalBytes = 0;
  for (const f of files) {
    totalBytes += fs.statSync(f).size;
  }
  const totalKB = (totalBytes / 1024).toFixed(1);

  if (totalBytes >= budgetBytes) {
    addError(
      distDir,
      0,
      rule,
      `WeChat Mini Program bundle size ${totalKB} KB exceeds 1024 KB budget.`
    );
  } else {
    addPass(rule, `dist/weapp total size = ${totalKB} KB / 1024.0 KB (${files.length} files).`);
  }
}

// ---------------------------------------------------------------------------
// 6. frontend/project.config.json AppID hygiene check
// ---------------------------------------------------------------------------
function checkProjectConfigAppId() {
  const rule = 'project-config-appid';
  const cfgPath = path.join(ROOT, 'frontend', 'project.config.json');
  if (!fs.existsSync(cfgPath)) {
    addError(cfgPath, 0, rule, 'frontend/project.config.json is missing.');
    return;
  }

  const raw = fs.readFileSync(cfgPath, 'utf8');
  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch (err) {
    addError(cfgPath, 1, rule, `Invalid JSON: ${err.message}`);
    return;
  }

  const appid = String(parsed.appid || '').trim();
  const appidLine = Math.max(1, lineNumberAt(raw, Math.max(0, raw.indexOf('"appid"'))));

  if (!appid) {
    addError(cfgPath, appidLine, rule, 'appid is empty in project.config.json.');
    return;
  }

  if (appid !== 'touristappid') {
    addWarn(
      cfgPath,
      appidLine,
      rule,
      `Non-default appid "${appid}" detected in frontend/project.config.json; keep "touristappid" in git and put personal AppID in project.private.config.json.`
    );
  } else {
    addPass(rule, 'frontend/project.config.json uses safe default appid ("touristappid").');
  }
}

// ---------------------------------------------------------------------------
// 7. Bottom fixed dock & drawer styles must account for env(safe-area-inset-bottom)
// ---------------------------------------------------------------------------
function checkWeappSafeAreaBottom() {
  const rule = 'weapp-safe-area-bottom';
  const stylesDir = path.join(ROOT, 'frontend', 'src', 'styles');
  const cssFiles = walkFiles(stylesDir, ['.css']);
  if (cssFiles.length === 0) {
    addError(stylesDir, 0, rule, 'No CSS files found under frontend/src/styles/.');
    return;
  }

  let violations = 0;
  let checkedBlocks = 0;
  // Selectors representing bottom-anchored dock/tabbar or bottom drawer scroll containers
  const targetSelectorRe = /\.(?:bottom-dock|tabbar|sheet-content|sheet-panel)\b/;
  const ruleBlockRe = /([^{}@]+)\{([^{}]+)\}/g;

  for (const file of cssFiles) {
    const raw = fs.readFileSync(file, 'utf8');
    const stripped = stripCssComments(raw);
    let fileHasSafeArea = stripped.includes('env(safe-area-inset-bottom)');

    let m;
    while ((m = ruleBlockRe.exec(stripped)) !== null) {
      const selector = m[1].trim();
      const body = m[2];
      // Only check primary definitions (skip pseudo-elements like ::-webkit-scrollbar or nested descendants)
      if (!targetSelectorRe.test(selector) || selector.includes('::') || selector.includes(' ')) {
        continue;
      }
      // Require safe-area-inset-bottom on bottom-anchored dock/tabbar or scrollable sheet content
      const isBottomDock = /\.(?:bottom-dock|tabbar)\b/.test(selector) && /\bbottom\s*:/.test(body);
      const isSheetScroll = /\.sheet-content\b/.test(selector) && /\bpadding\b/.test(body);
      if (!isBottomDock && !isSheetScroll) continue;

      checkedBlocks++;
      if (!body.includes('env(safe-area-inset-bottom)')) {
        violations++;
        addError(
          file,
          lineNumberAt(raw, m.index),
          rule,
          `Selector "${selector}" must include env(safe-area-inset-bottom) to avoid iPhone Home Bar overlap.`
        );
      }
    }

    if (!fileHasSafeArea) {
      violations++;
      addError(
        file,
        1,
        rule,
        'Stylesheet has no env(safe-area-inset-bottom) declaration for bottom safe-area adaptation.'
      );
    }
  }

  if (violations === 0) {
    addPass(
      rule,
      `Verified ${checkedBlocks} bottom dock/drawer rule(s) across ${cssFiles.length} stylesheet(s) include env(safe-area-inset-bottom).`
    );
  }
}

// ---------------------------------------------------------------------------
// 8. Multi-column grid-template-columns must not use bare `fr` tracks
// ---------------------------------------------------------------------------
function checkNoBareFrGridTracks() {
  const rule = 'no-bare-fr-grid-tracks';
  const stylesDir = path.join(ROOT, 'frontend', 'src', 'styles');
  const cssFiles = walkFiles(stylesDir, ['.css']);
  let violations = 0;
  let checkedDecls = 0;

  const declRe = /grid-template-columns\s*:\s*([^;{}]+)/gi;

  for (const file of cssFiles) {
    const raw = fs.readFileSync(file, 'utf8');
    const stripped = stripCssComments(raw);
    let m;
    while ((m = declRe.exec(stripped)) !== null) {
      const val = m[1].trim();
      // Determine if multi-column: repeat(N>=2, ...) or >= 2 top-level track tokens
      const repeatMatch = val.match(/repeat\(\s*(\d+)\s*,/i);
      const isMultiRepeat = repeatMatch && Number(repeatMatch[1]) >= 2;
      // Collapse parenthesized expressions to count top-level whitespace-separated tracks
      const collapsed = val.replace(/\([^()]*\)/g, '()').replace(/\([^()]*\)/g, '()');
      const topLevelTokens = collapsed.split(/\s+/).filter(Boolean);
      const isMultiCol = isMultiRepeat || topLevelTokens.length >= 2;
      if (!isMultiCol) continue;

      checkedDecls++;
      const withoutSafeMinmax = val.replace(/minmax\(\s*0(?:px)?\s*,[^)]+\)/gi, '_SAFE_');
      if (/\b\d*\.?\d+fr\b/i.test(withoutSafeMinmax)) {
        violations++;
        addError(
          file,
          lineNumberAt(raw, m.index),
          rule,
          `Multi-column grid-template-columns uses bare fr track ("${val}"); wrap with minmax(0, ...fr) to prevent 375px overflow.`
        );
      }
    }
  }

  if (violations === 0) {
    addPass(
      rule,
      `Scanned ${checkedDecls} multi-column grid-template-columns declaration(s) across ${cssFiles.length} stylesheet(s): 0 bare fr tracks.`
    );
  }
}

// ---------------------------------------------------------------------------
// 9. Every user-facing backend API route in RegisterRoutes must be called in frontend/src/
// ---------------------------------------------------------------------------
function stripJsCommentsOnly(source) {
  let out = '';
  let i = 0;
  const n = source.length;
  while (i < n) {
    const ch = source[i];
    const next = source[i + 1];
    if (ch === '/' && next === '/') {
      while (i < n && source[i] !== '\n') {
        out += ' ';
        i++;
      }
      continue;
    }
    if (ch === '/' && next === '*') {
      out += '  ';
      i += 2;
      while (i < n && !(source[i] === '*' && source[i + 1] === '/')) {
        out += source[i] === '\n' ? '\n' : ' ';
        i++;
      }
      if (i < n) {
        out += '  ';
        i += 2;
      }
      continue;
    }
    if (ch === "'" || ch === '"' || ch === '`') {
      const q = ch;
      out += ch;
      i++;
      while (i < n && source[i] !== q) {
        if (source[i] === '\\' && i + 1 < n) {
          out += source[i] + source[i + 1];
          i += 2;
          continue;
        }
        out += source[i];
        i++;
      }
      if (i < n) {
        out += source[i];
        i++;
      }
      continue;
    }
    out += ch;
    i++;
  }
  return out;
}

function checkNoDeadUserApiRoutes() {
  const rule = 'no-dead-user-api-routes';
  const apiPath = path.join(ROOT, 'backend', 'internal', 'handler', 'api.go');
  const apiSrc = fs.readFileSync(apiPath, 'utf8');

  const regStart = apiSrc.indexOf('func (a *API) RegisterRoutes(');
  if (regStart === -1) {
    addError(apiPath, 1, rule, 'Could not locate func (a *API) RegisterRoutes(...) in api.go.');
    return;
  }
  const regEnd = apiSrc.indexOf('\n}', regStart);
  const regBlock = regEnd !== -1 ? apiSrc.slice(regStart, regEnd + 2) : apiSrc.slice(regStart);

  const routeRe = /mux\.HandleFunc\(\s*"(GET|POST|PUT|PATCH|DELETE)\s+(\/[^"\s]+)"/g;
  const userRoutes = [];
  let m;
  while ((m = routeRe.exec(regBlock)) !== null) {
    const method = m[1];
    const routePath = m[2];
    if (
      routePath === '/api/v1/health' ||
      routePath.startsWith('/api/v1/admin/') ||
      routePath.startsWith('/admin/')
    ) {
      continue;
    }
    userRoutes.push({
      method,
      path: routePath,
      line: lineNumberAt(apiSrc, regStart + m.index),
    });
  }

  if (userRoutes.length === 0) {
    addError(apiPath, lineNumberAt(apiSrc, regStart), rule, 'No user-facing API routes parsed from RegisterRoutes.');
    return;
  }

  const feFiles = walkFiles(path.join(ROOT, 'frontend', 'src'), ['.ts', '.tsx', '.js', '.jsx']);
  const feCodeCorpus = feFiles
    .map((f) => stripJsCommentsOnly(fs.readFileSync(f, 'utf8')))
    .join('\n');

  let violations = 0;
  for (const r of userRoutes) {
    const escaped = r.path.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const usageRe = new RegExp(`['"\`]${escaped}(?:['"\`?#/]|$)`);
    if (!usageRe.test(feCodeCorpus)) {
      violations++;
      addError(
        apiPath,
        r.line,
        rule,
        `User-facing route "${r.method} ${r.path}" is registered in backend but never called in frontend/src/.`
      );
    }
  }

  if (violations === 0) {
    addPass(
      rule,
      `All ${userRoutes.length} user-facing API routes in RegisterRoutes are actively called in frontend/src/.`
    );
  }
}

// ---------------------------------------------------------------------------
// Run all checks
// ---------------------------------------------------------------------------
checkNoInlineSvg();
checkNoBareChildPseudoSelectors();
checkNoCommaFormattedShares();
checkCatalogConsistency();
checkWeappBundleBudget();
checkProjectConfigAppId();
checkWeappSafeAreaBottom();
checkNoBareFrGridTracks();
checkNoDeadUserApiRoutes();

for (const line of passed) console.log(line);
for (const line of warnings) console.warn(line);
for (const line of errors) console.error(line);

if (errors.length > 0) {
  console.error(`\nInvariant linter failed with ${errors.length} error(s).`);
  process.exit(1);
}

console.log(`\nAll ${passed.length} structural invariant checks passed (${warnings.length} warning(s)).`);
