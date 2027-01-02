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
    ['src/domain/companyOnePage.ts', 'domain/companyOnePage.js'],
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
    companyOnePage: require(path.join(tmpDir, 'domain/companyOnePage.js')),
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
    assert.ok(!line.startsWith('为你'), `formatOwnerOutputLine(${c.id}) must not start with 为你: "${line}"`);
    assert.ok(line.length >= 4 && line.length <= 14, `formatOwnerOutputLine(${c.id}) length out of single-line bounds: "${line}" (${line.length})`);
    assert.ok(!line.includes('NaN') && !line.includes('undefined'), `Invalid line for ${c.id}: ${line}`);
    if (c.id === 'cmb' || c.id === 'abc') {
      assert.ok(line.startsWith('收息 '), `bank ${c.id} should use 收息 copy, got "${line}"`);
    } else if (c.id === 'pingan') {
      assert.ok(line.startsWith('收保费 '), `pingan should use 收保费 copy, got "${line}"`);
    } else if (c.id === 'fuyao') {
      assert.ok(line.endsWith('㎡玻璃'), `fuyao should end with ㎡玻璃, got "${line}"`);
    } else if (c.id === 'haier') {
      assert.ok(line.endsWith('台冰箱'), `haier should end with 台冰箱, got "${line}"`);
    }
  }
  // Verify compact quantity formatting on cypc (120,564 -> 发出 12.1万度电)
  const cypcLine = formatOwnerOutputLine(
    buildComputedCompanyFromApi('cypc', 10000, undefined, {
      id: 'cypc',
      code: '600900.SH',
      name: '长江电力',
      alias: '三峡梯级水电站',
      sector: 7,
      sectorName: '公用',
      subSector: 5,
      subSectorName: '水电',
      totalShares: 24468217716,
      reportCurrency: 'CNY',
      ttmRevenue: '83556869408.73',
      ttmNetProfit: '32653763204.87',
      ttmOwnerEarnings: '42004766778.08',
      dividendCurrency: 'CNY',
      ttmDividend: '24468217716.00',
      ttmUpdatedQuarter: '2026Q3',
      physicalJson: { unitName: '度清洁水电', shortUnit: '度', totalOutput: 295000000000 },
      admissionNote: 'test',
      isCashCow: true,
    })
  );
  assert.equal(cypcLine, '发出 12.1万度电');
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
    const sumDiv = profile.years.reduce((acc, y) => acc + y.dividendPerShare, 0);
    assert.ok(
      Math.abs(sumDiv - profile.fiveYearDividend) <= 0.05,
      `${id} 5-year dividend sum (${sumDiv.toFixed(2)}) diverges from fiveYearDividend (${profile.fiveYearDividend})`
    );
    const summary = getCapitalAllocationSummary(profile);
    assert.ok(summary.length > 10, `Empty summary for ${id}`);
  }
});

test('computeLookThroughSplit handles zero, normal, rounding boundaries, and dividend > netProfit clamping', () => {
  const { computeLookThroughSplit } = mods.calculator;

  // Zero / negative net profit -> all zeros, non-negative
  assert.deepEqual(computeLookThroughSplit(0, 0), {
    retainedProfit: 0,
    divRatioPct: 0,
    retainedRatioPct: 0,
    divPctInt: 0,
    retainedPctInt: 0,
  });
  assert.deepEqual(computeLookThroughSplit(-100, 50), {
    retainedProfit: 0,
    divRatioPct: 0,
    retainedRatioPct: 0,
    divPctInt: 0,
    retainedPctInt: 0,
  });

  // Normal split
  const normal = computeLookThroughSplit(218083, 129104);
  assert.equal(normal.retainedProfit, 88979);
  assert.equal(normal.divPctInt, 59);
  assert.equal(normal.retainedPctInt, 41);
  assert.equal(normal.divPctInt + normal.retainedPctInt, 100);
  assert.ok(Math.abs(normal.divRatioPct + normal.retainedRatioPct - 100) < 1e-9);

  // Rounding boundaries always sum to 100% and stay non-negative
  const cases = [
    [1000, 0, 0, 100],
    [1000, 504, 50, 50],
    [1000, 505, 51, 49],
    [3, 1, 33, 67],
    [1000, 1000, 100, 0],
  ];
  for (const [net, div, expDivInt, expRetInt] of cases) {
    const res = computeLookThroughSplit(net, div);
    assert.equal(res.divPctInt, expDivInt);
    assert.equal(res.retainedPctInt, expRetInt);
    assert.equal(res.divPctInt + res.retainedPctInt, 100);
    assert.ok(res.retainedProfit >= 0);
    assert.ok(res.divRatioPct >= 0 && res.retainedRatioPct >= 0);
  }

  // Dividend > netProfit (e.g. Wuliangye fulfillment dividend) clamps retainedProfit to 0 and divRatioPct to 100%
  const clamped = computeLookThroughSplit(8954, 20014);
  assert.deepEqual(clamped, {
    retainedProfit: 0,
    divRatioPct: 100,
    retainedRatioPct: 0,
    divPctInt: 100,
    retainedPctInt: 0,
  });
});

test('formatTotalWorkTime formats seconds, minutes, and hours cleanly', () => {
  const { formatTotalWorkTime } = mods.calculator;

  assert.equal(formatTotalWorkTime(0), '0.0 秒/年');
  assert.equal(formatTotalWorkTime(-10), '0.0 秒/年');
  assert.equal(formatTotalWorkTime(25.23), '25.2 秒/年');
  assert.equal(formatTotalWorkTime(59.9), '59.9 秒/年');
  assert.equal(formatTotalWorkTime(60), '1.0 分钟/年');
  assert.equal(formatTotalWorkTime(144), '2.4 分钟/年');
  assert.equal(formatTotalWorkTime(3600), '1.0 小时/年');
  assert.equal(formatTotalWorkTime(5400), '1.5 小时/年');
});

test('getCompanyHealthBrief respects priority: healthStatus > dividendWarning > preset', () => {
  const { getCompanyHealthBrief } = mods.catalog;

  // Preset fallback
  assert.equal(getCompanyHealthBrief('moutai').watch, false);
  assert.equal(getCompanyHealthBrief('wuliangye').watch, true);

  // dividendWarning overrides preset when healthStatus is omitted
  assert.equal(getCompanyHealthBrief('moutai', { dividendWarning: true }).watch, true);
  assert.equal(getCompanyHealthBrief('wuliangye', { dividendWarning: false }).watch, false);

  // healthStatus takes highest priority over both dividendWarning and preset
  assert.equal(
    getCompanyHealthBrief('moutai', { healthStatus: 'watch', dividendWarning: false }).watch,
    true
  );
  assert.equal(
    getCompanyHealthBrief('wuliangye', { healthStatus: 'healthy', dividendWarning: true }).watch,
    false
  );

  // Unknown company falls back to generic copy with resolved watch flag
  const unknownWatch = getCompanyHealthBrief('unknown_co', { healthStatus: 'watch' });
  assert.equal(unknownWatch.watch, true);
  assert.ok(unknownWatch.text.length > 0);
  const unknownHealthy = getCompanyHealthBrief('unknown_co');
  assert.equal(unknownHealthy.watch, false);
  assert.ok(unknownHealthy.text.length > 0);
});

test('COMPANY_ONEPAGE_DATA covers all 21 core companies with valid mix and 2021-2025 financials', () => {
  const { COMPANY_ONEPAGE_DATA, getCompanyOnePage } = mods.companyOnePage;
  const { COMPANIES } = mods.catalog;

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
  assert.equal(ids.length, 21, 'Expected 21 core companies');

  // Ensure every catalog preset company is also included
  for (const presetId of Object.keys(COMPANIES)) {
    assert.ok(ids.includes(presetId), `Preset company ${presetId} missing from 21-company list`);
  }

  assert.equal(Object.keys(COMPANY_ONEPAGE_DATA).length, 21);
  assert.equal(getCompanyOnePage('nonexistent_co'), null);

  const FINANCIAL_IDS = new Set(['cmb', 'abc', 'pingan']);

  for (const id of ids) {
    const rec = getCompanyOnePage(id);
    assert.ok(rec, `Missing OnePage record for ${id}`);
    assert.equal(rec.companyId, id);
    assert.ok(rec.allTimeReturnYi > 0, `${id} allTimeReturnYi must be > 0`);
    assert.ok(rec.allTimeBuybackYi >= 0, `${id} allTimeBuybackYi must be >= 0`);
    assert.ok(rec.allTimeFinancingYi > 0, `${id} allTimeFinancingYi must be > 0`);
    assert.ok(rec.returnToFinancing > 0, `${id} returnToFinancing must be > 0`);
    assert.ok(rec.mixYear === 2024 || rec.mixYear === 2025, `${id} mixYear must be 2024 or 2025`);

    // revenueMix: 2-3 items, concise names, sum to 100 (±0.2)
    assert.ok(
      rec.revenueMix.length >= 2 && rec.revenueMix.length <= 3,
      `${id} revenueMix must have 2-3 items, got ${rec.revenueMix.length}`
    );
    for (const item of rec.revenueMix) {
      assert.ok(item.name.length > 0 && item.name.length <= 6, `${id} mix name "${item.name}" out of bounds`);
      assert.ok(item.pct > 0 && item.pct <= 100, `${id} mix pct ${item.pct} out of bounds`);
    }
    const mixSum = rec.revenueMix.reduce((acc, item) => acc + item.pct, 0);
    assert.ok(
      Math.abs(mixSum - 100) <= 0.2,
      `${id} revenueMix sum (${mixSum.toFixed(1)}) must be 100 (±0.2)`
    );

    // fiveYear: strictly [2021, 2022, 2023, 2024, 2025]
    assert.equal(rec.fiveYear.length, 5, `${id} fiveYear must have 5 rows`);
    assert.deepEqual(
      rec.fiveYear.map((row) => row.year),
      [2021, 2022, 2023, 2024, 2025],
      `${id} fiveYear must be ascending 2021-2025`
    );

    const expectedFin = FINANCIAL_IDS.has(id);
    assert.equal(rec.isFinancial, expectedFin, `${id} isFinancial mismatch`);

    for (const row of rec.fiveYear) {
      assert.ok(Number.isFinite(row.revenueYi) && row.revenueYi > 0, `${id} ${row.year} invalid revenueYi`);
      assert.ok(Number.isFinite(row.netProfitYi), `${id} ${row.year} invalid netProfitYi`);
      assert.ok(Number.isFinite(row.returnYi) && row.returnYi >= 0, `${id} ${row.year} invalid returnYi`);
      if (expectedFin) {
        assert.equal(row.fcfYi, null, `${id} ${row.year} financial stock fcfYi must be null`);
      } else {
        assert.equal(typeof row.fcfYi, 'number', `${id} ${row.year} non-financial fcfYi must be number`);
        assert.ok(Number.isFinite(row.fcfYi), `${id} ${row.year} non-financial fcfYi must be finite`);
      }
    }
  }
});

test('formatOwnerOutputLine produces business-specific single-line copy for all 428 extended companies', () => {
  const { buildComputedCompanyFromApi, formatOwnerOutputLine } = mods.calculator;
  const datasetPath = path.join(ROOT_DIR, 'backend', 'data', 'factory_sheet_4plus.json');
  const dataset = JSON.parse(fs.readFileSync(datasetPath, 'utf8'));
  const extCompanies = dataset.companies;
  assert.equal(extCompanies.length, 428, 'Expected 428 extended companies in factory_sheet_4plus.json');

  for (const raw of extCompanies) {
    assert.ok(raw.physicalJson && raw.physicalJson.verb, `${raw.id} missing physicalJson.verb`);
    const comp = buildComputedCompanyFromApi(raw.id, 1000, undefined, raw);
    const line = formatOwnerOutputLine(comp);
    assert.ok(!line.startsWith('为你'), `${raw.id} must not start with 为你: "${line}"`);
    assert.ok(!line.includes('份公司权益') && !line.includes('发放贷款') && !line.includes('主业1'), `${raw.id} leaked bogus placeholder copy: "${line}"`);
    assert.ok(line.startsWith(raw.physicalJson.verb), `${raw.id} expected verb ${raw.physicalJson.verb}, got "${line}"`);
    if (raw.physicalJson.product) {
      assert.ok(line.endsWith(raw.physicalJson.product), `${raw.id} expected product ${raw.physicalJson.product}, got "${line}"`);
    }
    assert.ok(line.length >= 4 && line.length <= 16, `${raw.id} (${raw.name}) copy too long (${line.length}): "${line}"`);
    if (raw.id === 'sh600809') {
      assert.ok(line.startsWith('售出 ') && line.endsWith('汾酒'), `sh600809 expected 售出 ...汾酒, got "${line}"`);
    } else if (raw.id === 'sz002415') {
      assert.ok(line.startsWith('交付 ') && line.endsWith('安防设备'), `sz002415 expected 交付 ...安防设备, got "${line}"`);
    } else if (raw.id === 'sh603288') {
      assert.ok(line.startsWith('售出 ') && line.endsWith('酱油'), `sh603288 expected 售出 ...酱油, got "${line}"`);
    } else if (raw.id === 'sh601336') {
      assert.ok(line.startsWith('收保费 '), `sh601336 expected 收保费 ..., got "${line}"`);
    }
  }
});
