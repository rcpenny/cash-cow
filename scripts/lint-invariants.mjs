#!/usr/bin/env node
/**
 * OAKTREE CLUB — Structural Invariant Linter
 *
 * Enforces non-negotiable architectural and WeChat Mini Program invariants.
 * Fails fast with exact file:line diagnostics so recurring bugs can never slip in.
 */

import crypto from 'node:crypto';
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
// 4. Catalog single-source consistency across 6 sources:
//    types.go, dev_seed.sql, PixelCowIcon.tsx, formatOwnerOutputLine (calculator.ts),
//    FIVE_YEAR_SHAREHOLDER_RETURN (shareholderReturn.ts), and COMPANY_HEALTH_BRIEFS (catalog.ts)
// ---------------------------------------------------------------------------
function checkCatalogConsistency() {
  const rule = 'catalog-single-source';
  const typesPath = path.join(ROOT, 'backend', 'internal', 'model', 'types.go');
  const seedPath = path.join(ROOT, 'backend', 'sql', 'seeds', 'dev_seed.sql');
  const iconPath = path.join(ROOT, 'frontend', 'src', 'components', 'PixelCowIcon.tsx');
  const calcPath = path.join(ROOT, 'frontend', 'src', 'domain', 'calculator.ts');
  const srPath = path.join(ROOT, 'frontend', 'src', 'domain', 'shareholderReturn.ts');
  const catalogPath = path.join(ROOT, 'frontend', 'src', 'domain', 'catalog.ts');

  const typesSrc = fs.readFileSync(typesPath, 'utf8');
  const seedSrc = fs.readFileSync(seedPath, 'utf8');
  const iconSrc = fs.readFileSync(iconPath, 'utf8');
  const calcSrc = fs.readFileSync(calcPath, 'utf8');
  const srSrc = fs.readFileSync(srPath, 'utf8');
  const catalogSrc = fs.readFileSync(catalogPath, 'utf8');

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

  // 4d. Check FIVE_YEAR_SHAREHOLDER_RETURN in shareholderReturn.ts (bidirectional)
  const srStart = srSrc.indexOf('export const FIVE_YEAR_SHAREHOLDER_RETURN');
  const srEnd = srSrc.indexOf('\n};', srStart);
  if (srStart === -1 || srEnd === -1) {
    violations++;
    addError(srPath, 1, rule, 'Could not locate FIVE_YEAR_SHAREHOLDER_RETURN in shareholderReturn.ts.');
  } else {
    const srBlock = srSrc.slice(srStart, srEnd);
    const srIdSet = new Set();
    const srKeyRe = /^\s{2}([a-z0-9_]+)\s*:\s*\{/gm;
    while ((m = srKeyRe.exec(srBlock)) !== null) {
      srIdSet.add(m[1]);
    }
    for (const c of companies) {
      if (!srIdSet.has(c.id)) {
        violations++;
        addError(
          srPath,
          lineNumberAt(srSrc, srStart),
          rule,
          `Company "${c.id}" (defined at types.go:${c.line}) is missing from FIVE_YEAR_SHAREHOLDER_RETURN.`
        );
      }
    }
    for (const srId of srIdSet) {
      if (!typesIdSet.has(srId)) {
        violations++;
        addError(
          srPath,
          lineNumberAt(srSrc, srStart + Math.max(0, srBlock.indexOf(srId))),
          rule,
          `Company "${srId}" exists in FIVE_YEAR_SHAREHOLDER_RETURN but not in types.go DefaultCompanies().`
        );
      }
    }
  }

  // 4e. Check COMPANY_HEALTH_BRIEFS in catalog.ts (bidirectional)
  const briefStart = catalogSrc.indexOf('const COMPANY_HEALTH_BRIEFS');
  const briefEnd = catalogSrc.indexOf('\n};', briefStart);
  if (briefStart === -1 || briefEnd === -1) {
    violations++;
    addError(catalogPath, 1, rule, 'Could not locate COMPANY_HEALTH_BRIEFS in catalog.ts.');
  } else {
    const briefBlock = catalogSrc.slice(briefStart, briefEnd);
    const briefIdSet = new Set();
    const briefKeyRe = /^\s*([a-z0-9_]+)\s*:\s*\{/gm;
    while ((m = briefKeyRe.exec(briefBlock)) !== null) {
      briefIdSet.add(m[1]);
    }
    for (const c of companies) {
      if (!briefIdSet.has(c.id)) {
        violations++;
        addError(
          catalogPath,
          lineNumberAt(catalogSrc, briefStart),
          rule,
          `Company "${c.id}" (defined at types.go:${c.line}) is missing from COMPANY_HEALTH_BRIEFS.`
        );
      }
    }
    for (const briefId of briefIdSet) {
      if (!typesIdSet.has(briefId)) {
        violations++;
        addError(
          catalogPath,
          lineNumberAt(catalogSrc, briefStart + Math.max(0, briefBlock.indexOf(briefId))),
          rule,
          `Company "${briefId}" exists in COMPANY_HEALTH_BRIEFS but not in types.go DefaultCompanies().`
        );
      }
    }
  }

  if (violations === 0) {
    addPass(
      rule,
      `All ${companies.length} companies synced across 6 sources (types.go, dev_seed.sql, PixelCowIcon.tsx, calculator.ts, shareholderReturn.ts, catalog.ts).`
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
    addError(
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
// 10. Dock tab count & keys must stay in sync with .bottom-dock grid columns
//     and activeTab rendering branches
// ---------------------------------------------------------------------------
function checkDockGridSync() {
  const rule = 'dock-grid-sync';
  const indexPath = path.join(ROOT, 'frontend', 'src', 'pages', 'index', 'index.tsx');
  const indexSrc = fs.readFileSync(indexPath, 'utf8');
  const indexNoComments = stripJsCommentsOnly(indexSrc);

  const dockStart = indexNoComments.indexOf('const DOCK_TABS');
  const dockEnd = indexNoComments.indexOf('\n];', dockStart);
  if (dockStart === -1 || dockEnd === -1) {
    addError(indexPath, 1, rule, 'Could not locate const DOCK_TABS array in pages/index/index.tsx.');
    return;
  }

  const dockBlock = indexNoComments.slice(dockStart, dockEnd);
  const dockKeys = [];
  const keyRe = /key\s*:\s*['"]([a-zA-Z0-9_-]+)['"]/g;
  let m;
  while ((m = keyRe.exec(dockBlock)) !== null) {
    dockKeys.push(m[1]);
  }

  if (dockKeys.length === 0) {
    addError(indexPath, lineNumberAt(indexSrc, dockStart), rule, 'DOCK_TABS has 0 tab entries.');
    return;
  }

  let violations = 0;

  // 10a. Verify every DOCK_TABS key has a corresponding `activeTab === '<key>'` render branch
  for (const key of dockKeys) {
    const escaped = key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const branchRe = new RegExp(`activeTab\\s*===\\s*['"]${escaped}['"]`);
    if (!branchRe.test(indexNoComments)) {
      violations++;
      addError(
        indexPath,
        lineNumberAt(indexSrc, dockStart),
        rule,
        `DOCK_TABS key "${key}" has no matching activeTab === '${key}' render branch.`
      );
    }
  }

  // 10b. If .bottom-dock uses display: grid, grid-template-columns count must equal DOCK_TABS.length
  const cssFiles = walkFiles(path.join(ROOT, 'frontend', 'src', 'styles'), ['.css']);
  const ruleBlockRe = /([^{}@]+)\{([^{}]+)\}/g;
  let checkedGridBlocks = 0;

  for (const file of cssFiles) {
    const raw = fs.readFileSync(file, 'utf8');
    const stripped = stripCssComments(raw);
    while ((m = ruleBlockRe.exec(stripped)) !== null) {
      const selectors = m[1]
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      if (!selectors.includes('.bottom-dock')) continue;

      const body = m[2];
      if (!/\bdisplay\s*:\s*grid\b/i.test(body)) continue;

      checkedGridBlocks++;
      const colsMatch = body.match(/grid-template-columns\s*:\s*([^;{}]+)/i);
      if (!colsMatch) {
        violations++;
        addError(
          file,
          lineNumberAt(raw, m.index),
          rule,
          `.bottom-dock uses display: grid but is missing grid-template-columns for ${dockKeys.length} DOCK_TABS.`
        );
        continue;
      }

      const val = colsMatch[1].trim();
      const repeatMatch = val.match(/^repeat\(\s*(\d+)\s*,/i);
      let colCount = 0;
      if (repeatMatch) {
        colCount = Number(repeatMatch[1]);
      } else {
        const collapsed = val.replace(/\([^()]*\)/g, '()').replace(/\([^()]*\)/g, '()');
        colCount = collapsed.split(/\s+/).filter(Boolean).length;
      }

      if (colCount !== dockKeys.length) {
        violations++;
        addError(
          file,
          lineNumberAt(raw, m.index),
          rule,
          `.bottom-dock grid-template-columns has ${colCount} column(s) ("${val}"), expected ${dockKeys.length} to match DOCK_TABS (${dockKeys.join(', ')}).`
        );
      }
    }
  }

  if (violations === 0) {
    addPass(
      rule,
      `DOCK_TABS (${dockKeys.length}: ${dockKeys.join(', ')}) synced with render branches and ${checkedGridBlocks} .bottom-dock grid rule(s).`
    );
  }
}

// ---------------------------------------------------------------------------
// 11. Compiled WeChat WXSS compatibility check (frontend/dist/weapp/**/*.wxss)
//     Forbids wildcard `*`, `:is()/:where()/:has()`, bare HTML tags, and `backdrop-filter`.
// ---------------------------------------------------------------------------
function checkWeappWxssCompat() {
  const rule = 'weapp-wxss-compat';
  const distDir = path.join(ROOT, 'frontend', 'dist', 'weapp');
  const wxssFiles = walkFiles(distDir, ['.wxss']);

  if (wxssFiles.length === 0) {
    addPass(rule, 'frontend/dist/weapp has no .wxss files yet (skipped).');
    return;
  }

  let violations = 0;
  const backdropRe = /(?:-webkit-)?backdrop-filter\s*:/gi;
  const modernPseudoRe = /:(?:is|where|has)\s*\(/i;
  const bareHtmlTagRe = /(?:^|[\s,>+~(])(?:div|span|p|h[1-6])(?=$|[\s,>+~).:#\[])/i;

  for (const file of wxssFiles) {
    const raw = fs.readFileSync(file, 'utf8');
    const stripped = stripCssComments(raw);

    // 11a. Check backdrop-filter anywhere in WXSS declarations
    let m;
    while ((m = backdropRe.exec(stripped)) !== null) {
      violations++;
      addError(
        file,
        lineNumberAt(raw, m.index),
        rule,
        `Unsupported WXSS property "${m[0].trim()}" can fail or degrade poorly in WeChat Mini Program.`
      );
    }

    // 11b. Parse selectors while respecting quoted strings, @media/@supports nesting, and declaration blocks
    const stack = [];
    let buf = '';
    let bufStart = 0;
    let quote = null;

    for (let i = 0; i < stripped.length; i++) {
      const ch = stripped[i];
      if (quote) {
        if (ch === '\\' && i + 1 < stripped.length) {
          i++;
          continue;
        }
        if (ch === quote) quote = null;
        continue;
      }
      if (ch === '"' || ch === "'") {
        quote = ch;
        if (buf.length === 0) bufStart = i;
        buf += ch;
        continue;
      }

      if (ch === '{') {
        const prelude = buf.trim();
        const top = stack[stack.length - 1];
        if (top === 'decl' || top === 'skip') {
          stack.push('skip');
        } else if (/^@(?:media|supports|layer|container)\b/i.test(prelude)) {
          stack.push('group');
        } else if (prelude.startsWith('@')) {
          stack.push('skip');
        } else {
          if (prelude) {
            const line = lineNumberAt(raw, bufStart);
            if (modernPseudoRe.test(prelude)) {
              violations++;
              addError(
                file,
                line,
                rule,
                `Unsupported WXSS selector pseudo-class (:is/:where/:has) in "${prelude.slice(0, 80)}".`
              );
            }
            const selNoAttr = prelude.replace(/\[[^\]]*\]/g, '');
            if (/\*/.test(selNoAttr)) {
              violations++;
              addError(
                file,
                line,
                rule,
                `Unsupported WXSS universal wildcard selector "*" in "${prelude.slice(0, 80)}".`
              );
            }
            const htmlMatch = selNoAttr.match(bareHtmlTagRe);
            if (htmlMatch) {
              violations++;
              addError(
                file,
                line,
                rule,
                `Bare HTML tag selector "${htmlMatch[0].trim()}" is invalid in WXSS ("${prelude.slice(0, 80)}").`
              );
            }
          }
          stack.push('decl');
        }
        buf = '';
        bufStart = i + 1;
        continue;
      }

      if (ch === '}') {
        stack.pop();
        buf = '';
        bufStart = i + 1;
        continue;
      }

      if (ch === ';' && (stack.length === 0 || stack[stack.length - 1] === 'group')) {
        buf = '';
        bufStart = i + 1;
        continue;
      }

      if (buf.length === 0 && !/\s/.test(ch)) {
        bufStart = i;
      }
      buf += ch;
    }
  }

  if (violations === 0) {
    addPass(
      rule,
      `Scanned ${wxssFiles.length} compiled WXSS file(s): 0 wildcard/modern-pseudo/bare-HTML/backdrop-filter issues.`
    );
  }
}

// ---------------------------------------------------------------------------
// 12. 449-company dataset, local logo assets, and dev_seed.sql parity check
// ---------------------------------------------------------------------------
function checkExtended449Parity() {
  const rule = 'extended-449-parity';
  const csvPath = path.join(ROOT, 'docs', 'cash-cow-all-ashares.csv');
  const jsonPath = path.join(ROOT, 'backend', 'data', 'factory_sheet_4plus.json');
  const logosDir = path.join(ROOT, 'backend', 'data', 'logos');
  const seedPath = path.join(ROOT, 'backend', 'sql', 'seeds', 'dev_seed.sql');

  if (!fs.existsSync(jsonPath)) {
    addError(jsonPath, 0, rule, 'Missing backend/data/factory_sheet_4plus.json dataset.');
    return;
  }

  let ds;
  try {
    ds = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
  } catch (err) {
    addError(jsonPath, 1, rule, `Invalid JSON: ${err.message}`);
    return;
  }

  let violations = 0;

  // 12a. CSV >= 4.0 exact match with fourPlusCodes
  if (fs.existsSync(csvPath)) {
    const csvLines = fs.readFileSync(csvPath, 'utf8').replace(/^\uFEFF/, '').split(/\r?\n/).filter(Boolean);
    const header = csvLines[0].split(',');
    const codeIdx = header.indexOf('代码');
    const scoreIdx = header.findIndex((h) => h.startsWith('奶牛总分'));
    if (codeIdx === -1 || scoreIdx === -1) {
      violations++;
      addError(csvPath, 1, rule, 'Could not locate 代码 / 奶牛总分 columns in cash-cow-all-ashares.csv.');
    } else {
      const csvCodes = new Set();
      for (let i = 1; i < csvLines.length; i++) {
        const cols = csvLines[i].split(',');
        const score = Number(cols[scoreIdx]);
        if (Number.isFinite(score) && score >= 4.0 && cols[codeIdx]) {
          csvCodes.add(cols[codeIdx].trim());
        }
      }
      const jsonCodes = new Set(Array.isArray(ds.fourPlusCodes) ? ds.fourPlusCodes : []);
      if (jsonCodes.size !== (ds.fourPlusCodes || []).length) {
        violations++;
        addError(jsonPath, 1, rule, 'Duplicate entries detected in fourPlusCodes.');
      }
      for (const code of csvCodes) {
        if (!jsonCodes.has(code)) {
          violations++;
          addError(jsonPath, 1, rule, `CSV >= 4.0 code "${code}" missing from fourPlusCodes.`);
        }
      }
      for (const code of jsonCodes) {
        if (!csvCodes.has(code)) {
          violations++;
          addError(jsonPath, 1, rule, `Extra code "${code}" in fourPlusCodes not >= 4.0 in CSV.`);
        }
      }
    }
  }

  // 12b. Extended companies + onePage/fiveYearReturn parity + local PNG/SVG logos
  const extCompanies = Array.isArray(ds.companies) ? ds.companies : [];
  const onePageMap = ds.onePage || {};
  const fiveYearMap = ds.fiveYearReturn || {};
  const expectedTotal = 21 + extCompanies.length;

  if (Object.keys(onePageMap).length !== expectedTotal) {
    violations++;
    addError(jsonPath, 1, rule, `Expected ${expectedTotal} onePage entries, found ${Object.keys(onePageMap).length}.`);
  }
  if (Object.keys(fiveYearMap).length !== expectedTotal) {
    violations++;
    addError(jsonPath, 1, rule, `Expected ${expectedTotal} fiveYearReturn entries, found ${Object.keys(fiveYearMap).length}.`);
  }

  const badProductRe = /^(?:主业\d*|其他|公司权益|非酒类|医药商业)$/;
  const seenPngHashes = new Map();
  const seenSvgHashes = new Map();
  for (const c of extCompanies) {
    const pngPath = path.join(logosDir, `${c.id}.png`);
    const svgPath = path.join(logosDir, `${c.id}.svg`);
    if (!fs.existsSync(pngPath) || fs.statSync(pngPath).size === 0) {
      violations++;
      addError(pngPath, 0, rule, `Missing or empty PNG logo for extended company "${c.id}".`);
    } else {
      const pngHash = crypto.createHash('sha256').update(fs.readFileSync(pngPath)).digest('hex');
      if (seenPngHashes.has(pngHash)) {
        violations++;
        addError(pngPath, 0, rule, `Duplicate PNG logo hash for "${c.id}" (matches "${seenPngHashes.get(pngHash)}").`);
      } else {
        seenPngHashes.set(pngHash, c.id);
      }
    }
    if (!fs.existsSync(svgPath) || fs.statSync(svgPath).size === 0) {
      violations++;
      addError(svgPath, 0, rule, `Missing or empty SVG logo for extended company "${c.id}".`);
    } else {
      const svgHash = crypto.createHash('sha256').update(fs.readFileSync(svgPath)).digest('hex');
      if (seenSvgHashes.has(svgHash)) {
        violations++;
        addError(svgPath, 0, rule, `Duplicate SVG logo hash for "${c.id}" (matches "${seenSvgHashes.get(svgHash)}").`);
      } else {
        seenSvgHashes.set(svgHash, c.id);
      }
    }
    const pj = c.physicalJson || {};
    const verb = typeof pj.verb === 'string' ? pj.verb.trim() : '';
    const product = typeof pj.product === 'string' ? pj.product.trim() : '';
    if (!verb) {
      violations++;
      addError(jsonPath, 1, rule, `Extended company "${c.id}" missing physicalJson.verb.`);
    }
    if (product && (badProductRe.test(product) || product.length < 2 || product.length > 4)) {
      violations++;
      addError(jsonPath, 1, rule, `Extended company "${c.id}" has invalid physicalJson.product "${product}".`);
    }
  }

  // 12c. dev_seed.sql contains all 449 companies and zero invalid YYYYFY quarter strings
  const seedSrc = fs.readFileSync(seedPath, 'utf8');
  const seedInsertStart = seedSrc.indexOf('INSERT INTO companies');
  const seedInsertEnd = seedSrc.indexOf('ON DUPLICATE KEY UPDATE', seedInsertStart);
  const seedBlock =
    seedInsertStart !== -1 && seedInsertEnd !== -1
      ? seedSrc.slice(seedInsertStart, seedInsertEnd)
      : seedSrc;
  const seedIds = new Set();
  const seedRowRe = /^\s*\('([a-z0-9_]+)'\s*,/gm;
  let m;
  while ((m = seedRowRe.exec(seedBlock)) !== null) {
    seedIds.add(m[1]);
  }
  for (const c of extCompanies) {
    if (!seedIds.has(c.id)) {
      violations++;
      addError(seedPath, lineNumberAt(seedSrc, Math.max(0, seedInsertStart)), rule, `Extended company "${c.id}" missing from dev_seed.sql.`);
    }
  }
  if (seedIds.size !== expectedTotal) {
    violations++;
    addError(seedPath, lineNumberAt(seedSrc, Math.max(0, seedInsertStart)), rule, `Expected ${expectedTotal} companies in dev_seed.sql, found ${seedIds.size}.`);
  }
  const verbMatches = seedBlock.match(/"verb"\s*:\s*"[^"]+"/g) || [];
  if (verbMatches.length !== extCompanies.length) {
    violations++;
    addError(
      seedPath,
      lineNumberAt(seedSrc, Math.max(0, seedInsertStart)),
      rule,
      `Expected ${extCompanies.length} extended rows with "verb" in dev_seed.sql physical_json, found ${verbMatches.length}.`
    );
  }
  const fyMatch = /'[0-9]{4}FY'/.exec(seedBlock);
  if (fyMatch) {
    violations++;
    addError(
      seedPath,
      lineNumberAt(seedSrc, seedInsertStart + fyMatch.index),
      rule,
      `Invalid quarter string ${fyMatch[0]} in dev_seed.sql (must match YYYYQ[1-4] for chk_ttm_quarter).`
    );
  }

  if (violations === 0) {
    addPass(
      rule,
      `Verified ${expectedTotal} companies (21 core + ${extCompanies.length} extended), ${seenPngHashes.size} unique PNG + ${seenSvgHashes.size} unique SVG logos, and ${seedIds.size} valid rows in dev_seed.sql.`
    );
  }
}

// ---------------------------------------------------------------------------
// 13. FactorySheet API-only & WeApp regression guards
// ---------------------------------------------------------------------------
function checkFactorySheetWeappGuards() {
  const rule = 'factory-sheet-weapp-guards';
  const sheetPath = path.join(ROOT, 'frontend', 'src', 'components', 'FactorySheet.tsx');
  const profilePath = path.join(ROOT, 'frontend', 'src', 'domain', 'companyProfile.ts');

  let violations = 0;

  // 13a. No runtime imports of companyOnePage or shareholderReturn in FactorySheet / companyProfile
  const runtimeImportRe = /^\s*import\s+(?!type\b)[^;\n]*from\s+['"][^'"]*(?:companyOnePage|shareholderReturn)['"]/gm;
  for (const file of [sheetPath, profilePath]) {
    const raw = fs.readFileSync(file, 'utf8');
    let m;
    while ((m = runtimeImportRe.exec(raw)) !== null) {
      violations++;
      addError(
        file,
        lineNumberAt(raw, m.index),
        rule,
        'FactorySheet/companyProfile must not runtime-import static companyOnePage or shareholderReturn (use API + import type only).'
      );
    }
  }

  // 13b. No e.target === e.currentTarget in FactorySheet (fails on WeChat Mini Program backdrop taps)
  const sheetRaw = fs.readFileSync(sheetPath, 'utf8');
  const targetEqRe = /e\.target\s*===\s*e\.currentTarget/g;
  let m;
  while ((m = targetEqRe.exec(sheetRaw)) !== null) {
    violations++;
    addError(
      sheetPath,
      lineNumberAt(sheetRaw, m.index),
      rule,
      'Avoid e.target === e.currentTarget (broken in WeApp); use onClick={closeSheet} on backdrop + stopPropagation on panel.'
    );
  }

  // 13c. .onepage-mix-seg must use flex (not width: `${seg.pct}%`) to prevent gap overflow
  const mixBlockIdx = sheetRaw.indexOf("className='onepage-mix-seg'");
  if (mixBlockIdx !== -1) {
    const mixSnippet = sheetRaw.slice(mixBlockIdx, mixBlockIdx + 260);
    if (/\bwidth\s*:\s*`?\$\{seg\.pct\}%/.test(mixSnippet)) {
      violations++;
      addError(
        sheetPath,
        lineNumberAt(sheetRaw, mixBlockIdx),
        rule,
        '.onepage-mix-seg must use flex instead of width percentage so gap: 2px does not overflow.'
      );
    }
  }

  // 13d. Confirm static COMPANY_ONEPAGE_DATA is not bundled into dist/weapp
  const distWeappDir = path.join(ROOT, 'frontend', 'dist', 'weapp');
  if (fs.existsSync(distWeappDir)) {
    for (const jsFile of walkFiles(distWeappDir, ['.js'])) {
      const jsRaw = fs.readFileSync(jsFile, 'utf8');
      if (/allTimeReturnYi\s*:\s*3901\.6/.test(jsRaw)) {
        violations++;
        addError(
          jsFile,
          0,
          rule,
          'Static COMPANY_ONEPAGE_DATA leaked into compiled frontend/dist/weapp bundle.'
        );
      }
    }
  }

  if (violations === 0) {
    addPass(
      rule,
      'Verified FactorySheet API-only profile loading, WeApp backdrop handler, flex mix bar, and zero static OnePage bundle leak.'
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
checkDockGridSync();
checkWeappWxssCompat();
checkExtended449Parity();
checkFactorySheetWeappGuards();

for (const line of passed) console.log(line);
for (const line of warnings) console.warn(line);
for (const line of errors) console.error(line);

if (errors.length > 0) {
  console.error(`\nInvariant linter failed with ${errors.length} error(s).`);
  process.exit(1);
}

console.log(`\nAll ${passed.length} structural invariant checks passed (${warnings.length} warning(s)).`);
