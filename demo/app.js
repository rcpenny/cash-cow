import { COMPANIES, SECONDS_PER_YEAR } from './data.js';

const DEFAULT_IDS = ['moutai', 'wuliangye', 'cmb', 'midea'];

const state = {
  order: [...DEFAULT_IDS],
  holdings: {
    moutai: COMPANIES.moutai.defaultShares,
    wuliangye: COMPANIES.wuliangye.defaultShares,
    cmb: COMPANIES.cmb.defaultShares,
    midea: COMPANIES.midea.defaultShares,
  },
  noiseFiltered: true,
  activeView: 'home',
  homeMode: 'map',
  openSheetId: null,
  signedChecks: new Set(),
  draggedId: null,
};

const fmtExact = (v) => `¥${Math.round(v).toLocaleString('zh-CN')}`;
const fmtWan = (v) => (v >= 10000 ? `¥${(v / 10000).toFixed(1)}万` : fmtExact(v));

function computeCompany(id) {
  const c = COMPANIES[id];
  const shares = state.holdings[id] || 0;
  const ratio = shares / c.totalShares;
  return {
    ...c,
    shares,
    ratio,
    per100M: ratio * 1e8,
    revenue: c.revenue * ratio,
    netProfit: c.netProfit * ratio,
    dividend: c.totalDividend * ratio,
    exclusiveSeconds: SECONDS_PER_YEAR * ratio,
    physicalVal: c.physical.totalOutput * ratio,
  };
}

function getList() {
  return state.order.map(computeCompany);
}

// 对齐 CASH COW 品牌画风：粗黑手绘描边 + 美式复古红/钴蓝/钞票绿平面插画
function render3DMiniatureSVG(id) {
  if (id === 'moutai') {
    return `
      <svg viewBox="0 0 220 180" fill="none" xmlns="http://www.w3.org/2000/svg">
        <rect x="26" y="144" width="168" height="8" rx="4" fill="#DC2E24" stroke="#18181B" stroke-width="3"/>
        <path d="M44 144 V78 L110 46 L176 78 V144 Z" fill="#FFFFFF" stroke="#18181B" stroke-width="3.5" stroke-linejoin="round"/>
        <path d="M32 82 L110 38 L188 82 L176 90 L110 52 L44 90 Z" fill="#1B4B84" stroke="#18181B" stroke-width="3" stroke-linejoin="round"/>
        <path d="M32 76 L110 32 L188 76 L176 84 L110 46 L44 84 Z" fill="#DC2E24" stroke="#18181B" stroke-width="3.5" stroke-linejoin="round"/>
        <rect x="64" y="96" width="22" height="48" rx="5" fill="#FAF7F0" stroke="#18181B" stroke-width="3"/>
        <rect x="64" y="106" width="22" height="12" fill="#DC2E24" stroke="#18181B" stroke-width="2.5"/>
        <rect x="70" y="88" width="10" height="8" rx="2" fill="#DC2E24" stroke="#18181B" stroke-width="2.5"/>
        <rect x="94" y="102" width="20" height="42" rx="5" fill="#FAF7F0" stroke="#18181B" stroke-width="3"/>
        <rect x="94" y="111" width="20" height="11" fill="#DC2E24" stroke="#18181B" stroke-width="2.5"/>
        <rect x="99" y="94" width="10" height="8" rx="2" fill="#DC2E24" stroke="#18181B" stroke-width="2.5"/>
        <rect x="130" y="106" width="32" height="38" rx="8" fill="#E8F5E9" stroke="#18181B" stroke-width="3"/>
        <rect x="136" y="92" width="14" height="20" rx="2" transform="rotate(-10 136 92)" fill="#4CAF50" stroke="#18181B" stroke-width="2.5"/>
        <rect x="145" y="90" width="14" height="20" rx="2" transform="rotate(12 145 90)" fill="#66BB6A" stroke="#18181B" stroke-width="2.5"/>
      </svg>
    `;
  }

  if (id === 'wuliangye') {
    return `
      <svg viewBox="0 0 220 180" fill="none" xmlns="http://www.w3.org/2000/svg">
        <rect x="26" y="144" width="168" height="8" rx="4" fill="#DC2E24" stroke="#18181B" stroke-width="3"/>
        <rect x="52" y="84" width="116" height="60" rx="4" fill="#FFFFFF" stroke="#18181B" stroke-width="3.5"/>
        <path d="M36 86 L110 54 L184 86 Z" fill="#F59E0B" stroke="#18181B" stroke-width="3.5" stroke-linejoin="round"/>
        <path d="M58 58 L110 28 L162 58 Z" fill="#DC2E24" stroke="#18181B" stroke-width="3.5" stroke-linejoin="round"/>
        <circle cx="110" cy="24" r="6" fill="#FBBF24" stroke="#18181B" stroke-width="3"/>
        <rect x="70" y="98" width="22" height="46" rx="6" fill="#E0F2FE" stroke="#18181B" stroke-width="3"/>
        <rect x="70" y="118" width="22" height="14" fill="#DC2E24" stroke="#18181B" stroke-width="2.5"/>
        <rect x="76" y="90" width="10" height="8" rx="2" fill="#F59E0B" stroke="#18181B" stroke-width="2.5"/>
        <ellipse cx="132" cy="126" rx="22" ry="18" fill="#FEF3C7" stroke="#18181B" stroke-width="3"/>
        <rect x="122" y="96" width="14" height="18" rx="2" transform="rotate(-8 122 96)" fill="#4CAF50" stroke="#18181B" stroke-width="2.5"/>
        <rect x="131" y="94" width="14" height="18" rx="2" transform="rotate(10 131 94)" fill="#66BB6A" stroke="#18181B" stroke-width="2.5"/>
      </svg>
    `;
  }

  if (id === 'cmb') {
    return `
      <svg viewBox="0 0 220 180" fill="none" xmlns="http://www.w3.org/2000/svg">
        <rect x="26" y="144" width="168" height="8" rx="4" fill="#DC2E24" stroke="#18181B" stroke-width="3"/>
        <rect x="50" y="56" width="120" height="88" rx="6" fill="#FFFFFF" stroke="#18181B" stroke-width="3.5"/>
        <path d="M38 60 L110 24 L182 60 Z" fill="#1B4B84" stroke="#18181B" stroke-width="3.5" stroke-linejoin="round"/>
        <circle cx="110" cy="44" r="7" fill="#DC2E24" stroke="#18181B" stroke-width="2.5"/>
        <rect x="62" y="66" width="14" height="78" fill="#F4F4F5" stroke="#18181B" stroke-width="3"/>
        <rect x="144" y="66" width="14" height="78" fill="#F4F4F5" stroke="#18181B" stroke-width="3"/>
        <rect x="86" y="84" width="48" height="60" rx="8" fill="#FEF3C7" stroke="#18181B" stroke-width="3"/>
        <circle cx="110" cy="112" r="14" fill="#FFFFFF" stroke="#18181B" stroke-width="3"/>
        <rect x="98" y="68" width="14" height="18" rx="2" transform="rotate(-12 98 68)" fill="#4CAF50" stroke="#18181B" stroke-width="2.5"/>
        <rect x="110" y="66" width="14" height="18" rx="2" transform="rotate(10 110 66)" fill="#66BB6A" stroke="#18181B" stroke-width="2.5"/>
      </svg>
    `;
  }

  return `
    <svg viewBox="0 0 220 180" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect x="26" y="144" width="168" height="8" rx="4" fill="#DC2E24" stroke="#18181B" stroke-width="3"/>
      <path d="M40 144 V72 L78 52 V72 L116 52 V72 L154 52 V72 H180 V144 Z" fill="#FFFFFF" stroke="#18181B" stroke-width="3.5" stroke-linejoin="round"/>
      <rect x="40" y="72" width="140" height="16" fill="#1B4B84" stroke="#18181B" stroke-width="3"/>
      <rect x="56" y="98" width="66" height="46" rx="8" fill="#F8FAFC" stroke="#18181B" stroke-width="3.2"/>
      <g transform="translate(82,121)">
        <circle cx="0" cy="0" r="15" fill="#E0F2FE" stroke="#18181B" stroke-width="2.8"/>
        <path d="M-9,0 L9,0 M0,-9 L0,9" stroke="#1B4B84" stroke-width="3" stroke-linecap="round">
          <animateTransform attributeName="transform" type="rotate" from="0 0 0" to="360 0 0" dur="2.6s" repeatCount="indefinite"/>
        </path>
      </g>
      <line x1="106" y1="108" x2="114" y2="108" stroke="#18181B" stroke-width="2.5" stroke-linecap="round"/>
      <line x1="106" y1="116" x2="114" y2="116" stroke="#18181B" stroke-width="2.5" stroke-linecap="round"/>
      <line x1="106" y1="124" x2="114" y2="124" stroke="#18181B" stroke-width="2.5" stroke-linecap="round"/>
      <rect x="134" y="108" width="32" height="36" rx="6" fill="#E8F5E9" stroke="#18181B" stroke-width="3"/>
      <rect x="140" y="94" width="14" height="18" rx="2" transform="rotate(-10 140 94)" fill="#4CAF50" stroke="#18181B" stroke-width="2.5"/>
      <rect x="150" y="92" width="14" height="18" rx="2" transform="rotate(10 150 92)" fill="#66BB6A" stroke="#18181B" stroke-width="2.5"/>
    </svg>
  `;
}

// 渲染极简「实业收藏柜」（默认 4 个免费槽位，只保留 NO.、Ticker、Icon、名字，支持拖动排序）
function renderEstateMap(list) {
  const grid = document.getElementById('estateMapViewport');

  const ownedHTML = list
    .map((c, idx) => {
      const no = String(idx + 1).padStart(2, '0');
      return `
        <div class="cubby" draggable="true" data-cubby-id="${c.id}" data-open-sheet="${c.id}">
          <div class="cubby-head">
            <span class="cubby-no">NO.${no}</span>
            <span class="cubby-ticker">${c.code}</span>
          </div>
          <div class="cubby-figure">
            ${render3DMiniatureSVG(c.id)}
          </div>
          <div class="cubby-pedestal">
            <div class="cubby-name">${c.name}</div>
          </div>
        </div>
      `;
    })
    .join('');

  const extraSlotsHTML = `
    <div class="cubby empty" title="空置展格">
      <div class="cubby-head">
        <span class="cubby-no">NO.05</span>
        <span class="cubby-ticker">EMPTY</span>
      </div>
      <div class="cubby-empty-slot">
        <div class="cubby-plus">＋</div>
      </div>
      <div class="cubby-pedestal" style="background:transparent;border-style:dashed;">
        <div class="cubby-name" style="color:var(--ink-tertiary);font-weight:600;">空置展格</div>
      </div>
    </div>
    <div class="cubby empty" title="待解锁槽位">
      <div class="cubby-head">
        <span class="cubby-no">NO.06</span>
        <span class="cubby-ticker">LOCKED</span>
      </div>
      <div class="cubby-empty-slot">
        <div class="cubby-plus">🔒</div>
      </div>
      <div class="cubby-pedestal" style="background:transparent;border-style:dashed;">
        <div class="cubby-name" style="color:var(--ink-tertiary);font-weight:600;">待解锁</div>
      </div>
    </div>
  `;

  grid.innerHTML = ownedHTML + extraSlotsHTML;

  // 绑定拖动换位交互（仅已入藏展格支持拖动）
  grid.querySelectorAll('.cubby[draggable="true"]').forEach((el) => {
    el.addEventListener('dragstart', (e) => {
      state.draggedId = el.dataset.cubbyId;
      el.classList.add('dragging');
      e.dataTransfer.effectAllowed = 'move';
      e.dataTransfer.setData('text/plain', state.draggedId);
    });

    el.addEventListener('dragend', () => {
      state.draggedId = null;
      grid.querySelectorAll('.cubby').forEach((c) => c.classList.remove('dragging', 'drag-over'));
    });

    el.addEventListener('dragover', (e) => {
      e.preventDefault();
      if (state.draggedId && state.draggedId !== el.dataset.cubbyId) {
        el.classList.add('drag-over');
      }
    });

    el.addEventListener('dragleave', () => {
      el.classList.remove('drag-over');
    });

    el.addEventListener('drop', (e) => {
      e.preventDefault();
      el.classList.remove('drag-over');
      const fromId = state.draggedId || e.dataTransfer.getData('text/plain');
      const toId = el.dataset.cubbyId;
      if (!fromId || !toId || fromId === toId) return;

      const fromIdx = state.order.indexOf(fromId);
      const toIdx = state.order.indexOf(toId);
      if (fromIdx === -1 || toIdx === -1) return;

      // 交换或移动槽位顺序
      const next = [...state.order];
      const [moved] = next.splice(fromIdx, 1);
      next.splice(toIdx, 0, moved);
      state.order = next;
      renderAll();
    });
  });
}

// 渲染首页 Hero 与实业卡片列表
function renderHome(list) {
  const totalDiv = list.reduce((s, c) => s + c.dividend, 0);
  const totalRev = list.reduce((s, c) => s + c.revenue, 0);
  const totalProfit = list.reduce((s, c) => s + c.netProfit, 0);
  const totalSec = list.reduce((s, c) => s + c.exclusiveSeconds, 0);

  document.getElementById('heroDividend').textContent = fmtExact(totalDiv);
  document.getElementById('heroMonthly').textContent = `月均被动现金流 ${fmtExact(totalDiv / 12)}`;
  document.getElementById('heroRevenue').textContent = fmtWan(totalRev);
  document.getElementById('heroProfit').textContent = fmtWan(totalProfit);
  document.getElementById('heroSeconds').textContent = `${totalSec.toFixed(1)}秒`;

  renderEstateMap(list);
  document.getElementById('estateMapCard').classList.toggle('hidden', state.homeMode !== 'map');
  document.getElementById('subsidiaryList').classList.toggle('hidden', state.homeMode !== 'list');
  document.getElementById('modeMapBtn').classList.toggle('active', state.homeMode === 'map');
  document.getElementById('modeListBtn').classList.toggle('active', state.homeMode === 'list');

  const listEl = document.getElementById('subsidiaryList');
  listEl.innerHTML = list
    .map((c) => {
      const outputText =
        c.physical.type === 'bank'
          ? `放贷 ${Math.round(c.physicalVal).toLocaleString()} 万 · 吸储 ${Math.round(c.physical.depositsTotal * c.ratio).toLocaleString()} 万`
          : `今年产出约 ${Math.round(c.physicalVal).toLocaleString()} ${c.physical.unitName}`;

      return `
        <article class="sub-card" data-open-sheet="${c.id}">
          <div class="sub-thumb">${render3DMiniatureSVG(c.id)}</div>
          <div class="sub-info">
            <div class="sub-head-row">
              <span class="sub-alias">${c.alias}</span>
              <span class="sub-div">${fmtExact(c.dividend)}</span>
            </div>
            <div class="sub-output-line">${outputText}</div>
            <div class="sub-meta-row">
              <span class="equity-chip">每赚1亿归你 ¥${c.per100M.toFixed(1)}</span>
              <span>${c.name} · ${c.shares.toLocaleString()}股 ›</span>
            </div>
          </div>
        </article>
      `;
    })
    .join('');
}

// 渲染实体库存陈列架（干净通透苹果风）
function buildCleanInventoryHTML(c) {
  const count = Math.max(1, Math.round(c.physicalVal));

  if (c.physical.type === 'wine-moutai' || c.physical.type === 'wine-wly') {
    const cls = c.physical.type === 'wine-moutai' ? 'moutai' : 'wly';
    const shown = Math.min(count, 42);
    const perRow = 14;
    const rows = [];
    for (let i = 0; i < shown; i += perRow) {
      const bottles = Array.from({ length: Math.min(perRow, shown - i) })
        .map(() => `<div class="bottle-3d ${cls}" title="${c.physical.unitName}"></div>`)
        .join('');
      const isLast = i + perRow >= shown && count > shown;
      rows.push(
        `<div class="rack-row">${bottles}${isLast ? `<span class="rack-more">+${count - shown} 瓶</span>` : ''}</div>`
      );
    }
    return `<div class="clean-rack">${rows.join('')}</div>`;
  }

  if (c.physical.type === 'appliance') {
    const shown = Math.min(count, 18);
    const tiles = Array.from({ length: shown })
      .map(
        () => `
        <div class="ac-tile" title="美的空调成品">
          <div class="ac-fan-clean"></div>
          <div class="ac-vents"></div>
        </div>
      `
      )
      .join('');
    return `
      <div class="clean-rack">
        <div class="ac-grid-clean">${tiles}</div>
        ${count > shown ? `<div style="margin-top:8px;text-align:center;"><span class="rack-more">+ 另有 ${count - shown} 台成品已发往全球</span></div>` : ''}
      </div>
    `;
  }

  // bank
  const deposits = Math.round(c.physical.depositsTotal * c.ratio);
  const loans = Math.round(c.physicalVal);
  return `
    <div class="clean-rack">
      <div class="bank-clean-flow">
        <div class="bank-box">
          <small>归属吸收存款</small>
          <strong>¥${deposits.toLocaleString()}万</strong>
        </div>
        <div class="bank-dots"><span></span><span></span><span></span></div>
        <div class="bank-box">
          <small>归属发放贷款</small>
          <strong>¥${loans.toLocaleString()}万</strong>
        </div>
      </div>
    </div>
  `;
}

// 渲染沉浸式「逛厂房」Sheet
function renderFactorySheet() {
  const sheet = document.getElementById('factorySheet');
  if (!state.openSheetId) {
    sheet.classList.add('hidden');
    return;
  }

  const c = computeCompany(state.openSheetId);
  const maxBar = Math.max(c.revenue, c.netProfit, c.dividend, 1);
  const maxSlider = Math.max(c.defaultShares * 3, c.shares + c.stepShares * 5);

  sheet.classList.remove('hidden');
  document.getElementById('sheetContent').innerHTML = `
    <div class="sheet-header">
      <div>
        <h3 class="sheet-title">${c.alias}</h3>
        <div class="sheet-sub">${c.name} · ${c.code} · ${c.sector}</div>
      </div>
      <button class="sheet-close-btn" id="sheetCloseBtn" aria-label="关闭">✕</button>
    </div>

    <!-- 3D 视差微缩厂房舞台 -->
    <div class="diorama-3d-card">
      <div class="diorama-stage" id="tiltStage">
        ${render3DMiniatureSVG(c.id)}
        <div class="stage-output-pill">
          ${Math.round(c.physicalVal).toLocaleString()} ${c.physical.unitName}
        </div>
        <div class="stage-sub-note">${c.physical.secondaryText(c.physicalVal, c.ratio)}</div>
      </div>
    </div>

    <!-- 股权三联胶囊（无 0.0000%） -->
    <div class="equity-pills-grid">
      <div class="eq-pill-card" title="精确持股比例：${(c.ratio * 100).toFixed(7)}%">
        <small>每赚 1 亿归你</small>
        <strong>¥${c.per100M.toFixed(1)}</strong>
      </div>
      <div class="eq-pill-card">
        <small>权益份额</small>
        <strong>${c.per100M.toFixed(1)} / 亿</strong>
      </div>
      <div class="eq-pill-card">
        <small>专属为你运转</small>
        <strong>${c.exclusiveSeconds.toFixed(1)} 秒/年</strong>
      </div>
    </div>

    <!-- 实体库存陈列架 -->
    <div class="shelf-card">
      <div class="shelf-card-head">
        <span class="shelf-card-title">${c.physical.warehouseTitle}</span>
        <span class="shelf-card-count">${Math.round(c.physicalVal).toLocaleString()} ${c.physical.shortUnit}</span>
      </div>
      ${buildCleanInventoryHTML(c)}
    </div>

    <!-- 实时调仓滑块 -->
    <div class="slider-card">
      <div class="slider-head">
        <span class="shelf-card-title">模拟增减持股</span>
        <span class="shelf-card-count">${c.shares.toLocaleString()} 股 → 分红 ${fmtExact(c.dividend)}/年</span>
      </div>
      <input
        class="apple-range"
        type="range"
        min="${c.stepShares}"
        max="${maxSlider}"
        step="${c.stepShares}"
        value="${c.shares}"
        id="shareSlider"
      />
    </div>

    <!-- 极简现金流漏斗 -->
    <div class="shelf-card">
      <div class="shelf-card-head">
        <span class="shelf-card-title">现金流漏斗（2025 年报）</span>
        <span class="section-meta">钱从哪来</span>
      </div>
      <div class="funnel-row">
        <div class="funnel-meta"><span>归属营收</span><strong>${fmtExact(c.revenue)}</strong></div>
        <div class="funnel-track"><div class="funnel-fill fill-rev" style="width:${(c.revenue / maxBar) * 100}%"></div></div>
      </div>
      <div class="funnel-row">
        <div class="funnel-meta"><span>归属净利润</span><strong>${fmtExact(c.netProfit)}</strong></div>
        <div class="funnel-track"><div class="funnel-fill fill-prof" style="width:${(c.netProfit / maxBar) * 100}%"></div></div>
      </div>
      <div class="funnel-row">
        <div class="funnel-meta"><span>年度现金分红（含税）</span><strong style="color:var(--blue)">${fmtExact(c.dividend)}</strong></div>
        <div class="funnel-track"><div class="funnel-fill fill-div" style="width:${(c.dividend / maxBar) * 100}%"></div></div>
      </div>
      <div class="callout-box ${c.dividendWarning ? 'warn' : ''}">
        ${c.dividendWarning ? '⚠️ ' : '✓ '}${c.dividendNote}
      </div>
    </div>
  `;

  // 绑定 3D 鼠标微倾视差
  const tiltStage = document.getElementById('tiltStage');
  tiltStage.addEventListener('mousemove', (e) => {
    const rect = tiltStage.getBoundingClientRect();
    const rx = ((e.clientY - rect.top) / rect.height - 0.5) * -10;
    const ry = ((e.clientX - rect.left) / rect.width - 0.5) * 12;
    tiltStage.style.transform = `rotateX(${rx}deg) rotateY(${ry}deg)`;
  });
  tiltStage.addEventListener('mouseleave', () => {
    tiltStage.style.transform = 'rotateX(0deg) rotateY(0deg)';
  });

  // 绑定滑块实时重算
  document.getElementById('shareSlider').addEventListener('input', (e) => {
    state.holdings[c.id] = Number(e.target.value);
    renderAll();
  });

  document.getElementById('sheetCloseBtn').addEventListener('click', () => {
    state.openSheetId = null;
    renderFactorySheet();
  });
}

// 渲染 Tab 2：收息财政部
function renderTreasury(list) {
  const checks = [];
  list.forEach((c) => {
    c.payoutMonths.forEach((p, idx) => {
      checks.push({
        id: `${c.id}-${idx}`,
        month: p.month,
        alias: c.alias,
        name: c.name,
        label: p.label,
        amount: c.dividend * p.ratio,
      });
    });
  });

  const total = checks.reduce((s, ch) => s + ch.amount, 0);
  const signed = checks
    .filter((ch) => state.signedChecks.has(ch.id))
    .reduce((s, ch) => s + ch.amount, 0);
  const pct = total > 0 ? Math.round((signed / total) * 100) : 0;

  document.getElementById('treasuryPct').textContent = `${pct}%`;
  document.getElementById('treasurySignedText').textContent = fmtExact(signed);
  document.getElementById('treasuryTotalText').textContent = `全年预计上缴 ${fmtExact(total)}`;

  const circumference = 213.6;
  document.getElementById('treasuryRing').style.strokeDashoffset =
    circumference * (1 - pct / 100);

  document.getElementById('checkList').innerHTML = checks
    .map((ch) => {
      const isSigned = state.signedChecks.has(ch.id);
      return `
        <div class="pass-card ${isSigned ? 'signed' : ''}">
          <div>
            <span class="pass-month">预计 ${ch.month} · ${ch.label}</span>
            <div class="pass-title">${ch.alias}（${ch.name}）</div>
            <div class="pass-amount">${fmtExact(ch.amount)}</div>
          </div>
          <button class="sign-btn ${isSigned ? 'signed' : ''}" data-sign="${ch.id}">
            ${isSigned ? '✓ 已签收' : '签收'}
          </button>
        </div>
      `;
    })
    .join('');
}

// 渲染 Tab 3：年度经营报告
function renderReport(list) {
  const totalDiv = list.reduce((s, c) => s + c.dividend, 0);
  const totalRev = list.reduce((s, c) => s + c.revenue, 0);
  const totalSec = list.reduce((s, c) => s + c.exclusiveSeconds, 0);
  const totalWorkforce = list.reduce((s, c) => s + COMPANIES[c.id].employees, 0);

  const rows = list
    .map(
      (c) => `
      <div class="replay-row">
        <div>
          <strong>${c.alias}</strong>
          <div style="font-size:12px;color:var(--ink-tertiary);margin-top:2px;">
            ${Math.round(c.physicalVal).toLocaleString()} ${c.physical.unitName}
          </div>
        </div>
        <div style="text-align:right;">
          <strong>${fmtExact(c.dividend)}</strong>
          <div style="font-size:11px;color:var(--ink-tertiary);">每亿归你 ¥${c.per100M.toFixed(1)}</div>
        </div>
      </div>
    `
    )
    .join('');

  document.getElementById('replayCard').innerHTML = `
    <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px;">
      <div>
        <div class="replay-kicker">CASH COW · 2025 ANNUAL SUMMARY</div>
        <h2 class="replay-title" style="margin-bottom:0;">致董事长年度经营报告</h2>
      </div>
      <img src="./assets/cash-cow-emblem.jpg" alt="CASH COW" style="width:58px;height:58px;border-radius:50%;mix-blend-mode:multiply;" />
    </div>
    <p class="replay-p">
      这一年里，无论市场先生如何报价，你旗下的 <strong>${list.length} 家实业子公司</strong>（背后 ${(totalWorkforce / 10000).toFixed(1)} 万名员工）合计为你专属运转了 <strong>${totalSec.toFixed(1)} 秒</strong>，创造穿透营收 <strong>${fmtWan(totalRev)}</strong>，并向你上缴了 <strong>${fmtExact(totalDiv)}</strong> 现金分红。
    </p>
    <div class="replay-list">${rows}</div>
    <p class="replay-p" style="margin-bottom:10px;font-size:13px;color:var(--ink-tertiary);">
      买股票，就是买公司的一部分。愿新的一年继续安心持有优质现金牛，静待复利生长。
    </p>
    <div class="disclaimer-text" style="padding:10px 0 0;border-top:1px solid var(--hairline);">
      免责声明：数据均来自上市公司公开披露财报，本工具仅用于个人资产记录与可视化展示，与所涉上市公司无任何官方关联或合作。
    </div>
  `;
}

function renderAll() {
  const list = getList();
  renderHome(list);
  renderTreasury(list);
  renderReport(list);
  if (state.openSheetId) renderFactorySheet();
}

function bindEvents() {
  // 底部 TabBar 切换
  document.querySelectorAll('.tab-item').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.activeView = btn.dataset.view;
      document.querySelectorAll('.tab-item').forEach((b) => b.classList.toggle('active', b === btn));
      document.querySelectorAll('.view').forEach((v) => v.classList.toggle('active', v.id === `view-${state.activeView}`));
      document.getElementById('phoneScroll').scrollTop = 0;
    });
  });

  // 屏蔽市场噪音开关
  const noisePill = document.getElementById('noisePill');
  noisePill.addEventListener('click', () => {
    state.noiseFiltered = !state.noiseFiltered;
    noisePill.classList.toggle('active', state.noiseFiltered);
    document.getElementById('noisePillText').textContent = state.noiseFiltered
      ? '已屏蔽市场先生'
      : '市场先生报价中';
    document.getElementById('noiseToast').classList.toggle('hidden', state.noiseFiltered);
  });

  // 首页地图槽位 / 清单切换
  document.getElementById('modeMapBtn').addEventListener('click', () => {
    state.homeMode = 'map';
    renderHome(getList());
  });
  document.getElementById('modeListBtn').addEventListener('click', () => {
    state.homeMode = 'list';
    renderHome(getList());
  });

  // 点击打开厂房 Sheet / 签收支票
  document.addEventListener('click', (e) => {
    const openEl = e.target.closest('[data-open-sheet]');
    if (openEl) {
      state.openSheetId = openEl.dataset.openSheet;
      renderFactorySheet();
      return;
    }

    const signEl = e.target.closest('[data-sign]');
    if (signEl) {
      const id = signEl.dataset.sign;
      if (state.signedChecks.has(id)) state.signedChecks.delete(id);
      else state.signedChecks.add(id);
      renderTreasury(getList());
      return;
    }
  });

  // 关闭 Sheet
  document.getElementById('closeSheetArea').addEventListener('click', () => {
    state.openSheetId = null;
    renderFactorySheet();
  });
  document.getElementById('factorySheet').addEventListener('click', (e) => {
    if (e.target.id === 'factorySheet') {
      state.openSheetId = null;
      renderFactorySheet();
    }
  });
}

bindEvents();
renderAll();
