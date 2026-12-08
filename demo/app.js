import { COMPANIES, SECONDS_PER_YEAR } from './data.js';
import { renderCollectibleToySVG, renderScenicDioramaSVG, SCENE_META } from './art.js?v=20261209';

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

// 渲染「横贯立体层板展架」实业收藏柜（方案一：去掉方框表格感，公仔直接站在立体层板上，支持拖动排序）
function renderEstateMap(list) {
  const grid = document.getElementById('estateMapViewport');
  grid.className = 'shelf-cabinet';

  const ownedTiers = [];
  for (let i = 0; i < list.length; i += 2) {
    const a = list[i];
    const b = list[i + 1];
    const noA = String(i + 1).padStart(2, '0');
    const noB = String(i + 2).padStart(2, '0');
    ownedTiers.push(`
      <div class="shelf-tier">
        <div class="shelf-row">
          <div class="shelf-spot" draggable="true" data-cubby-id="${a.id}" data-open-sheet="${a.id}">
            ${renderCollectibleToySVG(a.id)}
          </div>
          ${
            b
              ? `<div class="shelf-spot" draggable="true" data-cubby-id="${b.id}" data-open-sheet="${b.id}">${renderCollectibleToySVG(b.id)}</div>`
              : `<div class="shelf-empty-prop"><div class="mystery-box">＋</div><div class="stand-ring"></div></div>`
          }
        </div>
        <div class="shelf-plank">
          <div class="shelf-plank-top"></div>
          <div class="shelf-plank-front">
            <div class="shelf-plaque" data-open-sheet="${a.id}">
              <span class="plaque-code">${a.code}</span>
            </div>
            ${
              b
                ? `<div class="shelf-plaque" data-open-sheet="${b.id}">
                    <span class="plaque-code">${b.code}</span>
                  </div>`
                : `<div class="shelf-plaque dashed">
                    <span class="plaque-code muted">EMPTY</span>
                  </div>`
            }
          </div>
        </div>
      </div>
    `);
  }

  const extraTier = `
    <div class="shelf-tier">
      <div class="shelf-row">
        <div class="shelf-empty-prop" title="空置展格">
          <div class="mystery-box">＋</div>
          <div class="stand-ring"></div>
        </div>
        <div class="shelf-empty-prop" title="待解锁槽位">
          <div class="mystery-box locked">🔒</div>
          <div class="stand-ring"></div>
        </div>
      </div>
      <div class="shelf-plank">
        <div class="shelf-plank-top"></div>
        <div class="shelf-plank-front">
          <div class="shelf-plaque dashed">
            <span class="plaque-code muted">EMPTY</span>
          </div>
          <div class="shelf-plaque dashed">
            <span class="plaque-code muted">LOCKED</span>
          </div>
        </div>
      </div>
    </div>
  `;

  grid.innerHTML = ownedTiers.join('') + extraTier;

  // 绑定拖动换位交互（仅已入藏公仔支持拖动）
  grid.querySelectorAll('.shelf-spot[draggable="true"]').forEach((el) => {
    el.addEventListener('dragstart', (e) => {
      state.draggedId = el.dataset.cubbyId;
      el.classList.add('dragging');
      e.dataTransfer.effectAllowed = 'move';
      e.dataTransfer.setData('text/plain', state.draggedId);
    });

    el.addEventListener('dragend', () => {
      state.draggedId = null;
      grid.querySelectorAll('.shelf-spot').forEach((c) => c.classList.remove('dragging', 'drag-over'));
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
  const wineries = list.filter((c) => c.physical.type.startsWith('wine')).length;
  const banks = list.filter((c) => c.physical.type === 'bank').length;
  const tech = list.filter((c) => c.physical.type === 'appliance').length;

  document.getElementById('heroDividend').textContent = fmtExact(totalDiv);
  document.getElementById('heroMonthly').textContent = `平均每月自动入账 ${fmtExact(totalDiv / 12)}`;
  document.getElementById('heroWineries').textContent = `${wineries} 座`;
  document.getElementById('heroBanks').textContent = `${banks} 家`;
  document.getElementById('heroTech').textContent = `${tech} 家`;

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
          <div class="sub-thumb">${renderCollectibleToySVG(c.id)}</div>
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

    <!-- 3D 视差实景微缩风物舞台 -->
    <div class="diorama-3d-card">
      <div class="diorama-stage scenic-stage" id="tiltStage">
        <div class="scenic-viewport">
          ${renderScenicDioramaSVG(c.id)}
          <div class="scenic-location-badge">📍 ${SCENE_META[c.id].location}</div>
        </div>
        <div class="scenic-footer-bar">
          <div class="stage-output-pill">
            ${Math.round(c.physicalVal).toLocaleString()} ${c.physical.unitName}
          </div>
          <div class="stage-sub-note">${c.physical.secondaryText(c.physicalVal, c.ratio)}</div>
        </div>
      </div>
    </div>

    <!-- 老板视角三联胶囊（去专业术语） -->
    <div class="equity-pills-grid">
      <div class="eq-pill-card" title="精确持股比例：${(c.ratio * 100).toFixed(7)}%">
        <small>每赚 1 亿归你</small>
        <strong>¥${c.per100M.toFixed(1)}</strong>
      </div>
      <div class="eq-pill-card">
        <small>为你全力开工</small>
        <strong>${c.exclusiveSeconds.toFixed(1)} 秒/年</strong>
      </div>
      <div class="eq-pill-card">
        <small>今年上缴现金</small>
        <strong>${fmtExact(c.dividend)}</strong>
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
        <span class="shelf-card-title">假如再多买一点这家公司</span>
        <span class="shelf-card-count">持有 ${c.shares.toLocaleString()} 股 · 年落袋 ${fmtExact(c.dividend)}</span>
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

    <!-- 极简老板账本 -->
    <div class="shelf-card">
      <div class="shelf-card-head">
        <span class="shelf-card-title">这门生意今年干得咋样</span>
        <span class="section-meta">经营账本</span>
      </div>
      <div class="funnel-row">
        <div class="funnel-meta"><span>今年帮咱卖出</span><strong>${fmtExact(c.revenue)}</strong></div>
        <div class="funnel-track"><div class="funnel-fill fill-rev" style="width:${(c.revenue / maxBar) * 100}%"></div></div>
      </div>
      <div class="funnel-row">
        <div class="funnel-meta"><span>扣完开销净赚</span><strong>${fmtExact(c.netProfit)}</strong></div>
        <div class="funnel-track"><div class="funnel-fill fill-prof" style="width:${(c.netProfit / maxBar) * 100}%"></div></div>
      </div>
      <div class="funnel-row">
        <div class="funnel-meta"><span>直接打进你口袋</span><strong style="color:var(--blue)">${fmtExact(c.dividend)}</strong></div>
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
  document.getElementById('treasuryTotalText').textContent = `旗下企业今年预计上缴 ${fmtExact(total)}`;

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

// 渲染 Tab 3：年度实业总结
function renderReport(list) {
  const totalDiv = list.reduce((s, c) => s + c.dividend, 0);
  const wineries = list.filter((c) => c.physical.type.startsWith('wine')).length;
  const banks = list.filter((c) => c.physical.type === 'bank').length;
  const tech = list.filter((c) => c.physical.type === 'appliance').length;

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
          <div style="font-size:11px;color:var(--ink-tertiary);">每赚1亿归你 ¥${c.per100M.toFixed(1)}</div>
        </div>
      </div>
    `
    )
    .join('');

  document.getElementById('replayCard').innerHTML = `
    <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px;">
      <div>
        <div class="replay-kicker">CASH COW · 2025 ANNUAL SUMMARY</div>
        <h2 class="replay-title" style="margin-bottom:0;">2025 年度实业来信</h2>
      </div>
      <img src="./assets/cash-cow-emblem.png" alt="CASH COW" style="width:58px;height:58px;" />
    </div>
    <p class="replay-p">
      这一年里，无论市场先生在外面怎么喊价，你名下的 <strong>${wineries} 座酒厂、${banks} 家银行、${tech} 家家电科技企业</strong> 都在踏踏实实为你运转，今年一共为你带来 <strong>${fmtExact(totalDiv)}</strong> 真金白银。
    </p>
    <div class="replay-list">${rows}</div>
    <p class="replay-p" style="margin-bottom:10px;font-size:13px;color:var(--ink-tertiary);">
      买股票，就是买公司。新的一年继续安心持有好生意，享受源源不断的现金流。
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
