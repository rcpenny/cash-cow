import { COMPANIES, SECONDS_PER_YEAR } from './data.js?v=20261211b';
import { renderCollectibleToySVG, renderScenicDioramaSVG, renderChinaAtlasSVG, SCENE_META } from './art.js?v=20261211';

const DEFAULT_IDS = ['moutai', 'wuliangye', 'cmb', 'midea'];
const ALL_CATALOG_IDS = Object.keys(COMPANIES);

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
  signedBuybacks: new Set(),
  readEvents: new Set(),
  feedFilter: 'all',
  draggedId: null,
  slotsExpanded: false,
  feedbackSent: false,
  catalogCapWarning: false,
  pokedId: null,
  pokeText: '',
  pokeIndex: {},
  freshStampId: null,
  unboxId: null,
  unboxPhase: 'idle',
  justAddedId: null,
};

let pokeHideTimer = null;
let unboxAutoTimer = null;
let justDraggedUntil = 0;

function vibrate(pattern) {
  try {
    if (navigator.vibrate) navigator.vibrate(pattern);
  } catch (_) {}
}

const fmtExact = (v) => `¥${Math.round(v).toLocaleString('zh-CN')}`;
const fmtWan = (v) => (v >= 10000 ? `¥${(v / 10000).toFixed(1)}万` : fmtExact(v));

function computeCompanyWithShares(id, shares) {
  const c = COMPANIES[id];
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

function computeCompany(id) {
  return computeCompanyWithShares(id, state.holdings[id] || 0);
}

function getList() {
  return state.order.map(computeCompany);
}

// 2025 历史封存快照（假设 4 家公司均于 2025 年建仓，不受 2026 年调仓影响）
function getArchived2025List() {
  return DEFAULT_IDS.map((id) => computeCompanyWithShares(id, COMPANIES[id].defaultShares));
}

function getSignedDividend2026(list) {
  let signed = 0;
  list.forEach((c) => {
    c.payoutMonths.forEach((p, idx) => {
      if (state.signedChecks.has(`${c.id}-${idx}`)) {
        signed += c.dividend * p.ratio;
      }
    });
  });
  return signed;
}

// 渲染「横贯立体层板展架」实业收藏柜（方案一：去掉方框表格感，公仔直接站在立体层板上，支持拖动排序）
function renderEstateMap(list) {
  const grid = document.getElementById('estateMapViewport');
  grid.className = 'shelf-cabinet';

  const ownedTiers = [];
  for (let i = 0; i < list.length; i += 2) {
    const a = list[i];
    const b = list[i + 1];
    const renderSpot = (item) => {
      const isPoked = state.pokedId === item.id;
      const isNew = state.justAddedId === item.id;
      return `
        <div class="shelf-spot ${isPoked ? 'is-poked' : ''} ${isNew ? 'just-added' : ''}" draggable="true" data-cubby-id="${item.id}" data-poke-toy="${item.id}">
          ${
            isPoked
              ? `<div class="poke-bubble" data-open-sheet="${item.id}">
                  <span>${state.pokeText}</span>
                  <em class="poke-inspect-link">巡视 ›</em>
                </div>`
              : ''
          }
          ${renderCollectibleToySVG(item.id)}
        </div>
      `;
    };

    ownedTiers.push(`
      <div class="shelf-tier">
        <div class="shelf-row">
          ${renderSpot(a)}
          ${
            b
              ? renderSpot(b)
              : `<div class="shelf-empty-prop" data-open-sheet="__company_catalog__" style="cursor:pointer;"><div class="mystery-box">＋</div><div class="stand-ring"></div></div>`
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
                : `<div class="shelf-plaque dashed" data-open-sheet="__company_catalog__" style="cursor:pointer;">
                    <span class="plaque-code muted">EMPTY</span>
                  </div>`
            }
          </div>
        </div>
      </div>
    `);
  }

  const slotCap = state.slotsExpanded ? 10 : 4;
  const cabinetPlate = document.querySelector('.cabinet-plate');
  if (cabinetPlate) {
    cabinetPlate.textContent = state.slotsExpanded
      ? `CASH COW COLLECTION · ${list.length} / ${slotCap} 已扩容槽位`
      : `CASH COW COLLECTION · ${list.length} / ${slotCap} 免费槽位`;
  }

  const extraTier = `
    <div class="shelf-tier">
      <div class="shelf-row">
        <div class="shelf-empty-prop" data-open-sheet="__company_catalog__" title="打开公司名录添加公司" style="cursor:pointer;">
          <div class="mystery-box">＋</div>
          <div class="stand-ring"></div>
        </div>
        ${
          state.slotsExpanded
            ? `<div class="shelf-empty-prop" data-open-sheet="__company_catalog__" title="打开公司名录添加公司" style="cursor:pointer;">
                <div class="mystery-box">＋</div>
                <div class="stand-ring"></div>
              </div>`
            : `<div class="shelf-empty-prop" data-goto-view="hq" title="前往总部扩容展格" style="cursor:pointer;">
                <div class="mystery-box locked">🔒</div>
                <div class="stand-ring"></div>
              </div>`
        }
      </div>
      <div class="shelf-plank">
        <div class="shelf-plank-top"></div>
        <div class="shelf-plank-front">
          <div class="shelf-plaque dashed" data-open-sheet="__company_catalog__" style="cursor:pointer;">
            <span class="plaque-code muted">EMPTY</span>
          </div>
          ${
            state.slotsExpanded
              ? `<div class="shelf-plaque dashed" data-open-sheet="__company_catalog__" style="cursor:pointer;">
                  <span class="plaque-code muted">EMPTY</span>
                </div>`
              : `<div class="shelf-plaque dashed" data-goto-view="hq" style="cursor:pointer;">
                  <span class="plaque-code muted">LOCKED</span>
                </div>`
          }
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
      justDraggedUntil = Date.now() + 260;
      renderAll();
    });

    // 移动端触屏长按拖拽换位（220ms 长按启动，轻滑不干扰页面滚动）
    let touchTimer = null;
    let touchDragging = false;
    let touchStartX = 0;
    let touchStartY = 0;
    let touchGhost = null;
    let touchTargetId = null;

    const cleanupTouchDrag = () => {
      if (touchTimer) {
        clearTimeout(touchTimer);
        touchTimer = null;
      }
      if (touchGhost) {
        touchGhost.remove();
        touchGhost = null;
      }
      el.classList.remove('dragging');
      grid.querySelectorAll('.shelf-spot').forEach((c) => c.classList.remove('drag-over'));
      touchDragging = false;
      touchTargetId = null;
    };

    el.addEventListener(
      'touchstart',
      (e) => {
        if (e.touches.length !== 1) return;
        const t = e.touches[0];
        touchStartX = t.clientX;
        touchStartY = t.clientY;
        touchTimer = setTimeout(() => {
          touchDragging = true;
          vibrate(14);
          el.classList.add('dragging');
          const img = el.querySelector('.toy-photo, .toy-svg');
          touchGhost = document.createElement('div');
          touchGhost.className = 'touch-drag-ghost';
          if (img) {
            const clone = img.cloneNode(true);
            clone.style.width = '76px';
            clone.style.height = '76px';
            clone.style.objectFit = 'contain';
            touchGhost.appendChild(clone);
          }
          touchGhost.style.left = `${t.clientX}px`;
          touchGhost.style.top = `${t.clientY}px`;
          document.body.appendChild(touchGhost);
        }, 220);
      },
      { passive: true }
    );

    el.addEventListener(
      'touchmove',
      (e) => {
        const t = e.touches[0];
        if (!touchDragging) {
          if (Math.hypot(t.clientX - touchStartX, t.clientY - touchStartY) > 8 && touchTimer) {
            clearTimeout(touchTimer);
            touchTimer = null;
          }
          return;
        }
        e.preventDefault();
        if (touchGhost) {
          touchGhost.style.left = `${t.clientX}px`;
          touchGhost.style.top = `${t.clientY}px`;
        }
        const under = document.elementFromPoint(t.clientX, t.clientY)?.closest('.shelf-spot[data-cubby-id]');
        grid.querySelectorAll('.shelf-spot').forEach((c) => c.classList.remove('drag-over'));
        if (under && under.dataset.cubbyId !== el.dataset.cubbyId) {
          under.classList.add('drag-over');
          touchTargetId = under.dataset.cubbyId;
        } else {
          touchTargetId = null;
        }
      },
      { passive: false }
    );

    el.addEventListener('touchend', () => {
      if (touchDragging) {
        const fromId = el.dataset.cubbyId;
        const toId = touchTargetId;
        cleanupTouchDrag();
        justDraggedUntil = Date.now() + 300;
        if (fromId && toId && fromId !== toId) {
          const fromIdx = state.order.indexOf(fromId);
          const toIdx = state.order.indexOf(toId);
          if (fromIdx !== -1 && toIdx !== -1) {
            const next = [...state.order];
            const [moved] = next.splice(fromIdx, 1);
            next.splice(toIdx, 0, moved);
            state.order = next;
            vibrate(10);
            renderAll();
          }
        }
      } else {
        cleanupTouchDrag();
      }
    });

    el.addEventListener('touchcancel', cleanupTouchDrag);
  });
}

// 渲染首页 Hero 与实业卡片列表
function renderHome(list) {
  const totalDiv = list.reduce((s, c) => s + c.dividend, 0);
  const wineries = list.filter((c) => c.physical.type.startsWith('wine')).length;
  const banks = list.filter((c) => c.physical.type === 'bank').length;
  const others = list.length - wineries - banks;

  document.getElementById('heroDividend').textContent = fmtExact(totalDiv);
  document.getElementById('heroMonthly').textContent = `平均每月自动入账 ${fmtExact(totalDiv / 12)}`;
  document.getElementById('heroWineries').textContent = `${wineries} 座`;
  document.getElementById('heroBanks').textContent = `${banks} 家`;
  const thirdStatLabel = document.getElementById('heroTech')?.previousElementSibling;
  if (thirdStatLabel) {
    thirdStatLabel.textContent = others === 1 && list.some((c) => c.id === 'midea') ? '家电科技' : '其他实业';
  }
  document.getElementById('heroTech').textContent = `${others} 家`;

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

  if (c.physical.type === 'hydro' || c.physical.type === 'energy' || c.physical.type === 'tech-cloud' || c.physical.type === 'dairy') {
    const iconMap = {
      hydro: '⚡',
      energy: '🚂',
      'tech-cloud': '☁️',
      dairy: '🥛',
    };
    const labelMap = {
      hydro: '年度归属绿电产出',
      energy: '年度归属商品煤产出',
      'tech-cloud': '年度归属活跃连接',
      dairy: '年度归属纯奶产出',
    };
    return `
      <div class="clean-rack">
        <div class="bank-clean-flow">
          <div class="bank-box" style="flex:1;">
            <small>${iconMap[c.physical.type]} ${labelMap[c.physical.type]}</small>
            <strong>${Math.round(c.physicalVal).toLocaleString()} ${c.physical.shortUnit}</strong>
          </div>
        </div>
        <div style="margin-top:8px;font-size:12px;color:var(--ink-secondary);text-align:center;">
          ${c.physical.secondaryText(c.physicalVal, c.ratio)}
        </div>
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

// 渲染沉浸式 Sheet（公司巡视 或 总部·年度实业来信）
function renderFactorySheet() {
  const sheet = document.getElementById('factorySheet');
  if (!state.openSheetId) {
    sheet.classList.add('hidden');
    return;
  }

  if (state.openSheetId === '__company_catalog__') {
    const maxSlots = state.slotsExpanded ? 10 : 4;
    const ownedList = getList();
    const availableIds = ALL_CATALOG_IDS.filter((id) => !state.order.includes(id));

    const ownedRows = ownedList
      .map(
        (c) => `
        <div class="catalog-row">
          <div class="catalog-left">
            <div class="catalog-mini-toy">${renderCollectibleToySVG(c.id)}</div>
            <div>
              <div class="catalog-name-line">
                <span class="catalog-name">${c.name}</span>
                <span class="catalog-code">${c.code}</span>
              </div>
              <div class="catalog-desc">${c.sector} · 年落袋 ${fmtExact(c.dividend)}</div>
            </div>
          </div>
          <div class="catalog-controls">
            <div class="catalog-stepper">
              <button class="catalog-step-btn" data-step-id="${c.id}" data-step-delta="-1" aria-label="减少股数">−</button>
              <span class="catalog-step-val">${c.shares.toLocaleString()}</span>
              <button class="catalog-step-btn" data-step-id="${c.id}" data-step-delta="1" aria-label="增加股数">＋</button>
            </div>
            <button class="catalog-btn-remove" data-remove-company="${c.id}">移除</button>
          </div>
        </div>
      `
      )
      .join('');

    const availRows = availableIds
      .map((id) => {
        const c = COMPANIES[id];
        const preview = computeCompanyWithShares(id, c.demoAddShares || c.defaultShares || c.stepShares);
        return `
          <div class="catalog-row">
            <div class="catalog-left">
              <div class="catalog-mini-toy">${renderCollectibleToySVG(c.id)}</div>
              <div>
                <div class="catalog-name-line">
                  <span class="catalog-name">${c.name}</span>
                  <span class="catalog-code">${c.code}</span>
                </div>
                <div class="catalog-desc">${c.sector} · ${preview.shares.toLocaleString()}股约 ${Math.round(preview.physicalVal).toLocaleString()}${c.physical.shortUnit}</div>
              </div>
            </div>
            <div class="catalog-controls">
              <button class="catalog-btn-add" data-add-company="${c.id}">＋ 添加</button>
            </div>
          </div>
        `;
      })
      .join('');

    sheet.classList.remove('hidden');
    document.getElementById('sheetContent').innerHTML = `
      <div class="sheet-header">
        <div>
          <div class="replay-kicker">CASH COW CATALOG · ${ownedList.length} / ${maxSlots} 展格</div>
          <h3 class="sheet-title" style="margin-top:2px;">公司名录与持股记录</h3>
        </div>
        <button class="sheet-close-btn" id="sheetCloseBtn" aria-label="关闭">✕</button>
      </div>

      ${
        state.catalogCapWarning
          ? `<div class="catalog-cap-alert">
              <span>当前 <strong>${maxSlots} 个展格已满</strong>。可以先扩容至 10 个展格，或移除一家腾出空位。</span>
              <button class="catalog-cap-btn" id="catalogExpandNowBtn">立即演示扩容至 10 格</button>
            </div>`
          : ''
      }

      <div class="catalog-block-head">
        <span>当前展柜中（${ownedList.length} 家 · 支持增减股数或移除）</span>
      </div>
      <div class="catalog-list">
        ${ownedRows || '<div class="callout-box" style="margin-top:0;">展柜暂时空着，从下方严选名录里挑几家好公司吧。</div>'}
      </div>

      <div class="catalog-block-head">
        <span>现金牛严选名录（还有 ${availableIds.length} 家可添加）</span>
      </div>
      <div class="catalog-list">
        ${availRows || '<div class="callout-box" style="margin-top:0;">名录里的 8 家现金牛已全部在你的展柜中！</div>'}
      </div>
    `;

    document.getElementById('sheetCloseBtn').addEventListener('click', () => {
      state.openSheetId = null;
      state.catalogCapWarning = false;
      renderFactorySheet();
    });
    return;
  }

  if (state.openSheetId === '__annual_letter_2026__' || state.openSheetId === '__annual_letter_2025__') {
    const isLive = state.openSheetId === '__annual_letter_2026__';
    const year = isLive ? 2026 : 2025;
    const list = isLive ? getList() : getArchived2025List();
    const totalDiv = list.reduce((s, c) => s + c.dividend, 0);
    const signed2026 = isLive ? getSignedDividend2026(list) : totalDiv;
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
              ${c.shares.toLocaleString()} 股 · ${Math.round(c.physicalVal).toLocaleString()} ${c.physical.unitName}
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

    const statusBadge = isLive
      ? '<span class="hq-seal-pill live">2026 进行中</span>'
      : '<span class="hq-seal-pill archived">2025 已封存</span>';

    const totalChecks2025 = list.reduce((s, c) => s + c.payoutMonths.length, 0);
    const leadText = isLive
      ? `2026 年正在进行中：你名下的 <strong>${wineries} 座酒厂、${banks} 家银行、${tech} 家家电科技企业</strong> 预计全年带来 <strong>${fmtExact(totalDiv)}</strong> 现金分红，目前已在「收钱」页签收落袋 <strong>${fmtExact(signed2026)}</strong>。`
      : `自 2025 年 1 月 1 日建仓首批 4 家公司以来，全年 <strong>${totalChecks2025} 笔分红已全部确认落袋</strong>：无论市场先生在外面怎么喊价，你名下的 <strong>${wineries} 座酒厂、${banks} 家银行、${tech} 家家电科技企业</strong> 全年踏实运转，一共为你带回 <strong>${fmtExact(totalDiv)}</strong> 真金白银。`;

    const archiveNote = isLive
      ? '实时草稿：随你 2026 年的加仓调整与分红签收自动更新，年底封存为正式来信。'
      : '历史封存快照：按 2025 年 1 月 1 日建仓持仓计算并封存，不受 2026 年后续调仓影响。';

    sheet.classList.remove('hidden');
    document.getElementById('sheetContent').innerHTML = `
      <div class="sheet-header">
        <div>
          <div class="replay-kicker">CASH COW HQ · ${year} ANNUAL LETTER</div>
          <h3 class="sheet-title" style="margin-top:2px;">${year} 年度实业来信</h3>
        </div>
        <button class="sheet-close-btn" id="sheetCloseBtn" aria-label="关闭">✕</button>
      </div>

      <div class="replay-card" style="box-shadow:none;padding:18px;border:1.5px solid var(--ink);">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px;">
          <div style="display:flex;align-items:center;gap:8px;">
            <span style="font-size:13px;font-weight:700;color:var(--brand-navy);">致个人控股集团持有者</span>
            ${statusBadge}
          </div>
          <img src="./assets/cash-cow-emblem.png" alt="CASH COW" style="width:46px;height:46px;" />
        </div>
        <p class="replay-p">${leadText}</p>
        <div class="replay-list">${rows}</div>
        <div class="callout-box" style="margin-top:0;margin-bottom:12px;">${archiveNote}</div>
        <p class="replay-p" style="margin-bottom:10px;font-size:13px;color:var(--ink-tertiary);">
          买股票，就是买公司。继续安心持有好生意，享受源源不断的现金流。
        </p>
        <div class="disclaimer-text" style="padding:10px 0 0;border-top:1px solid var(--hairline);">
          免责声明：数据均来自上市公司公开披露财报，本工具仅用于个人资产记录与可视化展示，与所涉上市公司无任何官方关联或合作。
        </div>
      </div>
    `;

    document.getElementById('sheetCloseBtn').addEventListener('click', () => {
      state.openSheetId = null;
      renderFactorySheet();
    });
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

// 渲染 Tab 2：动态（按时间线整合分红 + 回购注销 + 经营大事件，按持仓实时计算）
function renderTreasury(list) {
  const timeline = [];
  let totalDividend = 0;
  let signedDividend = 0;
  let totalBuybackVal = 0;
  let buybackTotalCount = 0;
  let buybackAckCount = 0;

  list.forEach((c) => {
    // 1. 分红派息事件
    c.payoutMonths.forEach((p, idx) => {
      const checkId = `${c.id}-${idx}`;
      const amount = c.dividend * p.ratio;
      totalDividend += amount;
      if (state.signedChecks.has(checkId)) signedDividend += amount;
      timeline.push({
        type: 'dividend',
        date: p.date || '2026-06-01',
        id: checkId,
        month: p.month,
        label: p.label,
        alias: c.alias,
        name: c.name,
        amount,
      });
    });

    // 2. 回购注销事件
    if (c.buyback) {
      const pct = c.buyback.cancelPct;
      const bonusShares = c.shares * (pct / 100);
      const beforePer100M = c.per100M / (1 + pct / 100);
      const valueEq = c.buyback.totalAmount * c.ratio;
      totalBuybackVal += valueEq;
      buybackTotalCount += 1;
      if (state.signedBuybacks.has(c.id)) buybackAckCount += 1;
      timeline.push({
        type: 'buyback',
        date: c.buyback.date || '2026-10-01',
        id: c.id,
        name: c.name,
        alias: c.alias,
        label: c.buyback.label,
        pct,
        bonusShares,
        beforePer100M,
        afterPer100M: c.per100M,
        valueEq,
      });
    }

    // 3. 业务经营大事件
    (c.events || []).forEach((ev) => {
      timeline.push({
        type: 'milestone',
        date: ev.date,
        id: ev.id,
        name: c.name,
        alias: c.alias,
        tag: ev.tag,
        title: ev.title,
        summary: ev.summary,
      });
    });
  });

  // 按时间倒序排列（最新动态在顶部）
  timeline.sort((a, b) => b.date.localeCompare(a.date));

  const pct = totalDividend > 0 ? Math.round((signedDividend / totalDividend) * 100) : 0;
  document.getElementById('treasuryPct').textContent = `${pct}%`;
  document.getElementById('treasurySignedText').textContent = fmtExact(signedDividend);
  document.getElementById('treasuryTotalText').textContent = `旗下企业 2026 年预计上缴 ${fmtExact(totalDividend)}`;
  document.getElementById('treasuryBuybackNote').textContent =
    buybackTotalCount > 0
      ? `另有回购注销折算回报约 ${fmtExact(totalBuybackVal)}（已收下 ${buybackAckCount}/${buybackTotalCount} 份）`
      : '';

  const circumference = 213.6;
  document.getElementById('treasuryRing').style.strokeDashoffset =
    circumference * (1 - pct / 100);

  document.querySelectorAll('[data-feed-filter]').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.feedFilter === state.feedFilter);
  });

  const filtered =
    state.feedFilter === 'all'
      ? timeline
      : timeline.filter((item) => item.type === state.feedFilter);

  const feedEl = document.getElementById('timelineFeed');
  if (filtered.length === 0) {
    feedEl.innerHTML = '<div class="callout-box" style="margin-top:0;">当前筛选下暂无企业动态。</div>';
    return;
  }

  feedEl.innerHTML = filtered
    .map((item) => {
      if (item.type === 'dividend') {
        const isSigned = state.signedChecks.has(item.id);
        const isFresh = state.freshStampId === `div:${item.id}`;
        return `
          <div class="timeline-item">
            <span class="timeline-dot dividend"></span>
            <div class="timeline-date">${item.date} · 分红派息</div>
            <div class="pass-card ${isSigned ? 'signed' : ''}">
              ${
                isSigned
                  ? `<div class="ink-stamp dividend ${isFresh ? 'slam' : ''}" aria-hidden="true"><span>已落袋</span><small>CASH COW</small></div>`
                  : ''
              }
              <div>
                <span class="pass-month">${item.month} · ${item.label}</span>
                <div class="pass-title">${item.alias}（${item.name}）</div>
                <div class="pass-amount">${fmtExact(item.amount)}</div>
              </div>
              <button class="sign-btn ${isSigned ? 'signed' : ''}" data-sign="${item.id}">
                ${isSigned ? '✓ 已签收' : '签收'}
              </button>
            </div>
          </div>
        `;
      }

      if (item.type === 'buyback') {
        const isAck = state.signedBuybacks.has(item.id);
        const isFresh = state.freshStampId === `bb:${item.id}`;
        const bonusText = item.bonusShares >= 10 ? `${Math.round(item.bonusShares)} 股` : `${item.bonusShares.toFixed(1)} 股`;
        return `
          <div class="timeline-item">
            <span class="timeline-dot buyback"></span>
            <div class="timeline-date">${item.date} · 回购注销</div>
            <div class="pass-card buyback-card ${isAck ? 'signed' : ''}">
              ${
                isAck
                  ? `<div class="ink-stamp buyback ${isFresh ? 'slam' : ''}" aria-hidden="true"><span>已增厚</span><small>+${item.pct}%</small></div>`
                  : ''
              }
              <div>
                <span class="buyback-pill">${item.name} · ${item.label}</span>
                <div class="buyback-headline">
                  份额自动长大 <strong>+${item.pct}%</strong> · 相当于免费多拿 <strong>${bonusText}</strong>
                </div>
                <div class="buyback-sub">
                  每赚1亿归你 ¥${item.beforePer100M.toFixed(1)} → ¥${item.afterPer100M.toFixed(1)} · 折算回报约 ${fmtExact(item.valueEq)}
                </div>
              </div>
              <button class="buyback-btn ${isAck ? 'signed' : ''}" data-sign-buyback="${item.id}">
                ${isAck ? '✓ 已收下' : '收下增厚'}
              </button>
            </div>
          </div>
        `;
      }

      const isRead = state.readEvents.has(item.id);
      return `
        <div class="timeline-item">
          <span class="timeline-dot milestone"></span>
          <div class="timeline-date">${item.date} · 经营大事件</div>
          <div class="milestone-card ${isRead ? 'read' : ''}">
            <div>
              <span class="milestone-pill">${item.name} · ${item.tag}</span>
              <div class="milestone-title">${item.title}</div>
              <div class="milestone-summary">${item.summary}</div>
            </div>
            <button class="milestone-btn ${isRead ? 'read' : ''}" data-read-event="${item.id}">
              ${isRead ? '✓ 已阅' : '已阅'}
            </button>
          </div>
        </div>
      `;
    })
    .join('');
}

// 渲染 Tab 3：版图（手绘风中国实业资产地图）
function renderAtlas(list) {
  const container = document.getElementById('atlasContent');
  if (!container) return;

  const ownedSet = new Set(list.map((c) => c.id));
  const provinces = new Set(list.map((c) => c.atlas?.province).filter(Boolean));
  const totalEmployees = list.reduce((s, c) => s + (c.employees || 0), 0);

  const pinsHTML = ALL_CATALOG_IDS.map((id) => {
    const c = COMPANIES[id];
    if (!c.atlas) return '';
    const leftPct = (c.atlas.x / 360) * 100;
    const topPct = (c.atlas.y / 300) * 100;
    const isOwned = ownedSet.has(id);

    if (isOwned) {
      return `
        <button
          class="atlas-pin owned"
          style="left:${leftPct.toFixed(2)}%;top:${topPct.toFixed(2)}%;"
          data-open-sheet="${id}"
          title="${c.name} · ${c.atlas.province}${c.atlas.city}"
        >
          <span class="atlas-pin-pulse"></span>
          <span class="atlas-pin-avatar">${renderCollectibleToySVG(id)}</span>
          <span class="atlas-pin-label">${c.atlas.city}</span>
        </button>
      `;
    }

    return `
      <button
        class="atlas-pin unowned"
        style="left:${leftPct.toFixed(2)}%;top:${topPct.toFixed(2)}%;"
        data-open-sheet="__company_catalog__"
        title="点击名录点亮 ${c.name}（${c.atlas.city}）"
      >
        <span class="atlas-pin-dot">＋</span>
        <span class="atlas-pin-label muted">${c.atlas.city}</span>
      </button>
    `;
  }).join('');

  const litCardsHTML = list
    .map(
      (c) => `
      <button class="atlas-city-card" data-open-sheet="${c.id}">
        <div class="atlas-city-thumb">${renderCollectibleToySVG(c.id)}</div>
        <div class="atlas-city-info">
          <div class="atlas-city-top">
            <span class="atlas-city-loc">📍 ${c.atlas?.province || ''} · ${c.atlas?.city || ''}</span>
            <span class="atlas-city-div">${fmtExact(c.dividend)}</span>
          </div>
          <div class="atlas-city-name">${c.alias}（${c.name}）</div>
          <div class="atlas-city-out">今年产出约 ${Math.round(c.physicalVal).toLocaleString()} ${c.physical.unitName}</div>
        </div>
        <span class="hq-letter-arrow">›</span>
      </button>
    `
    )
    .join('');

  container.innerHTML = `
    <div class="atlas-stack">
      <div class="atlas-header-card">
        <div>
          <div class="hq-kicker">REAL-ECONOMY ATLAS</div>
          <h2 class="hq-title">我的实业版图</h2>
        </div>
        <button class="atlas-add-pill" data-open-sheet="__company_catalog__">＋ 点亮新据点</button>
      </div>

      <div class="atlas-map-card">
        <div class="atlas-map-stage">
          ${renderChinaAtlasSVG(state.order, COMPANIES)}
          <div class="atlas-pins-layer">${pinsHTML}</div>
        </div>
        <div class="atlas-stats-bar">
          <div class="atlas-stat">
            <small>点亮省份</small>
            <strong>${provinces.size} 个</strong>
          </div>
          <div class="stat-divider"></div>
          <div class="atlas-stat">
            <small>名下据点</small>
            <strong>${list.length} / ${ALL_CATALOG_IDS.length} 处</strong>
          </div>
          <div class="stat-divider"></div>
          <div class="atlas-stat">
            <small>为你开工员工</small>
            <strong>${(totalEmployees / 10000).toFixed(1)} 万人</strong>
          </div>
        </div>
      </div>

      <div class="section-bar" style="margin:4px 4px 10px;">
        <h2 class="section-h2">已点亮实业据点</h2>
        <span class="section-meta">点击直达实景巡视</span>
      </div>

      <div class="atlas-city-list">
        ${litCardsHTML || '<div class="callout-box" style="margin-top:0;">还没有点亮任何实业据点，点击右上角添加公司吧。</div>'}
      </div>
    </div>
  `;
}

// 渲染入柜拆盲盒开箱仪式弹层
function renderUnboxOverlay() {
  const overlay = document.getElementById('unboxOverlay');
  const stage = document.getElementById('unboxStage');
  if (!overlay || !stage) return;

  if (!state.unboxId || state.unboxPhase === 'idle') {
    overlay.classList.add('hidden');
    stage.innerHTML = '';
    return;
  }

  const c = computeCompany(state.unboxId);
  overlay.classList.remove('hidden');

  if (state.unboxPhase === 'shaking') {
    stage.innerHTML = `
      <div class="unbox-card shaking" id="unboxTapOpen">
        <div class="unbox-kicker">CASH COW BLIND BOX</div>
        <div class="unbox-box-wrap">
          <div class="unbox-box">
            <div class="unbox-box-lid"></div>
            <div class="unbox-box-body">
              <span class="unbox-qmark">?</span>
            </div>
          </div>
        </div>
        <div class="unbox-title">正在拆开新实业盲盒…</div>
        <div class="unbox-sub">轻点盒身立即揭晓</div>
      </div>
    `;
    return;
  }

  // revealed
  stage.innerHTML = `
    <div class="unbox-card revealed">
      <div class="unbox-confetti" aria-hidden="true">
        <span></span><span></span><span></span><span></span><span></span><span></span>
        <span></span><span></span><span></span><span></span><span></span><span></span>
      </div>
      <div class="unbox-badge">NEW SUBSIDIARY · 入柜成功</div>
      <div class="unbox-toy-hero">${renderCollectibleToySVG(c.id)}</div>
      <h3 class="unbox-title">${c.alias}</h3>
      <div class="unbox-code-pill">${c.name} · ${c.code}</div>
      <div class="unbox-summary">
        持有 <strong>${c.shares.toLocaleString()} 股</strong> · 预计年产出约 <strong>${Math.round(c.physicalVal).toLocaleString()} ${c.physical.unitName}</strong>，年落袋 <strong>${fmtExact(c.dividend)}</strong>
      </div>
      <button class="hq-cta-btn" id="unboxFinishBtn">放进我的展柜</button>
    </div>
  `;
}

function triggerBlindBoxUnbox(id) {
  if (unboxAutoTimer) clearTimeout(unboxAutoTimer);
  state.unboxId = id;
  state.unboxPhase = 'shaking';
  vibrate(15);
  renderUnboxOverlay();
  unboxAutoTimer = setTimeout(() => {
    if (state.unboxId === id && state.unboxPhase === 'shaking') {
      state.unboxPhase = 'revealed';
      vibrate([12, 24, 18]);
      renderUnboxOverlay();
    }
  }, 780);
}

// 渲染 Tab 4：总部（历年致股东信 / 展格扩容 / 运营基金 / 关于与合规）
function renderHQ(list) {
  const used = list.length;
  const maxSlots = state.slotsExpanded ? 10 : 4;
  const totalDiv2026 = list.reduce((s, c) => s + c.dividend, 0);
  const signed2026 = getSignedDividend2026(list);
  const archived2025 = getArchived2025List();
  const totalDiv2025 = archived2025.reduce((s, c) => s + c.dividend, 0);

  const pips = Array.from({ length: 10 })
    .map((_, idx) => {
      if (idx < used) return '<span class="hq-slot-pip filled"></span>';
      if (idx < maxSlots) return '<span class="hq-slot-pip unlocked"></span>';
      return '<span class="hq-slot-pip locked"></span>';
    })
    .join('');

  document.getElementById('hqContent').innerHTML = `
    <div class="hq-stack">
      <!-- 1. 历年致股东信书架（参考 BRK：2026 进行中 + 2025 已封存） -->
      <section class="hq-card hq-letter-card">
        <div class="hq-letter-top">
          <div>
            <div class="hq-kicker">ANNUAL SHAREHOLDER LETTERS</div>
            <h2 class="hq-title">历年实业来信</h2>
            <div class="hq-letter-sub">2025.01.01 建仓起逐年沉淀 · 像翻阅伯克希尔年报一样回顾实业复利</div>
          </div>
        </div>

        <div class="hq-letter-shelf">
          <button class="hq-letter-row" data-open-sheet="__annual_letter_2026__">
            <div class="hq-letter-row-main">
              <div class="hq-letter-year-line">
                <span class="hq-letter-year">2026 年度来信</span>
                <span class="hq-seal-pill live">进行中</span>
              </div>
              <div class="hq-letter-meta">
                已签收 <strong>${fmtExact(signed2026)}</strong> / 预计 ${fmtExact(totalDiv2026)} · 随今年调仓与签收实时更新
              </div>
            </div>
            <span class="hq-letter-arrow">›</span>
          </button>

          <button class="hq-letter-row" data-open-sheet="__annual_letter_2025__">
            <div class="hq-letter-row-main">
              <div class="hq-letter-year-line">
                <span class="hq-letter-year">2025 年度来信</span>
                <span class="hq-seal-pill archived">已封存</span>
              </div>
              <div class="hq-letter-meta">
                2025.01.01 建仓 · 全年完整落袋 <strong>${fmtExact(totalDiv2025)}</strong>（历史快照）
              </div>
            </div>
            <span class="hq-letter-arrow">›</span>
          </button>
        </div>
      </section>

      <!-- 2. 公司名录与持股记录（新增 / 增减股数 / 移除） -->
      <section class="hq-card">
        <div class="hq-section-title">
          <h3>公司名录与持股记录</h3>
          <span class="hq-tag">严选 ${ALL_CATALOG_IDS.length} 家</span>
        </div>
        <p class="hq-fund-desc">
          从现金牛严选名录里挑选新公司（含长江电力、中国神华、腾讯控股、伊利股份），或随时调整名下持股数与移除公司。
        </p>
        <button class="hq-feedback-btn" data-open-sheet="__company_catalog__">
          <span>打开公司名录（已持 ${used} / ${maxSlots} 格）</span>
          <span>›</span>
        </button>
      </section>

      <!-- 3. 展格扩容 / 买断订阅 -->
      <section class="hq-card hq-plan-card">
        <div class="hq-head-row">
          <div class="hq-brand-wrap">
            <img class="hq-emblem" src="./assets/cash-cow-emblem.png" alt="CASH COW" />
            <div>
              <div class="hq-kicker">CASH COW HQ</div>
              <h2 class="hq-title">展格扩容计划</h2>
            </div>
          </div>
          <span class="hq-slot-badge ${state.slotsExpanded ? 'expanded' : ''}">
            ${used} / ${maxSlots} 展格
          </span>
        </div>

        <div class="hq-slot-bar" aria-label="展格使用状态">${pips}</div>

        <div class="hq-value-note">
          默认免费提供 <strong>4 个公司展格</strong>，足够安放你的核心持仓。一次性买断即可永久扩容至 <strong>10 个展格</strong>；这笔支持将买入优质高股息股权，用每年的永续分红来长期维护 CASH COW。
        </div>

        <button class="hq-cta-btn ${state.slotsExpanded ? 'unlocked' : ''}" id="toggleExpandBtn">
          ${state.slotsExpanded ? '✓ 已扩容至 10 展格（演示模式 · 点击还原）' : '一次性买断 · 解锁 10 个展格（演示体验）'}
        </button>
      </section>

      <!-- 3. CASH COW 运营基金（透明彩蛋） -->
      <section class="hq-card">
        <div class="hq-section-title">
          <h3>CASH COW 运营基金</h3>
          <span class="hq-tag">透明公示 · 筹备中</span>
        </div>
        <p class="hq-fund-desc">
          我们不想靠广告或卖会员焦虑赚钱。未来所有用户支持汇入「App 运营基金」，专门买入高股息公司，靠股息覆盖服务器、财报数据与日常维护。
        </p>
        <div class="hq-fund-metrics">
          <div class="hq-metric-box">
            <small>目标年化股息率</small>
            <strong>约 5%</strong>
          </div>
          <div class="hq-metric-box">
            <small>当前基金状态</small>
            <strong>原型阶段</strong>
          </div>
        </div>
        <div class="hq-fund-progress">
          <div class="hq-fund-progress-meta">
            <span>年度维护成本覆盖进度</span>
            <strong>正式上线后实时公示</strong>
          </div>
          <div class="hq-progress-track">
            <div class="hq-progress-fill" style="width: 18%;"></div>
          </div>
        </div>
      </section>

      <!-- 4. 关于与合规声明 -->
      <section class="hq-card">
        <div class="hq-section-title">
          <h3>关于与合规声明</h3>
        </div>
        <div class="hq-compliance-list">
          <div class="hq-compliance-item">
            <span class="hq-check-dot">✓</span>
            <span><strong>不荐股、不提供投顾服务</strong>：不预测涨跌，不做任何买卖建议。</span>
          </div>
          <div class="hq-compliance-item">
            <span class="hq-check-dot">✓</span>
            <span><strong>不碰交易与资金</strong>：仅由用户手动记录持股，不接入券商账户。</span>
          </div>
          <div class="hq-compliance-item">
            <span class="hq-check-dot">✓</span>
            <span><strong>公开财报数据</strong>：所有经营与分红数据均来自上市公司公开披露年报，与所涉公司无任何官方关联。</span>
          </div>
        </div>

        <button class="hq-feedback-btn" id="hqFeedbackBtn">
          <span>意见反馈 / 许愿想收录的公司</span>
          <span>›</span>
        </button>
        ${
          state.feedbackSent
            ? '<div class="hq-toast">已收到你的反馈入口点击！正式版小程序将接入微信客服与公司许愿表单。</div>'
            : ''
        }
      </section>

      <div class="hq-version-foot">CASH COW · WEB DEMO · BUY BUSINESSES, NOT TICKERS</div>
    </div>
  `;
}

function switchView(viewName) {
  state.activeView = viewName;
  document.querySelectorAll('.tab-item').forEach((b) => b.classList.toggle('active', b.dataset.view === viewName));
  document.querySelectorAll('.view').forEach((v) => v.classList.toggle('active', v.id === `view-${viewName}`));
  document.getElementById('phoneScroll').scrollTop = 0;
}

function renderAll() {
  const list = getList();
  renderHome(list);
  renderTreasury(list);
  renderAtlas(list);
  renderHQ(list);
  if (state.openSheetId) renderFactorySheet();
}

function bindEvents() {
  // 底部 TabBar 切换
  document.querySelectorAll('.tab-item').forEach((btn) => {
    btn.addEventListener('click', () => {
      switchView(btn.dataset.view);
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

  // 点击打开厂房 Sheet / 戳一戳公仔 / 签收支票 / 拆盲盒
  document.addEventListener('click', (e) => {
    if (Date.now() < justDraggedUntil) return;

    // 拆盲盒弹层交互
    if (e.target.closest('#unboxTapOpen') && state.unboxPhase === 'shaking') {
      if (unboxAutoTimer) clearTimeout(unboxAutoTimer);
      state.unboxPhase = 'revealed';
      vibrate([12, 24, 18]);
      renderUnboxOverlay();
      return;
    }

    if (e.target.closest('#unboxFinishBtn') || e.target.id === 'unboxOverlay') {
      const addedId = state.unboxId;
      state.unboxId = null;
      state.unboxPhase = 'idle';
      state.justAddedId = addedId;
      renderUnboxOverlay();
      renderHome(getList());
      setTimeout(() => {
        if (state.justAddedId === addedId) {
          state.justAddedId = null;
          renderHome(getList());
        }
      }, 1500);
      return;
    }

    const openEl = e.target.closest('[data-open-sheet]');
    if (openEl) {
      state.pokedId = null;
      state.openSheetId = openEl.dataset.openSheet;
      renderFactorySheet();
      return;
    }

    // 戳一戳公仔：首次轻戳冒泡台词 + Q弹反馈；气泡显示期间再点一次直接进巡视弹窗
    const pokeEl = e.target.closest('[data-poke-toy]');
    if (pokeEl) {
      const id = pokeEl.dataset.pokeToy;
      if (state.pokedId === id) {
        state.pokedId = null;
        if (pokeHideTimer) clearTimeout(pokeHideTimer);
        state.openSheetId = id;
        renderHome(getList());
        renderFactorySheet();
        return;
      }
      const c = computeCompany(id);
      const lines = c.pokeLines || [() => `今年预计为你落袋 ${fmtExact(c.dividend)}～`];
      const idx = (state.pokeIndex[id] || 0) % lines.length;
      state.pokeIndex[id] = idx + 1;
      state.pokedId = id;
      state.pokeText = lines[idx](c);
      vibrate(10);
      renderHome(getList());
      if (pokeHideTimer) clearTimeout(pokeHideTimer);
      pokeHideTimer = setTimeout(() => {
        if (state.pokedId === id) {
          state.pokedId = null;
          renderHome(getList());
        }
      }, 3800);
      return;
    }

    // 点击展柜外部空白收起冒泡台词
    if (state.pokedId && !e.target.closest('.shelf-cabinet')) {
      state.pokedId = null;
      renderHome(getList());
    }

    const signEl = e.target.closest('[data-sign]');
    if (signEl) {
      const id = signEl.dataset.sign;
      let justSigned = false;
      if (state.signedChecks.has(id)) {
        state.signedChecks.delete(id);
      } else {
        state.signedChecks.add(id);
        justSigned = true;
      }
      if (justSigned) {
        vibrate([14, 28, 16]);
        state.freshStampId = `div:${id}`;
        setTimeout(() => {
          if (state.freshStampId === `div:${id}`) state.freshStampId = null;
        }, 700);
      }
      const currentList = getList();
      renderTreasury(currentList);
      renderHQ(currentList);
      return;
    }

    const signBuybackEl = e.target.closest('[data-sign-buyback]');
    if (signBuybackEl) {
      const id = signBuybackEl.dataset.signBuyback;
      let justAck = false;
      if (state.signedBuybacks.has(id)) {
        state.signedBuybacks.delete(id);
      } else {
        state.signedBuybacks.add(id);
        justAck = true;
      }
      if (justAck) {
        vibrate([14, 28, 16]);
        state.freshStampId = `bb:${id}`;
        setTimeout(() => {
          if (state.freshStampId === `bb:${id}`) state.freshStampId = null;
        }, 700);
      }
      renderTreasury(getList());
      return;
    }

    const readEventEl = e.target.closest('[data-read-event]');
    if (readEventEl) {
      const id = readEventEl.dataset.readEvent;
      if (state.readEvents.has(id)) state.readEvents.delete(id);
      else state.readEvents.add(id);
      renderTreasury(getList());
      return;
    }

    const filterBtn = e.target.closest('[data-feed-filter]');
    if (filterBtn) {
      state.feedFilter = filterBtn.dataset.feedFilter;
      renderTreasury(getList());
      return;
    }

    const gotoEl = e.target.closest('[data-goto-view]');
    if (gotoEl) {
      switchView(gotoEl.dataset.gotoView);
      return;
    }

    if (e.target.closest('#toggleExpandBtn') || e.target.closest('#catalogExpandNowBtn')) {
      state.slotsExpanded = e.target.closest('#catalogExpandNowBtn') ? true : !state.slotsExpanded;
      state.catalogCapWarning = false;
      renderAll();
      return;
    }

    const addBtn = e.target.closest('[data-add-company]');
    if (addBtn) {
      const id = addBtn.dataset.addCompany;
      const maxSlots = state.slotsExpanded ? 10 : 4;
      if (state.order.length >= maxSlots) {
        state.catalogCapWarning = true;
        renderFactorySheet();
        return;
      }
      if (!state.order.includes(id)) {
        state.order.push(id);
        const c = COMPANIES[id];
        state.holdings[id] = state.holdings[id] || c.demoAddShares || c.defaultShares || c.stepShares;
        state.catalogCapWarning = false;
        state.openSheetId = null;
        state.homeMode = 'map';
        switchView('home');
        renderAll();
        renderFactorySheet();
        triggerBlindBoxUnbox(id);
      }
      return;
    }

    const removeBtn = e.target.closest('[data-remove-company]');
    if (removeBtn) {
      const id = removeBtn.dataset.removeCompany;
      state.order = state.order.filter((x) => x !== id);
      state.catalogCapWarning = false;
      renderAll();
      return;
    }

    const stepBtn = e.target.closest('[data-step-id]');
    if (stepBtn) {
      const id = stepBtn.dataset.stepId;
      const delta = Number(stepBtn.dataset.stepDelta);
      const c = COMPANIES[id];
      const next = (state.holdings[id] || 0) + delta * c.stepShares;
      if (next <= 0) {
        state.order = state.order.filter((x) => x !== id);
        state.holdings[id] = 0;
      } else {
        state.holdings[id] = next;
      }
      renderAll();
      return;
    }

    if (e.target.closest('#hqFeedbackBtn')) {
      state.feedbackSent = true;
      renderHQ(getList());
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
