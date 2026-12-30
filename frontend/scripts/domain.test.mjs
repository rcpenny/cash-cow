import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const FRONTEND_DIR = path.resolve(__dirname, '..');
const ROOT_DIR = path.resolve(FRONTEND_DIR, '..');
const require = createRequire(import.meta.url);
const ts = require(path.join(FRONTEND_DIR, 'node_modules', 'typescript'));

/**
 * Compile pure domain/platform TypeScript modules to a temp CJS directory
 * so tests execute the real production source with zero mocking or duplication.
 */
function loadDomainModules() {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'oaktree-domain-test-'));
  const filesToCompile = [
    ['src/domain/types.ts', 'domain/types.js'],
    ['src/domain/catalog.ts', 'domain/catalog.js'],
    ['src/domain/calculator.ts', 'domain/calculator.js'],
    ['src/domain/shareholderReturn.ts', 'domain/shareholderReturn.js'],
    ['src/platform/svgDataUri.ts', 'platform/svgDataUri.js'],
  ];

  for (const [srcRel, outRel] of filesToCompile) {
    const srcPath = path.join(FRONTEND_DIR, srcRel);
    const outPath = path.join(tmpDir, outRel);
    fs.mkdirSync(path.dirname(outPath), { recursive: true });
    const source = fs.readFileSync(srcPath, 'utf8');
    const transpiled = ts.transpileModule(source, {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2020,
        esModuleInterop: true,
      },
      fileName: srcPath,
    });
    fs.writeFileSync(outPath, transpiled.outputText, 'utf8');
  }

  return {
    tmpDir,
    calculator: require(path.join(tmpDir, 'domain/calculator.js')),
    catalog: require(path.join(tmpDir, 'domain/catalog.js')),
    shareholderReturn: require(path.join(tmpDir, 'domain/shareholderReturn.js')),
    svgDataUri: require(path.join(tmpDir, 'platform/svgDataUri.js')),
  };
}

const mods = loadDomainModules();
test.after(() => {
  fs.rmSync(mods.tmpDir, { recursive: true, force: true });
});

test('fmtExact and fmtCompact format edge thresholds accurately', () => {
  const { fmtExact, fmtCompact } = mods.calculator;

  assert.equal(fmtExact(0), '¥0');
  assert.equal(fmtExact(82320.4), '¥82,320');
  assert.equal(fmtExact(82320.6), '¥82,321');

  assert.equal(fmtCompact(99999), '¥99,999');
  assert.equal(fmtCompact(100000), '¥10.0万');
  assert.equal(fmtCompact(558000), '¥55.8万');
  assert.equal(fmtCompact(12_500_000), '¥1,250万');
  assert.equal(fmtCompact(125_000_000), '¥1.25亿');
  assert.equal(fmtCompact(-250000), '-¥25.0万');
});

test('buildComputedCompanyFromApi preserves backend holding precision and falls back cleanly', () => {
  const { buildComputedCompanyFromApi, computeGroupSummary } = mods.calculator;

  const holding = {
    companyId: 'moutai',
    code: '600519.SH',
    name: '贵州茅台',
    alias: '茅台镇名酒厂',
    sector: 2,
    sectorName: '消费',
    subSector: 1,
    subSectorName: '高端白酒',
    isCashCow: true,
    shares: 1000,
    totalShares: 1250081601,
    per100M: '79.99',
    reportCurrency: 'CNY',
    revenue: '139538.04',
    grossMarginPct: '90.05',
    grossProfit: '125654.00',
    netProfit: '65724.31',
    freeCashFlow: '84066.23',
    ownerEarnings: '84066.23',
    dividendCurrency: 'CNY',
    dividend: '53624.23',
    revenueCny: '139538.04',
    netProfitCny: '65724.31',
    ownerEarningsCny: '84066.23',
    dividendCny: '53624.23',
    exclusiveSeconds: '25.23',
    physicalVal: '79.52',
    physicalJson: { unitName: '瓶飞天茅台', shortUnit: '瓶', totalOutput: 99403200 },
  };

  const built = buildComputedCompanyFromApi('moutai', 1000, holding);
  assert.equal(built.shares, 1000);
  assert.equal(built.revenue, 139538.04);
  assert.equal(built.netProfit, 65724.31);
  assert.equal(built.dividend, 53624.23);
  assert.equal(built.physicalVal, 79.52);

  // Empty group summary must never produce NaN
  const emptySummary = computeGroupSummary([]);
  assert.equal(emptySummary.totalRevenue, 0);
  assert.equal(emptySummary.grossMarginPct, 0);
  assert.equal(emptySummary.netMarginPct, 0);
  assert.equal(emptySummary.payoutRatioPct, 0);

  // Single-company summary ratios match exact formulas
  const oneSummary = computeGroupSummary([built]);
  assert.ok(Math.abs(oneSummary.netMarginPct - (65724.31 / 139538.04) * 100) < 1e-9);
  assert.ok(Math.abs(oneSummary.payoutRatioPct - (53624.23 / 65724.31) * 100) < 1e-9);

  // Company-branch fallback converts non-CNY reportCurrency & dividendCurrency via fxRates
  const hkdCompany = buildComputedCompanyFromApi(
    'hk_demo',
    1000,
    undefined,
    {
      id: 'hk_demo',
      code: '00700.HK',
      name: '港股示例',
      alias: '港股示例',
      sector: 5,
      sectorName: '科技',
      subSector: 15,
      subSectorName: '通信',
      totalShares: 1_000_000,
      reportCurrency: 'HKD',
      ttmRevenue: '10000000',
      ttmGrossMargin: '0.50',
      ttmNetProfit: '4000000',
      ttmOwnerEarnings: '3500000',
      dividendCurrency: 'HKD',
      ttmDividend: '2000000',
      ttmUpdatedQuarter: '2026Q3',
      admissionNote: 'test',
      isCashCow: true,
    },
    { HKD: 0.85 }
  );
  assert.ok(Math.abs(hkdCompany.revenue - 8500) < 1e-9);
  assert.ok(Math.abs(hkdCompany.grossProfit - 4250) < 1e-9);
  assert.ok(Math.abs(hkdCompany.netProfit - 3400) < 1e-9);
  assert.ok(Math.abs(hkdCompany.dividend - 1700) < 1e-9);
});

test('formatOwnerOutputLine produces non-empty contextual copy for all 21 backend companies', () => {
  const { buildComputedCompanyFromApi, formatOwnerOutputLine } = mods.calculator;
  const typesGo = fs.readFileSync(
    path.join(ROOT_DIR, 'backend', 'internal', 'model', 'types.go'),
    'utf8'
  );
  const blockStart = typesGo.indexOf('func DefaultCompanies()');
  const blockEnd = typesGo.indexOf('return list', blockStart);
  const block = typesGo.slice(blockStart, blockEnd);

  const sectorMap = {
    SectorEnergy: 1,
    SectorConsumer: 2,
    SectorFinance: 3,
    SectorIndustry: 4,
    SectorTech: 5,
    SectorPharma: 6,
    SectorUtility: 7,
    SectorTransport: 8,
    SectorMaterial: 9,
  };

  const re = /ID:\s*"([a-z0-9_]+)"[\s\S]*?Sector:\s*consts\.([A-Za-z0-9_]+)/g;
  const companies = [];
  let m;
  while ((m = re.exec(block)) !== null) {
    companies.push({ id: m[1], sector: sectorMap[m[2]] || 0 });
  }
  assert.equal(companies.length, 21, 'Expected 21 companies from backend/internal/model/types.go');

  for (const c of companies) {
    const comp = buildComputedCompanyFromApi(c.id, 1000, undefined, {
      id: c.id,
      code: '000000.SH',
      name: c.id,
      alias: c.id,
      sector: c.sector,
      sectorName: '测试',
      subSector: 1,
      subSectorName: '测试',
      totalShares: 1_000_000_000,
      reportCurrency: 'CNY',
      ttmRevenue: '10000000000',
      ttmNetProfit: '2000000000',
      ttmOwnerEarnings: '2000000000',
      dividendCurrency: 'CNY',
      ttmDividend: '1000000000',
      ttmUpdatedQuarter: '2026Q3',
      physicalJson: { unitName: '份测试产出', shortUnit: '份', totalOutput: 500_000_000, depositsTotal: 800_000_000 },
      admissionNote: 'test',
      isCashCow: true,
    });
    const line = formatOwnerOutputLine(comp);
    assert.ok(line.length > 4, `formatOwnerOutputLine(${c.id}) returned empty string`);
    assert.ok(!line.includes('NaN') && !line.includes('undefined'), `Invalid line for ${c.id}: ${line}`);
  }
});

test('svgToDataUri encodes UTF-8 SVG cleanly as base64 data URI', () => {
  const { svgToDataUri } = mods.svgDataUri;
  const svg = '<svg xmlns="http://www.w3.org/2000/svg"><text>橡树俱乐部</text></svg>';
  const uri = svgToDataUri(svg);
  assert.ok(uri.startsWith('data:image/svg+xml;base64,'));
  const decoded = Buffer.from(uri.replace('data:image/svg+xml;base64,', ''), 'base64').toString('utf8');
  assert.equal(decoded, svg);
});

test('FIVE_YEAR_SHAREHOLDER_RETURN covers all 21 backend companies with 2021-2025 series', () => {
  const { getFiveYearReturn, getCapitalAllocationSummary } = mods.shareholderReturn;
  const typesGo = fs.readFileSync(
    path.join(ROOT_DIR, 'backend', 'internal', 'model', 'types.go'),
    'utf8'
  );
  const blockStart = typesGo.indexOf('func DefaultCompanies()');
  const blockEnd = typesGo.indexOf('return list', blockStart);
  const block = typesGo.slice(blockStart, blockEnd);

  const re = /ID:\s*"([a-z0-9_]+)"/g;
  const ids = [];
  let m;
  while ((m = re.exec(block)) !== null) {
    ids.push(m[1]);
  }
  assert.equal(ids.length, 21);

  for (const id of ids) {
    const profile = getFiveYearReturn(id);
    assert.ok(profile, `Missing 5-year shareholder return data for ${id}`);
    assert.equal(profile.years.length, 5, `${id} must have 5 annual entries`);
    assert.deepEqual(
      profile.years.map((y) => y.year),
      [2021, 2022, 2023, 2024, 2025]
    );
    assert.ok(profile.fiveYearTotal > 0, `${id} fiveYearTotal must be positive`);
    for (const y of profile.years) {
      assert.ok(y.dividendPerShare >= 0, `${id} ${y.year} dividendPerShare < 0`);
      assert.ok(y.cancelBuybackPerShare >= 0, `${id} ${y.year} cancelBuybackPerShare < 0`);
    }
    const summary = getCapitalAllocationSummary(profile);
    assert.ok(summary.length > 10, `Empty summary for ${id}`);
  }
});
