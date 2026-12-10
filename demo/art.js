// 双图动效视觉库：
// 1) renderCollectibleToySVG(id)  —— 收藏柜专用：统一 IP「CASH COW 小牛」+ 公司主题换装（参考 Labubu / Dimoo）
// 2) renderScenicDioramaSVG(id)   —— 弹窗专用：实景微缩风物画卷（赤水河茅台镇/三江口/深圳湾/顺德智造园，带流动/雾气/蒸汽动效）

export const SCENE_META = {
  moutai: {
    location: '贵州 · 茅台镇 · 赤水河畔',
    toyName: '酱香小牛',
  },
  wuliangye: {
    location: '四川 · 宜宾 · 三江汇流处',
    toyName: '五粮小牛',
  },
  cmb: {
    location: '广东 · 深圳湾 · 金融海岸',
    toyName: '招财小牛',
  },
  midea: {
    location: '广东 · 顺德 · 灯塔智造园',
    toyName: '清风小牛',
  },
  cypc: {
    location: '湖北 · 宜昌 · 三峡梯级电站',
    toyName: '水电小牛',
  },
  shenhua: {
    location: '内蒙古 · 鄂尔多斯 · 能源矿山',
    toyName: '矿山小牛',
  },
  tencent: {
    location: '广东 · 深圳 · 滨海科技园',
    toyName: '云端小牛',
  },
  yili: {
    location: '内蒙古 · 呼伦贝尔 · 草原大牧场',
    toyName: '牧场小牛',
  },
};

// =========================================================
// 1. 收藏柜盲盒公仔：统一 IP「CASH COW 小牛」+ 不同公司主题装扮
//    （参考 Labubu / Dimoo：同一个角色原型，换装表现不同系列）
// =========================================================
const INK = '#18181B';

function cowToy({ id, outfit = '', hat = '', hand = '', back = '', extra = '', delay = 0 }) {
  const p = `cow-${id}`;
  return `
    <svg class="toy-svg toy-cow toy-${id}" viewBox="0 0 160 152" fill="none" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <clipPath id="${p}-head"><ellipse cx="80" cy="64" rx="40" ry="33"/></clipPath>
        <clipPath id="${p}-body"><rect x="54" y="88" width="52" height="40" rx="20"/></clipPath>
      </defs>

      <!-- 底座阴影（随呼吸微缩） -->
      <g transform="translate(80, 139)">
        <ellipse class="toy-shadow" cx="0" cy="0" rx="32" ry="6.5" fill="${INK}" opacity="0.12"/>
      </g>

      <g class="toy-bob" style="animation-delay:${delay}s">
        ${back}

        <!-- 小牛蹄 -->
        <ellipse cx="67" cy="128" rx="10" ry="6.5" fill="#3F3F46" stroke="${INK}" stroke-width="2.6"/>
        <ellipse cx="93" cy="128" rx="10" ry="6.5" fill="#3F3F46" stroke="${INK}" stroke-width="2.6"/>

        <!-- 圆滚滚小身体（黑白奶牛斑 + 公司主题服装） -->
        <rect x="54" y="88" width="52" height="40" rx="20" fill="#FFFFFF"/>
        <g clip-path="url(#${p}-body)">
          <ellipse cx="98" cy="114" rx="12" ry="9" fill="${INK}"/>
          <ellipse cx="60" cy="98" rx="7" ry="5" fill="${INK}"/>
          ${outfit}
        </g>
        <rect x="54" y="88" width="52" height="40" rx="20" stroke="${INK}" stroke-width="2.8"/>

        <!-- 小短手 -->
        <ellipse cx="53" cy="107" rx="7" ry="10" transform="rotate(22 53 107)" fill="#FFFFFF" stroke="${INK}" stroke-width="2.6"/>
        <ellipse cx="107" cy="107" rx="7" ry="10" transform="rotate(-22 107 107)" fill="#FFFFFF" stroke="${INK}" stroke-width="2.6"/>
        ${hand}

        <!-- 耳朵 -->
        <ellipse cx="40" cy="58" rx="13" ry="7" transform="rotate(-24 40 58)" fill="#FFFFFF" stroke="${INK}" stroke-width="2.6"/>
        <ellipse cx="41" cy="58" rx="7" ry="3.4" transform="rotate(-24 41 58)" fill="#F9A8B8"/>
        <ellipse cx="120" cy="58" rx="13" ry="7" transform="rotate(24 120 58)" fill="${INK}" stroke="${INK}" stroke-width="2.6"/>
        <ellipse cx="119" cy="58" rx="7" ry="3.4" transform="rotate(24 119 58)" fill="#F9A8B8"/>

        <!-- 小牛角 -->
        <path d="M54 41 C50 36, 47 32, 48 26 C53 28, 57 33, 59 39 Z" fill="#FDF2D6" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>
        <path d="M106 41 C110 36, 113 32, 112 26 C107 28, 103 33, 101 39 Z" fill="#FDF2D6" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>

        <!-- 大头（潮玩大头小身比例） -->
        <ellipse cx="80" cy="64" rx="40" ry="33" fill="#FFFFFF"/>
        <g clip-path="url(#${p}-head)">
          <path d="M84 30 C100 28, 118 38, 121 52 C110 55, 99 50, 93 43 C88 39, 84 36, 84 30 Z" fill="${INK}"/>
          <ellipse cx="46" cy="76" rx="9" ry="7" fill="${INK}"/>
        </g>
        <ellipse cx="80" cy="64" rx="40" ry="33" stroke="${INK}" stroke-width="3"/>

        <!-- 会眨眼的大眼睛 -->
        <g class="toy-eyes" style="animation-delay:${delay - 0.6}s">
          <circle cx="65" cy="65" r="5.4" fill="${INK}"/>
          <circle cx="63.2" cy="63" r="2" fill="#FFFFFF"/>
          <circle cx="95" cy="65" r="5.4" fill="${INK}"/>
          <circle cx="93.2" cy="63" r="2" fill="#FFFFFF"/>
        </g>
        <ellipse cx="54" cy="75" rx="5" ry="3" fill="#FDA4AF" opacity="0.8"/>
        <ellipse cx="106" cy="75" rx="5" ry="3" fill="#FDA4AF" opacity="0.8"/>

        <!-- 粉色大鼻头 -->
        <ellipse cx="80" cy="83" rx="20" ry="11.5" fill="#F9A8B8" stroke="${INK}" stroke-width="2.6"/>
        <ellipse cx="72.5" cy="81.5" rx="2.4" ry="3.2" fill="#BE5A6E"/>
        <ellipse cx="87.5" cy="81.5" rx="2.4" ry="3.2" fill="#BE5A6E"/>
        <path d="M75 88.5 Q80 91.5 85 88.5" stroke="${INK}" stroke-width="2" stroke-linecap="round"/>

        ${hat}
        ${extra}
      </g>
    </svg>
  `;
}

const TOY_IMAGES = {
  moutai: './assets/toys/moutai-toy.png',
  wuliangye: './assets/toys/wuliangye-toy.png',
  cmb: './assets/toys/cmb-toy.png?v=20261211',
  midea: './assets/toys/midea-toy.png',
  cypc: './assets/toys/cypc-toy.png',
  tencent: './assets/toys/tencent-toy.png',
  yili: './assets/toys/yili-toy.png',
};

const TOY_DELAYS = {
  moutai: '0s',
  wuliangye: '-0.8s',
  cmb: '-1.5s',
  midea: '-2.1s',
  cypc: '-0.5s',
  tencent: '-1.2s',
  yili: '-1.7s',
  shenhua: '-0.9s',
};

function renderToyFxOverlay(id) {
  if (id === 'moutai') {
    // 杯口缓缓飘出的微醺琥珀酒香
    return `
      <svg class="toy-fx-overlay" viewBox="0 0 120 110" fill="none" aria-hidden="true">
        <g class="fx-steam-a">
          <path d="M40 52 C36 44, 44 38, 39 29" stroke="#F59E0B" stroke-width="2.2" stroke-linecap="round" opacity="0.7"/>
        </g>
        <g class="fx-steam-b">
          <path d="M47 48 C44 41, 51 36, 47 28" stroke="#DC2E24" stroke-width="1.8" stroke-linecap="round" opacity="0.5"/>
        </g>
      </svg>
    `;
  }
  if (id === 'wuliangye') {
    // 晶莹酒瓶与五谷旁的柔和星芒闪烁
    return `
      <svg class="toy-fx-overlay" viewBox="0 0 120 110" fill="none" aria-hidden="true">
        <g class="toy-sparkle">
          <path d="M22 36 L24 41 L29 43 L24 45 L22 50 L20 45 L15 43 L20 41 Z" fill="#F59E0B"/>
        </g>
        <g class="toy-sparkle" style="animation-delay:-1.2s">
          <path d="M98 30 L99.6 34 L103.5 35.6 L99.6 37.2 L98 41 L96.4 37.2 L92.5 35.6 L96.4 34 Z" fill="#EF4444"/>
        </g>
      </svg>
    `;
  }
  if (id === 'cmb') {
    // 金葵花瓣周围的柔和金光闪耀
    return `
      <svg class="toy-fx-overlay" viewBox="0 0 120 110" fill="none" aria-hidden="true">
        <g class="toy-sparkle" style="animation-delay:-0.5s">
          <path d="M20 26 L22 31 L27 33 L22 35 L20 40 L18 35 L13 33 L18 31 Z" fill="#FBBF24"/>
        </g>
        <g class="toy-sparkle" style="animation-delay:-1.6s">
          <path d="M100 22 L101.6 25.6 L105 27 L101.6 28.4 L100 32 L98.4 28.4 L95 27 L98.4 25.6 Z" fill="#F59E0B"/>
        </g>
      </svg>
    `;
  }
  if (id === 'cypc') {
    // 水电清波星点
    return `
      <svg class="toy-fx-overlay" viewBox="0 0 120 110" fill="none" aria-hidden="true">
        <g class="toy-sparkle" style="animation-delay:-0.3s">
          <path d="M22 38 L24 43 L29 45 L24 47 L22 52 L20 47 L15 45 L20 43 Z" fill="#38BDF8"/>
        </g>
        <g class="toy-sparkle" style="animation-delay:-1.4s">
          <path d="M98 32 L100 36 L104 38 L100 40 L98 44 L96 40 L92 38 L96 36 Z" fill="#2DD4BF"/>
        </g>
      </svg>
    `;
  }
  if (id === 'tencent') {
    // 云端像素微光
    return `
      <svg class="toy-fx-overlay" viewBox="0 0 120 110" fill="none" aria-hidden="true">
        <g class="toy-sparkle" style="animation-delay:-0.6s">
          <path d="M20 32 L22 36 L26 38 L22 40 L20 44 L18 40 L14 38 L18 36 Z" fill="#38BDF8"/>
        </g>
        <g class="toy-sparkle" style="animation-delay:-1.5s">
          <path d="M100 38 L101.6 41.6 L105 43 L101.6 44.4 L100 48 L98.4 44.4 L95 43 L98.4 41.6 Z" fill="#60A5FA"/>
        </g>
      </svg>
    `;
  }
  if (id === 'yili') {
    // 草原清新叶光
    return `
      <svg class="toy-fx-overlay" viewBox="0 0 120 110" fill="none" aria-hidden="true">
        <g class="toy-sparkle" style="animation-delay:-0.4s">
          <path d="M21 36 L23 41 L28 43 L23 45 L21 50 L19 45 L14 43 L19 41 Z" fill="#43A047"/>
        </g>
        <g class="toy-sparkle" style="animation-delay:-1.3s">
          <path d="M99 30 L100.6 33.6 L104 35 L100.6 36.4 L99 40 L97.4 36.4 L94 35 L97.4 33.6 Z" fill="#86EFAC"/>
        </g>
      </svg>
    `;
  }
  if (id === 'shenhua') {
    // 矿灯琥珀微芒
    return `
      <svg class="toy-fx-overlay" viewBox="0 0 120 110" fill="none" aria-hidden="true">
        <g class="toy-sparkle" style="animation-delay:-0.2s">
          <path d="M22 30 L24 35 L29 37 L24 39 L22 44 L20 39 L15 37 L20 35 Z" fill="#F59E0B"/>
        </g>
        <g class="toy-sparkle" style="animation-delay:-1.1s">
          <path d="M98 34 L100 38 L104 40 L100 42 L98 46 L96 42 L92 40 L96 38 Z" fill="#FBBF24"/>
        </g>
      </svg>
    `;
  }
  // midea: 空调扇口向左飘出的淡蓝清风丝带
  return `
    <svg class="toy-fx-overlay" viewBox="0 0 120 110" fill="none" aria-hidden="true">
      <g class="fx-wind-a">
        <path d="M36 62 Q22 58 10 63" stroke="#38BDF8" stroke-width="2.2" stroke-linecap="round" opacity="0.8"/>
      </g>
      <g class="fx-wind-b">
        <path d="M34 72 Q20 69 8 74" stroke="#60A5FA" stroke-width="1.8" stroke-linecap="round" opacity="0.65"/>
      </g>
    </svg>
  `;
}

export function renderCollectibleToySVG(id) {
  const src = TOY_IMAGES[id];
  const meta = SCENE_META[id] || { toyName: id };
  if (src) {
    return `
      <div class="toy-figure-wrap toy-wrap-${id}">
        <span class="toy-ground-shadow" aria-hidden="true"></span>
        <img
          class="toy-photo toy-photo-${id}"
          src="${src}"
          alt="${meta.toyName}"
          draggable="false"
        />
        ${renderToyFxOverlay(id)}
      </div>
    `;
  }
  if (id === 'cypc') {
    // 长江电力 · 水滴水电小公仔（3D 潮玩渐变质感临时款）
    return `
      <div class="toy-figure-wrap toy-wrap-cypc">
        <span class="toy-ground-shadow" aria-hidden="true"></span>
        <svg class="toy-svg toy-photo toy-photo-midea" viewBox="0 0 160 156" fill="none" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <radialGradient id="cyDrop" cx="38%" cy="30%" r="65%">
              <stop offset="0%" stop-color="#E0F2FE"/>
              <stop offset="55%" stop-color="#38BDF8"/>
              <stop offset="100%" stop-color="#0284C7"/>
            </radialGradient>
            <radialGradient id="cyHat" cx="35%" cy="28%" r="70%">
              <stop offset="0%" stop-color="#FEF08A"/>
              <stop offset="60%" stop-color="#FACC15"/>
              <stop offset="100%" stop-color="#CA8A04"/>
            </radialGradient>
            <radialGradient id="cyOrb" cx="35%" cy="30%" r="65%">
              <stop offset="0%" stop-color="#FFFFFF"/>
              <stop offset="55%" stop-color="#5EEAD4"/>
              <stop offset="100%" stop-color="#0F766E"/>
            </radialGradient>
          </defs>
          <!-- 小脚 -->
          <ellipse cx="64" cy="136" rx="12" ry="7.5" fill="#0F766E" stroke="${INK}" stroke-width="2.6"/>
          <ellipse cx="96" cy="136" rx="12" ry="7.5" fill="#0F766E" stroke="${INK}" stroke-width="2.6"/>
          <!-- 圆润小身体（水电蓝工装） -->
          <rect x="48" y="88" width="64" height="48" rx="24" fill="#0F766E" stroke="${INK}" stroke-width="2.8"/>
          <path d="M56 112 Q68 104 80 112 T104 112" stroke="#5EEAD4" stroke-width="3" stroke-linecap="round"/>
          <!-- 小短手 -->
          <ellipse cx="45" cy="108" rx="9" ry="12" transform="rotate(20 45 108)" fill="url(#cyDrop)" stroke="${INK}" stroke-width="2.6"/>
          <ellipse cx="115" cy="108" rx="9" ry="12" transform="rotate(-20 115 108)" fill="url(#cyDrop)" stroke="${INK}" stroke-width="2.6"/>
          <!-- 水滴大头 -->
          <path d="M80 24 C106 46, 122 64, 122 82 C122 104, 103 114, 80 114 C57 114, 38 104, 38 82 C38 64, 54 46, 80 24 Z" fill="url(#cyDrop)" stroke="${INK}" stroke-width="2.8"/>
          <ellipse cx="60" cy="60" rx="8" ry="14" transform="rotate(24 60 60)" fill="#FFFFFF" opacity="0.45"/>
          <!-- 黄色工程安全帽 -->
          <path d="M44 58 C46 32, 114 32, 116 58 Z" fill="url(#cyHat)" stroke="${INK}" stroke-width="2.6"/>
          <rect x="38" y="54" width="84" height="9" rx="4.5" fill="#FACC15" stroke="${INK}" stroke-width="2.4"/>
          <path d="M81 36 L75 46 H81 L78 53 L87 43 H81 Z" fill="#0284C7" stroke="${INK}" stroke-width="1.4" stroke-linejoin="round"/>
          <!-- 大眼睛 + 腮红 -->
          <g class="toy-eyes">
            <circle cx="64" cy="82" r="6" fill="${INK}"/><circle cx="62" cy="79.5" r="2.2" fill="#FFF"/>
            <circle cx="96" cy="82" r="6" fill="${INK}"/><circle cx="94" cy="79.5" r="2.2" fill="#FFF"/>
          </g>
          <ellipse cx="52" cy="91" rx="5.5" ry="3.2" fill="#FDA4AF" opacity="0.75"/>
          <ellipse cx="108" cy="91" rx="5.5" ry="3.2" fill="#FDA4AF" opacity="0.75"/>
          <path d="M74 91 Q80 96 86 91" stroke="${INK}" stroke-width="2.2" stroke-linecap="round"/>
          <!-- 手捧发光水电能量球 -->
          <circle cx="80" cy="116" r="14" fill="url(#cyOrb)" stroke="${INK}" stroke-width="2.4"/>
          <path d="M81 108 L76 116 H81 L79 124 L86 114 H81 Z" fill="#FFFFFF"/>
        </svg>
      </div>
    `;
  }
  if (id === 'shenhua') {
    // 中国神华 · 矿山小火车公仔（3D 潮玩渐变质感临时款）
    return `
      <div class="toy-figure-wrap toy-wrap-shenhua">
        <span class="toy-ground-shadow" aria-hidden="true"></span>
        <svg class="toy-svg toy-photo toy-photo-cmb" viewBox="0 0 160 156" fill="none" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <radialGradient id="shFace" cx="40%" cy="32%" r="65%">
              <stop offset="0%" stop-color="#FFF7ED"/>
              <stop offset="65%" stop-color="#FED7AA"/>
              <stop offset="100%" stop-color="#FDBA74"/>
            </radialGradient>
            <radialGradient id="shHat" cx="35%" cy="28%" r="68%">
              <stop offset="0%" stop-color="#FDBA74"/>
              <stop offset="55%" stop-color="#EA580C"/>
              <stop offset="100%" stop-color="#9A3412"/>
            </radialGradient>
          </defs>
          <!-- 小靴子 -->
          <ellipse cx="64" cy="136" rx="12" ry="7.5" fill="#1E293B" stroke="${INK}" stroke-width="2.6"/>
          <ellipse cx="96" cy="136" rx="12" ry="7.5" fill="#1E293B" stroke="${INK}" stroke-width="2.6"/>
          <!-- 深蓝矿工背带裤 -->
          <rect x="48" y="88" width="64" height="48" rx="22" fill="#334155" stroke="${INK}" stroke-width="2.8"/>
          <rect x="56" y="92" width="8" height="30" rx="3" fill="#F59E0B"/>
          <rect x="96" y="92" width="8" height="30" rx="3" fill="#F59E0B"/>
          <!-- 小短手 -->
          <ellipse cx="45" cy="108" rx="9" ry="11" transform="rotate(18 45 108)" fill="#475569" stroke="${INK}" stroke-width="2.6"/>
          <ellipse cx="115" cy="108" rx="9" ry="11" transform="rotate(-18 115 108)" fill="#475569" stroke="${INK}" stroke-width="2.6"/>
          <!-- 圆滚滚大头 -->
          <ellipse cx="80" cy="70" rx="39" ry="34" fill="url(#shFace)" stroke="${INK}" stroke-width="2.8"/>
          <!-- 橙色安全帽 + 发光探照灯 -->
          <path d="M40 60 C42 28, 118 28, 120 60 Z" fill="url(#shHat)" stroke="${INK}" stroke-width="2.8"/>
          <rect x="35" y="56" width="90" height="9" rx="4.5" fill="#EA580C" stroke="${INK}" stroke-width="2.4"/>
          <circle cx="80" cy="43" r="10" fill="#FEF08A" stroke="${INK}" stroke-width="2.4"/>
          <circle cx="78" cy="41" r="4" fill="#FFFFFF"/>
          <!-- 眼睛 + 腮红 -->
          <g class="toy-eyes">
            <circle cx="64" cy="77" r="5.8" fill="${INK}"/><circle cx="62" cy="74.5" r="2.1" fill="#FFF"/>
            <circle cx="96" cy="77" r="5.8" fill="${INK}"/><circle cx="94" cy="74.5" r="2.1" fill="#FFF"/>
          </g>
          <ellipse cx="52" cy="86" rx="5.5" ry="3.2" fill="#FDA4AF" opacity="0.8"/>
          <ellipse cx="108" cy="86" rx="5.5" ry="3.2" fill="#FDA4AF" opacity="0.8"/>
          <path d="M74 86 Q80 91 86 86" stroke="${INK}" stroke-width="2.2" stroke-linecap="round"/>
          <!-- 怀抱迷你运煤小火车 -->
          <g transform="translate(56, 102)">
            <rect x="0" y="6" width="48" height="22" rx="6" fill="#DC2E24" stroke="${INK}" stroke-width="2.4"/>
            <rect x="26" y="0" width="18" height="12" rx="3" fill="#1E293B" stroke="${INK}" stroke-width="2"/>
            <rect x="6" y="0" width="8" height="8" rx="2" fill="#1E293B" stroke="${INK}" stroke-width="2"/>
            <circle cx="12" cy="28" r="5" fill="#FACC15" stroke="${INK}" stroke-width="2"/>
            <circle cx="36" cy="28" r="5" fill="#FACC15" stroke="${INK}" stroke-width="2"/>
          </g>
        </svg>
      </div>
    `;
  }
  if (id === 'tencent') {
    // 腾讯控股 · 企鹅云端小公仔（3D 潮玩渐变质感临时款，去商标原创）
    return `
      <div class="toy-figure-wrap toy-wrap-tencent">
        <span class="toy-ground-shadow" aria-hidden="true"></span>
        <svg class="toy-svg toy-photo toy-photo-wuliangye" viewBox="0 0 160 156" fill="none" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <radialGradient id="txBody" cx="35%" cy="25%" r="72%">
              <stop offset="0%" stop-color="#334155"/>
              <stop offset="65%" stop-color="#1E293B"/>
              <stop offset="100%" stop-color="#0F172A"/>
            </radialGradient>
            <radialGradient id="txCloud" cx="35%" cy="30%" r="65%">
              <stop offset="0%" stop-color="#FFFFFF"/>
              <stop offset="65%" stop-color="#BAE6FD"/>
              <stop offset="100%" stop-color="#38BDF8"/>
            </radialGradient>
          </defs>
          <!-- 小橘脚丫 -->
          <ellipse cx="64" cy="136" rx="13" ry="7" fill="#F59E0B" stroke="${INK}" stroke-width="2.6"/>
          <ellipse cx="96" cy="136" rx="13" ry="7" fill="#F59E0B" stroke="${INK}" stroke-width="2.6"/>
          <!-- 圆胖企鹅身体 -->
          <ellipse cx="80" cy="88" rx="44" ry="48" fill="url(#txBody)" stroke="${INK}" stroke-width="2.8"/>
          <ellipse cx="80" cy="96" rx="31" ry="34" fill="#FFFFFF"/>
          <!-- 蓝白头戴式耳机 -->
          <path d="M36 74 C36 28, 124 28, 124 74" stroke="#1B4B84" stroke-width="7" stroke-linecap="round"/>
          <rect x="28" y="64" width="13" height="24" rx="6" fill="#38BDF8" stroke="${INK}" stroke-width="2.4"/>
          <rect x="119" y="64" width="13" height="24" rx="6" fill="#38BDF8" stroke="${INK}" stroke-width="2.4"/>
          <!-- 大眼睛 + 小嘴 -->
          <g class="toy-eyes">
            <circle cx="65" cy="72" r="6" fill="${INK}"/><circle cx="63" cy="69.5" r="2.2" fill="#FFF"/>
            <circle cx="95" cy="72" r="6" fill="${INK}"/><circle cx="93" cy="69.5" r="2.2" fill="#FFF"/>
          </g>
          <ellipse cx="53" cy="80" rx="5" ry="3" fill="#FDA4AF" opacity="0.8"/>
          <ellipse cx="107" cy="80" rx="5" ry="3" fill="#FDA4AF" opacity="0.8"/>
          <path d="M72 80 Q80 88 88 80 Q80 76 72 80 Z" fill="#F59E0B" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>
          <!-- 经典复古红围巾 -->
          <rect x="44" y="89" width="72" height="12" rx="6" fill="#DC2E24" stroke="${INK}" stroke-width="2.4"/>
          <path d="M96 98 L108 118 L94 120 L88 100 Z" fill="#DC2E24" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>
          <!-- 怀抱发光云朵 -->
          <path d="M60 122 C54 122, 52 114, 58 111 C58 104, 68 101, 74 106 C79 100, 91 103, 91 111 C97 112, 97 122, 90 122 Z" fill="url(#txCloud)" stroke="${INK}" stroke-width="2.2"/>
        </svg>
      </div>
    `;
  }
  if (id === 'yili') {
    // 伊利股份 · 草原牧场奶牛公仔（3D 潮玩渐变质感临时款）
    return `
      <div class="toy-figure-wrap toy-wrap-yili">
        <span class="toy-ground-shadow" aria-hidden="true"></span>
        <svg class="toy-svg toy-photo toy-photo-moutai" viewBox="0 0 160 156" fill="none" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <radialGradient id="ylBody" cx="38%" cy="30%" r="68%">
              <stop offset="0%" stop-color="#FFFFFF"/>
              <stop offset="75%" stop-color="#F8FAFC"/>
              <stop offset="100%" stop-color="#E2E8F0"/>
            </radialGradient>
            <radialGradient id="ylHat" cx="40%" cy="28%" r="68%">
              <stop offset="0%" stop-color="#FEF9C3"/>
              <stop offset="65%" stop-color="#FCD34D"/>
              <stop offset="100%" stop-color="#D97706"/>
            </radialGradient>
          </defs>
          <!-- 小牛蹄 -->
          <ellipse cx="64" cy="136" rx="11" ry="7" fill="#3F3F46" stroke="${INK}" stroke-width="2.6"/>
          <ellipse cx="96" cy="136" rx="11" ry="7" fill="#3F3F46" stroke="${INK}" stroke-width="2.6"/>
          <!-- 绿色牧场背带裤 -->
          <rect x="48" y="88" width="64" height="48" rx="22" fill="#16A34A" stroke="${INK}" stroke-width="2.8"/>
          <rect x="57" y="90" width="7" height="28" rx="3" fill="#DCFCE7"/>
          <rect x="96" y="90" width="7" height="28" rx="3" fill="#DCFCE7"/>
          <!-- 小牛耳 -->
          <ellipse cx="38" cy="64" rx="13" ry="7" transform="rotate(-22 38 64)" fill="#FFFFFF" stroke="${INK}" stroke-width="2.6"/>
          <ellipse cx="122" cy="64" rx="13" ry="7" transform="rotate(22 122 64)" fill="${INK}" stroke="${INK}" stroke-width="2.6"/>
          <!-- 奶牛大头 + 奶牛斑 -->
          <ellipse cx="80" cy="70" rx="40" ry="33" fill="url(#ylBody)" stroke="${INK}" stroke-width="2.8"/>
          <path d="M84 38 C100 36, 114 46, 117 58 C105 60, 96 54, 84 38 Z" fill="${INK}"/>
          <!-- 草原草帽 + 红丝带 -->
          <ellipse cx="80" cy="44" rx="42" ry="9" fill="url(#ylHat)" stroke="${INK}" stroke-width="2.6"/>
          <path d="M54 43 C58 24, 102 24, 106 43 Z" fill="url(#ylHat)" stroke="${INK}" stroke-width="2.6"/>
          <path d="M56 39 H104" stroke="#DC2E24" stroke-width="4"/>
          <!-- 大眼睛 + 粉鼻头 -->
          <g class="toy-eyes">
            <circle cx="64" cy="69" r="5.6" fill="${INK}"/><circle cx="62" cy="66.8" r="2.1" fill="#FFF"/>
            <circle cx="96" cy="69" r="5.6" fill="${INK}"/><circle cx="94" cy="66.8" r="2.1" fill="#FFF"/>
          </g>
          <ellipse cx="80" cy="86" rx="20" ry="11.5" fill="#F9A8B8" stroke="${INK}" stroke-width="2.4"/>
          <ellipse cx="73" cy="84.5" rx="2.4" ry="3.2" fill="#BE5A6E"/>
          <ellipse cx="87" cy="84.5" rx="2.4" ry="3.2" fill="#BE5A6E"/>
          <!-- 怀抱纯牛奶瓶 -->
          <g transform="translate(68, 102)">
            <rect x="0" y="6" width="24" height="28" rx="7" fill="#FFFFFF" stroke="${INK}" stroke-width="2.4"/>
            <rect x="4" y="0" width="16" height="7" rx="3" fill="#38BDF8" stroke="${INK}" stroke-width="2"/>
            <rect x="2" y="15" width="20" height="10" fill="#BAE6FD"/>
          </g>
        </svg>
      </div>
    `;
  }
  return '';
}

function _legacyRenderCollectibleToySVG(id) {
  if (id === 'moutai') {
    // 酱香小牛：红色瓶盖贝雷帽 + 红金绶带 + 手捧金色小酒杯飘酒香
    return cowToy({
      id,
      delay: 0,
      back: `
        <g class="toy-ribbon">
          <path d="M60 94 C46 98, 40 108, 33 118 C43 117, 50 112, 57 105 Z" fill="#DC2E24" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>
          <path d="M53 101 C46 106, 42 111, 38 116" stroke="#FDE68A" stroke-width="1.6" stroke-linecap="round"/>
        </g>`,
      outfit: `
        <path d="M48 93 L58 87 L114 121 L106 131 Z" fill="#DC2E24"/>
        <path d="M53 91 L110 126" stroke="#FDE68A" stroke-width="2"/>
        <circle cx="80" cy="108" r="6" fill="#FBBF24" stroke="${INK}" stroke-width="2"/>
        <path d="M80 104.5 L81.2 107 L83.8 107.3 L81.8 109 L82.4 111.6 L80 110.3 L77.6 111.6 L78.2 109 L76.2 107.3 L78.8 107 Z" fill="#FFFBEB"/>`,
      hat: `
        <path d="M58 40 C57 25, 69 18, 82 19 C96 20, 104 28, 102 40 Q80 33 58 40 Z" fill="#DC2E24" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round"/>
        <path d="M59 39 Q80 32.5 101 39" stroke="#FBBF24" stroke-width="3.2" stroke-linecap="round"/>
        <ellipse cx="72" cy="27" rx="5" ry="2.5" transform="rotate(-18 72 27)" fill="#FCA5A5" opacity="0.75"/>
        <circle cx="82" cy="17" r="4.2" fill="#FBBF24" stroke="${INK}" stroke-width="2.2"/>`,
      hand: `
        <g class="toy-steam-1"><path d="M118 92 C121 85, 114 80, 118 73" stroke="#F59E0B" stroke-width="2.2" stroke-linecap="round" opacity="0.75"/></g>
        <g class="toy-steam-2"><path d="M124 94 C127 88, 121 84, 124 78" stroke="#DC2E24" stroke-width="1.8" stroke-linecap="round" opacity="0.6"/></g>
        <g transform="translate(118, 104)">
          <path d="M-7 -4 H7 L5 5 C4.5 8, -4.5 8, -5 5 Z" fill="#FBBF24" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>
          <ellipse cx="0" cy="-4" rx="7" ry="2.3" fill="#FEF3C7" stroke="${INK}" stroke-width="1.8"/>
          <path d="M-3 9.5 H3" stroke="${INK}" stroke-width="2.2" stroke-linecap="round"/>
        </g>`,
    });
  }

  if (id === 'wuliangye') {
    // 五粮小牛：金色小皇冠 + 红金腰封 + 怀抱五谷麦穗 + 闪烁星芒
    return cowToy({
      id,
      delay: -0.8,
      outfit: `
        <rect x="50" y="106" width="60" height="10" fill="#DC2E24"/>
        <path d="M50 111 H110" stroke="#FDE047" stroke-width="2"/>
        <circle cx="80" cy="111" r="4" fill="#FBBF24" stroke="${INK}" stroke-width="1.8"/>`,
      hat: `
        <path d="M63 38 L59 20 L71 28 L80 15 L89 28 L101 20 L97 38 Q80 34 63 38 Z" fill="#FBBF24" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round"/>
        <circle cx="80" cy="30" r="3.4" fill="#DC2E24" stroke="${INK}" stroke-width="1.8"/>
        <circle cx="68" cy="33" r="2" fill="#38BDF8"/>
        <circle cx="92" cy="33" r="2" fill="#38BDF8"/>`,
      hand: `
        <g transform="translate(117, 98) rotate(16)">
          <path d="M0 18 L0 -12" stroke="#B45309" stroke-width="2.4" stroke-linecap="round"/>
          <ellipse cx="-4" cy="-7" rx="3.2" ry="5" transform="rotate(-25 -4 -7)" fill="#FBBF24" stroke="${INK}" stroke-width="1.8"/>
          <ellipse cx="4" cy="-7" rx="3.2" ry="5" transform="rotate(25 4 -7)" fill="#FBBF24" stroke="${INK}" stroke-width="1.8"/>
          <ellipse cx="-4" cy="2" rx="3.2" ry="5" transform="rotate(-25 -4 2)" fill="#F59E0B" stroke="${INK}" stroke-width="1.8"/>
          <ellipse cx="4" cy="2" rx="3.2" ry="5" transform="rotate(25 4 2)" fill="#F59E0B" stroke="${INK}" stroke-width="1.8"/>
        </g>`,
      extra: `
        <g class="toy-sparkle">
          <path d="M28 40 L30.5 46 L36 48.5 L30.5 51 L28 57 L25.5 51 L20 48.5 L25.5 46 Z" fill="#F59E0B"/>
        </g>
        <g class="toy-sparkle" style="animation-delay:-1.2s">
          <path d="M134 32 L136 36.5 L140.5 38.5 L136 40.5 L134 45 L132 40.5 L127.5 38.5 L132 36.5 Z" fill="#EF4444"/>
        </g>`,
    });
  }

  if (id === 'cmb') {
    // 招财小牛：钴蓝银行家小马甲 + 复古红领结 + 头顶悬浮金币
    return cowToy({
      id,
      delay: -1.5,
      outfit: `
        <path d="M52 90 L77 99 L77 132 L48 132 Z" fill="#1B4B84"/>
        <path d="M108 90 L83 99 L83 132 L112 132 Z" fill="#1B4B84"/>
        <circle cx="72" cy="112" r="1.8" fill="#FBBF24"/>
        <circle cx="72" cy="120" r="1.8" fill="#FBBF24"/>
        <circle cx="88" cy="112" r="1.8" fill="#FBBF24"/>
        <circle cx="88" cy="120" r="1.8" fill="#FBBF24"/>`,
      hand: `
        <g transform="translate(116, 106)">
          <ellipse cx="0" cy="6" rx="7" ry="2.6" fill="#D97706" stroke="${INK}" stroke-width="1.8"/>
          <ellipse cx="0" cy="2" rx="7" ry="2.6" fill="#F59E0B" stroke="${INK}" stroke-width="1.8"/>
          <ellipse cx="0" cy="-2" rx="7" ry="2.6" fill="#FBBF24" stroke="${INK}" stroke-width="1.8"/>
        </g>`,
      extra: `
        <path d="M80 99 L68 93 V105 Z" fill="#DC2E24" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>
        <path d="M80 99 L92 93 V105 Z" fill="#DC2E24" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>
        <circle cx="80" cy="99" r="3.6" fill="#FBBF24" stroke="${INK}" stroke-width="2"/>
        <g class="toy-coin-float">
          <circle cx="80" cy="16" r="11" fill="#FBBF24" stroke="${INK}" stroke-width="2.6"/>
          <circle cx="80" cy="16" r="7" stroke="#D97706" stroke-width="1.6"/>
          <rect x="77" y="13" width="6" height="6" rx="1" fill="#FFFBEB" stroke="${INK}" stroke-width="1.6"/>
        </g>`,
    });
  }

  // midea：清风小牛：迷你空调小帽 + 天蓝工装背带裤 + 胸前旋转清风扇
  return cowToy({
    id,
    delay: -2.1,
    outfit: `
      <rect x="50" y="106" width="60" height="30" fill="#38BDF8"/>
      <path d="M64 88 L67 106 M96 88 L93 106" stroke="#0284C7" stroke-width="4" stroke-linecap="round"/>
      <circle cx="67" cy="106" r="2" fill="#FFFFFF" stroke="${INK}" stroke-width="1.2"/>
      <circle cx="93" cy="106" r="2" fill="#FFFFFF" stroke="${INK}" stroke-width="1.2"/>
      <g transform="translate(80, 117)">
        <circle cx="0" cy="0" r="7.5" fill="#E0F2FE" stroke="${INK}" stroke-width="1.8"/>
        <g class="toy-fan-spin">
          <path d="M0 -5.5 C2.4 -4, 2.4 -1, 0 0 C-2.4 -1, -2.4 -4, 0 -5.5 Z" fill="#1B4B84"/>
          <path d="M5.5 0 C4 2.4, 1 2.4, 0 0 C1 -2.4, 4 -2.4, 5.5 0 Z" fill="#38BDF8"/>
          <path d="M0 5.5 C-2.4 4, -2.4 1, 0 0 C2.4 1, 2.4 4, 0 5.5 Z" fill="#1B4B84"/>
          <path d="M-5.5 0 C-4 -2.4, -1 -2.4, 0 0 C-1 2.4, -4 2.4, -5.5 0 Z" fill="#38BDF8"/>
        </g>
      </g>`,
    hat: `
      <rect x="57" y="22" width="46" height="16" rx="6" fill="#FFFFFF" stroke="${INK}" stroke-width="2.6"/>
      <path d="M62 33 H98" stroke="#94A3B8" stroke-width="1.8" stroke-linecap="round"/>
      <circle cx="96" cy="27" r="1.8" fill="#22C55E"/>`,
    hand: `
      <g transform="translate(117, 104) rotate(-14)">
        <rect x="-4" y="-8" width="8" height="15" rx="3" fill="#F8FAFC" stroke="${INK}" stroke-width="1.8"/>
        <circle cx="0" cy="-3.5" r="1.6" fill="#38BDF8"/>
        <path d="M-1.8 1.5 H1.8" stroke="#94A3B8" stroke-width="1.4" stroke-linecap="round"/>
      </g>`,
    extra: `
      <g class="toy-breeze">
        <path d="M106 30 Q118 26 126 31" stroke="#38BDF8" stroke-width="2.4" stroke-linecap="round"/>
        <path d="M106 37 Q120 34 130 39" stroke="#60A5FA" stroke-width="2" stroke-linecap="round" opacity="0.75"/>
      </g>`,
  });
}

// =========================================================
// 2. 弹窗大图：实景微缩风物动图（带群山/河流/云雾/蒸汽流动）
// =========================================================
export function renderScenicDioramaSVG(id) {
  if (id === 'moutai') {
    // 贵州茅台：赤水河 + 茅台镇错落酒厂 + 四周云雾喀斯特群山 + 陶坛酒库 + 流动河水与酿酒蒸汽
    return `
      <svg class="scenic-svg" viewBox="0 0 360 215" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="mtSky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#FDE6C4"/>
            <stop offset="52%" stop-color="#FFF5E6"/>
            <stop offset="100%" stop-color="#E6EFEA"/>
          </linearGradient>
          <radialGradient id="mtSun" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stop-color="#FFFBEB"/>
            <stop offset="60%" stop-color="#FDE68A" stop-opacity="0.7"/>
            <stop offset="100%" stop-color="#FDE68A" stop-opacity="0"/>
          </radialGradient>
          <linearGradient id="mtFarMtn" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#6B9080"/>
            <stop offset="100%" stop-color="#A4C3B2"/>
          </linearGradient>
          <linearGradient id="mtMidMtn" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#3A6B5C"/>
            <stop offset="100%" stop-color="#639683"/>
          </linearGradient>
          <linearGradient id="mtNearHill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#2D5A47"/>
            <stop offset="100%" stop-color="#1E3F32"/>
          </linearGradient>
          <linearGradient id="chishuiRiver" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#4A9B8E"/>
            <stop offset="48%" stop-color="#3B827A"/>
            <stop offset="100%" stop-color="#8B6F4E"/>
          </linearGradient>
        </defs>

        <!-- 暖金晨曦天空 -->
        <rect width="360" height="215" fill="url(#mtSky)"/>
        <circle cx="272" cy="46" r="46" fill="url(#mtSun)"/>
        <circle cx="272" cy="46" r="14" fill="#FFFBEB" opacity="0.92"/>

        <!-- 远景：四周环绕的黔北喀斯特群山 -->
        <path d="M-10 128 Q35 66 78 96 Q116 54 162 92 Q208 48 258 88 Q305 56 370 105 L370 165 L-10 165 Z" fill="url(#mtFarMtn)" opacity="0.72"/>

        <!-- 漂浮山谷晨雾（慢速横移） -->
        <g class="scene-mist-slow">
          <ellipse cx="95" cy="94" rx="72" ry="13" fill="#FFFFFF" opacity="0.52"/>
          <ellipse cx="255" cy="86" rx="84" ry="14" fill="#FFFFFF" opacity="0.46"/>
        </g>

        <!-- 中景：左右合抱的青山河谷 -->
        <path d="M-10 142 Q42 74 102 108 Q144 128 176 138 L-10 175 Z" fill="url(#mtMidMtn)"/>
        <path d="M370 146 Q314 72 248 112 Q212 132 184 140 L370 175 Z" fill="url(#mtMidMtn)"/>

        <!-- 茅台镇梯田式古风酿酒厂群（依山傍河错落分布） -->
        <!-- 左岸酒坊群 -->
        <g>
          <!-- 上层酒坊 -->
          <rect x="46" y="96" width="38" height="24" rx="1" fill="#F8F5EE" stroke="#334155" stroke-width="1.2"/>
          <path d="M41 97 L65 86 L89 97 Z" fill="#334155"/>
          <rect x="53" y="103" width="5" height="7" fill="#92400E" opacity="0.7"/>
          <rect x="63" y="103" width="5" height="7" fill="#92400E" opacity="0.7"/>
          <rect x="73" y="103" width="5" height="7" fill="#92400E" opacity="0.7"/>

          <!-- 中层大酿酒车间（飞檐红柱白墙） -->
          <rect x="20" y="114" width="54" height="30" rx="1.5" fill="#FFFDF9" stroke="#334155" stroke-width="1.3"/>
          <path d="M14 115 Q47 100 80 115 L76 120 L18 120 Z" fill="#1E293B"/>
          <rect x="26" y="124" width="6" height="10" rx="1" fill="#B91C1C" opacity="0.8"/>
          <rect x="38" y="124" width="6" height="10" rx="1" fill="#B91C1C" opacity="0.8"/>
          <rect x="50" y="124" width="6" height="10" rx="1" fill="#B91C1C" opacity="0.8"/>
          <rect x="62" y="124" width="6" height="10" rx="1" fill="#B91C1C" opacity="0.8"/>

          <!-- 临河制曲楼 -->
          <rect x="82" y="116" width="44" height="26" rx="1.5" fill="#FAF7F0" stroke="#334155" stroke-width="1.2"/>
          <path d="M77 117 L104 106 L131 117 Z" fill="#334155"/>
          <rect x="90" y="124" width="8" height="10" fill="#B45309" opacity="0.75"/>
          <rect x="108" y="124" width="8" height="10" fill="#B45309" opacity="0.75"/>
        </g>

        <!-- 右岸茅台镇酒厂群 -->
        <g>
          <rect x="242" y="104" width="42" height="26" rx="1.5" fill="#FFFDF9" stroke="#334155" stroke-width="1.2"/>
          <path d="M236 105 L263 94 L290 105 Z" fill="#334155"/>
          <rect x="250" y="113" width="6" height="9" fill="#B91C1C" opacity="0.78"/>
          <rect x="262" y="113" width="6" height="9" fill="#B91C1C" opacity="0.78"/>
          <rect x="274" y="113" width="6" height="9" fill="#B91C1C" opacity="0.78"/>

          <rect x="288" y="116" width="48" height="28" rx="1.5" fill="#F8F5EE" stroke="#334155" stroke-width="1.2"/>
          <path d="M283 117 Q312 104 341 117 Z" fill="#1E293B"/>
          <rect x="296" y="125" width="7" height="9" fill="#92400E" opacity="0.75"/>
          <rect x="310" y="125" width="7" height="9" fill="#92400E" opacity="0.75"/>
          <rect x="323" y="125" width="7" height="9" fill="#92400E" opacity="0.75"/>
        </g>

        <!-- 酿酒车间升腾的氤氲蒸汽（向上飘动动效） -->
        <g class="scene-steam">
          <path d="M44 102 C38 92, 50 84, 44 74" stroke="#FFFFFF" stroke-width="4" stroke-linecap="round" opacity="0.65"/>
          <path d="M104 104 C99 95, 110 88, 105 79" stroke="#FFFFFF" stroke-width="3.5" stroke-linecap="round" opacity="0.58"/>
          <path d="M262 93 C257 84, 268 77, 262 67" stroke="#FFFFFF" stroke-width="3.8" stroke-linecap="round" opacity="0.62"/>
        </g>

        <!-- 蜿蜒流淌的赤水河 -->
        <path d="M174 134 C156 146, 134 156, 98 166 C56 178, 16 188, -10 215 L370 215 C340 192, 286 176, 232 162 C202 154, 186 144, 182 134 Z"
              fill="url(#chishuiRiver)"/>

        <!-- 跨河古风小石拱桥 -->
        <g>
          <path d="M142 152 Q180 137 218 152 L218 158 Q180 146 142 158 Z" fill="#E7E2D5" stroke="#475569" stroke-width="1.2"/>
          <path d="M164 154 Q180 145 196 154" fill="none" stroke="#334155" stroke-width="1.2"/>
        </g>

        <!-- 赤水河流动波光（横向流动动效） -->
        <g class="scene-water-flow">
          <path d="M148 168 Q166 164 184 168" stroke="#E0F2FE" stroke-width="2" stroke-linecap="round" opacity="0.7"/>
          <path d="M96 184 Q122 179 148 184" stroke="#FEF3C7" stroke-width="2.2" stroke-linecap="round" opacity="0.65"/>
          <path d="M204 182 Q232 178 260 182" stroke="#E0F2FE" stroke-width="2" stroke-linecap="round" opacity="0.6"/>
          <path d="M132 199 Q168 194 204 199" stroke="#FEF3C7" stroke-width="2.2" stroke-linecap="round" opacity="0.58"/>
          <path d="M44 202 Q72 198 100 202" stroke="#FFFFFF" stroke-width="1.8" stroke-linecap="round" opacity="0.5"/>
        </g>

        <!-- 前景两岸翠绿山坡与临河陶坛陈酿院 -->
        <path d="M-10 156 Q48 150 92 174 Q58 192 -10 205 Z" fill="url(#mtNearHill)"/>
        <path d="M370 154 Q306 150 264 176 Q304 194 370 208 Z" fill="url(#mtNearHill)"/>

        <!-- 右下角露台陈酿大陶坛（极具酒厂实感） -->
        <g transform="translate(292, 166)">
          <ellipse cx="10" cy="14" rx="7" ry="8" fill="#9A4E2A" stroke="#451A03" stroke-width="1.2"/>
          <rect x="6" y="4" width="8" height="3.5" rx="1" fill="#DC2E24"/>
          <ellipse cx="26" cy="16" rx="7.5" ry="8.5" fill="#B45B32" stroke="#451A03" stroke-width="1.2"/>
          <rect x="22" y="5.5" width="8" height="3.5" rx="1" fill="#DC2E24"/>
          <ellipse cx="42" cy="18" rx="7.5" ry="8.5" fill="#9A4E2A" stroke="#451A03" stroke-width="1.2"/>
          <rect x="38" y="7.5" width="8" height="3.5" rx="1" fill="#DC2E24"/>
        </g>

        <!-- 左下角翠树点缀 -->
        <circle cx="24" cy="164" r="12" fill="#1F4E3D"/>
        <circle cx="38" cy="170" r="10" fill="#2D6A4F"/>
        <circle cx="14" cy="176" r="11" fill="#2D6A4F"/>
      </svg>
    `;
  }

  if (id === 'wuliangye') {
    // 宜宾三江口 · 酿酒生态园：三江汇流 + 翠绿川南丘陵 + 飞檐酒阁 + 金色高粱粮田
    return `
      <svg class="scenic-svg" viewBox="0 0 360 215" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="wlySky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#DBEAFE"/>
            <stop offset="60%" stop-color="#FEF9C3"/>
            <stop offset="100%" stop-color="#ECFCCB"/>
          </linearGradient>
          <linearGradient id="wlyRiver" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#38BDF8"/>
            <stop offset="100%" stop-color="#0284C7"/>
          </linearGradient>
        </defs>
        <rect width="360" height="215" fill="url(#wlySky)"/>
        <circle cx="88" cy="48" r="16" fill="#FEF08A" opacity="0.9"/>

        <!-- 飘动云朵 -->
        <g class="scene-mist-slow">
          <ellipse cx="165" cy="46" rx="44" ry="11" fill="#FFFFFF" opacity="0.72"/>
          <ellipse cx="295" cy="58" rx="52" ry="12" fill="#FFFFFF" opacity="0.65"/>
        </g>

        <!-- 川南远山 -->
        <path d="M-10 132 Q60 74 135 112 Q205 68 278 104 Q326 84 370 116 L370 160 L-10 160 Z" fill="#65A30D" opacity="0.45"/>
        <path d="M-10 146 Q74 96 164 134 L-10 175 Z" fill="#4D7C0F" opacity="0.78"/>
        <path d="M370 144 Q282 88 198 134 L370 178 Z" fill="#3F6212" opacity="0.82"/>

        <!-- 飞檐酿酒楼阁 -->
        <g transform="translate(226, 76)">
          <rect x="12" y="34" width="54" height="28" fill="#FFFBEB" stroke="#334155" stroke-width="1.2"/>
          <path d="M4 35 L39 18 L74 35 Z" fill="#DC2E24"/>
          <path d="M12 22 L39 7 L66 22 Z" fill="#F59E0B"/>
          <circle cx="39" cy="5" r="3" fill="#FDE047"/>
          <rect x="22" y="42" width="7" height="12" fill="#B45309" opacity="0.75"/>
          <rect x="35" y="42" width="7" height="12" fill="#B45309" opacity="0.75"/>
          <rect x="48" y="42" width="7" height="12" fill="#B45309" opacity="0.75"/>
        </g>

        <!-- 酿酒蒸汽 -->
        <g class="scene-steam">
          <path d="M248 90 C244 82, 254 75, 249 66" stroke="#FFFFFF" stroke-width="3.2" stroke-linecap="round" opacity="0.65"/>
        </g>

        <!-- 三江汇流河面 -->
        <path d="M150 132 L198 132 L370 215 L-10 215 Z" fill="url(#wlyRiver)"/>
        <g class="scene-water-flow">
          <path d="M138 164 Q168 159 198 164" stroke="#E0F2FE" stroke-width="2.2" stroke-linecap="round" opacity="0.75"/>
          <path d="M88 186 Q128 181 168 186" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round" opacity="0.65"/>
          <path d="M206 188 Q242 183 278 188" stroke="#FEF9C3" stroke-width="2.2" stroke-linecap="round" opacity="0.65"/>
        </g>

        <!-- 前景金色五粮梯田 -->
        <path d="M-10 162 Q68 158 112 196 L-10 215 Z" fill="#EAB308"/>
        <path d="M370 160 Q296 158 252 198 L370 215 Z" fill="#65A30D"/>
      </svg>
    `;
  }

  if (id === 'cmb') {
    // 深圳湾 · 金融海岸线：金色暖阳 + 玻璃幕墙总部天际线 + 碧波海湾 + 帆影
    return `
      <svg class="scenic-svg" viewBox="0 0 360 215" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="cmbSky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#93C5FD"/>
            <stop offset="55%" stop-color="#DBEAFE"/>
            <stop offset="100%" stop-color="#FEF3C7"/>
          </linearGradient>
          <linearGradient id="cmbSea" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#1D4ED8"/>
            <stop offset="100%" stop-color="#0EA5E9"/>
          </linearGradient>
        </defs>
        <rect width="360" height="215" fill="url(#cmbSky)"/>
        <circle cx="288" cy="54" r="20" fill="#FEF08A" opacity="0.9"/>

        <g class="scene-mist-slow">
          <ellipse cx="96" cy="48" rx="48" ry="11" fill="#FFFFFF" opacity="0.7"/>
          <ellipse cx="220" cy="40" rx="38" ry="9" fill="#FFFFFF" opacity="0.6"/>
        </g>

        <!-- 远景海岸山脉 -->
        <path d="M-10 142 Q90 108 180 132 Q270 112 370 138 L370 156 L-10 156 Z" fill="#60A5FA" opacity="0.45"/>

        <!-- 深圳湾现代玻璃金融塔楼群 -->
        <g>
          <rect x="44" y="88" width="26" height="62" rx="2" fill="#3B82F6" opacity="0.8"/>
          <rect x="76" y="70" width="30" height="80" rx="2" fill="#1E40AF"/>
          <rect x="114" y="54" width="38" height="96" rx="3" fill="#1B4B84" stroke="#93C5FD" stroke-width="1"/>
          <path d="M122 66 H144 M122 78 H144 M122 90 H144 M122 102 H144 M122 114 H144" stroke="#BAE6FD" stroke-width="2" opacity="0.65"/>
          <rect x="160" y="64" width="32" height="86" rx="2" fill="#2563EB"/>
          <rect x="198" y="80" width="28" height="70" rx="2" fill="#1E3A8A"/>
          <rect x="234" y="92" width="24" height="58" rx="2" fill="#3B82F6" opacity="0.85"/>
        </g>

        <!-- 碧波深圳湾海面 -->
        <rect x="0" y="148" width="360" height="67" fill="url(#cmbSea)"/>
        <!-- 阳光金色海面倒影与波光 -->
        <g class="scene-water-flow">
          <path d="M248 164 H312" stroke="#FEF08A" stroke-width="3" stroke-linecap="round" opacity="0.85"/>
          <path d="M262 178 H302" stroke="#FEF08A" stroke-width="2.4" stroke-linecap="round" opacity="0.7"/>
          <path d="M46 172 H102" stroke="#BAE6FD" stroke-width="2.2" stroke-linecap="round" opacity="0.65"/>
          <path d="M132 190 H196" stroke="#E0F2FE" stroke-width="2.4" stroke-linecap="round" opacity="0.65"/>
        </g>

        <!-- 白色帆影 -->
        <g class="scene-sail">
          <path d="M214 166 L224 148 L228 166 Z" fill="#FFFFFF"/>
          <path d="M210 166 H232 L228 170 H214 Z" fill="#DC2E24"/>
        </g>
      </svg>
    `;
  }

  if (id === 'cypc') {
    return `
      <svg class="scenic-svg" viewBox="0 0 360 215" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="cySky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#99F6E4"/>
            <stop offset="65%" stop-color="#ECFEFF"/>
            <stop offset="100%" stop-color="#CCFBF1"/>
          </linearGradient>
        </defs>
        <rect width="360" height="215" fill="url(#cySky)"/>
        <path d="M-10 132 L78 54 L158 118 L244 48 L370 124 L370 215 L-10 215 Z" fill="#0F766E" opacity="0.45"/>
        <path d="M-10 148 L96 86 L184 136 L282 78 L370 142 L370 215 L-10 215 Z" fill="#115E59" opacity="0.65"/>
        <!-- 三峡大坝 -->
        <rect x="64" y="106" width="232" height="44" rx="4" fill="#E2E8F0" stroke="#1E293B" stroke-width="1.8"/>
        <g fill="#38BDF8" opacity="0.85">
          <rect x="92" y="114" width="18" height="36" rx="2"/>
          <rect x="134" y="114" width="18" height="36" rx="2"/>
          <rect x="176" y="114" width="18" height="36" rx="2"/>
          <rect x="218" y="114" width="18" height="36" rx="2"/>
        </g>
        <rect x="0" y="148" width="360" height="67" fill="#0EA5E9" opacity="0.72"/>
        <g class="scene-water-flow">
          <path d="M24 170 Q92 162 160 170 T296 170" fill="none" stroke="#E0F2FE" stroke-width="3" stroke-linecap="round"/>
          <path d="M54 190 Q122 182 190 190 T326 190" fill="none" stroke="#FFFFFF" stroke-width="2.4" stroke-linecap="round" opacity="0.75"/>
        </g>
      </svg>
    `;
  }

  if (id === 'shenhua') {
    return `
      <svg class="scenic-svg" viewBox="0 0 360 215" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="shSky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#FDE68A"/>
            <stop offset="65%" stop-color="#FEF3C7"/>
            <stop offset="100%" stop-color="#E2E8F0"/>
          </linearGradient>
        </defs>
        <rect width="360" height="215" fill="url(#shSky)"/>
        <circle cx="294" cy="48" r="20" fill="#F59E0B" opacity="0.8"/>
        <path d="M-10 142 Q96 96 196 128 Q284 94 370 132 L370 215 L-10 215 Z" fill="#64748B" opacity="0.55"/>
        <path d="M-10 156 Q114 120 228 148 Q308 128 370 152 L370 215 L-10 215 Z" fill="#334155"/>
        <!-- 运煤铁路与车厢 -->
        <line x1="0" y1="176" x2="360" y2="176" stroke="#0F172A" stroke-width="4"/>
        <g class="scene-sail">
          <rect x="64" y="148" width="52" height="24" rx="4" fill="#DC2E24" stroke="#18181B" stroke-width="1.8"/>
          <rect x="122" y="152" width="46" height="20" rx="3" fill="#1E293B" stroke="#18181B" stroke-width="1.8"/>
          <rect x="174" y="152" width="46" height="20" rx="3" fill="#1E293B" stroke="#18181B" stroke-width="1.8"/>
          <rect x="226" y="152" width="46" height="20" rx="3" fill="#1E293B" stroke="#18181B" stroke-width="1.8"/>
        </g>
      </svg>
    `;
  }

  if (id === 'tencent') {
    return `
      <svg class="scenic-svg" viewBox="0 0 360 215" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="txSky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#1E3A8A"/>
            <stop offset="65%" stop-color="#2563EB"/>
            <stop offset="100%" stop-color="#93C5FD"/>
          </linearGradient>
        </defs>
        <rect width="360" height="215" fill="url(#txSky)"/>
        <g class="scene-mist-slow">
          <ellipse cx="90" cy="46" rx="44" ry="12" fill="#FFFFFF" opacity="0.22"/>
          <ellipse cx="268" cy="38" rx="52" ry="13" fill="#FFFFFF" opacity="0.18"/>
        </g>
        <!-- 双塔科技园区 + 空中连廊 -->
        <rect x="92" y="54" width="52" height="122" rx="6" fill="#E0F2FE" stroke="#0F172A" stroke-width="1.8"/>
        <rect x="216" y="42" width="52" height="134" rx="6" fill="#DBEAFE" stroke="#0F172A" stroke-width="1.8"/>
        <rect x="144" y="88" width="72" height="18" rx="4" fill="#38BDF8" stroke="#0F172A" stroke-width="1.6"/>
        <rect x="144" y="128" width="72" height="16" rx="4" fill="#60A5FA" stroke="#0F172A" stroke-width="1.6"/>
        <rect x="0" y="174" width="360" height="41" fill="#1D4ED8"/>
        <g class="scene-water-flow">
          <path d="M24 192 H130 M180 198 H320" stroke="#93C5FD" stroke-width="2.5" stroke-linecap="round" opacity="0.7"/>
        </g>
      </svg>
    `;
  }

  if (id === 'yili') {
    return `
      <svg class="scenic-svg" viewBox="0 0 360 215" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="ylSky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#7DD3FC"/>
            <stop offset="62%" stop-color="#E0F2FE"/>
            <stop offset="100%" stop-color="#DCFCE7"/>
          </linearGradient>
        </defs>
        <rect width="360" height="215" fill="url(#ylSky)"/>
        <g class="scene-mist-slow">
          <ellipse cx="84" cy="44" rx="42" ry="13" fill="#FFFFFF" opacity="0.9"/>
          <ellipse cx="264" cy="36" rx="52" ry="14" fill="#FFFFFF" opacity="0.88"/>
        </g>
        <!-- 呼伦贝尔大草原 -->
        <path d="M-10 134 Q90 96 184 128 Q276 94 370 126 L370 215 L-10 215 Z" fill="#4ADE80"/>
        <path d="M-10 158 Q112 128 228 156 Q310 138 370 156 L370 215 L-10 215 Z" fill="#22C55E"/>
        <!-- 红色牧场谷仓与风车 -->
        <g transform="translate(226, 98)">
          <path d="M0 44 V18 L28 0 L56 18 V44 Z" fill="#DC2E24" stroke="#18181B" stroke-width="1.8"/>
          <rect x="20" y="24" width="16" height="20" fill="#FEF3C7" stroke="#18181B" stroke-width="1.4"/>
        </g>
        <!-- 草原小奶牛剪影 -->
        <g transform="translate(88, 146)">
          <ellipse cx="0" cy="0" rx="16" ry="10" fill="#FFFFFF" stroke="#18181B" stroke-width="1.6"/>
          <circle cx="-6" cy="-2" r="4" fill="#18181B"/>
          <circle cx="14" cy="-5" r="6" fill="#FFFFFF" stroke="#18181B" stroke-width="1.6"/>
        </g>
      </svg>
    `;
  }

  // midea: 佛山顺德 · 灯塔智造园：蓝天白云 + 岭南青山 + 流线型智慧工厂 + 旋转清洁风车 + 清风丝带
  return `
    <svg class="scenic-svg" viewBox="0 0 360 215" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="mdSky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#BAE6FD"/>
          <stop offset="65%" stop-color="#F0F9FF"/>
          <stop offset="100%" stop-color="#ECFDF5"/>
        </linearGradient>
      </defs>
      <rect width="360" height="215" fill="url(#mdSky)"/>

      <g class="scene-mist-slow">
        <ellipse cx="86" cy="48" rx="46" ry="12" fill="#FFFFFF" opacity="0.85"/>
        <ellipse cx="268" cy="42" rx="54" ry="13" fill="#FFFFFF" opacity="0.8"/>
      </g>

      <!-- 岭南翠绿丘陵 -->
      <path d="M-10 152 Q84 94 176 136 Q266 86 370 134 L370 215 L-10 215 Z" fill="#34D399" opacity="0.5"/>
      <path d="M-10 168 Q112 130 220 158 Q298 140 370 162 L370 215 L-10 215 Z" fill="#10B981" opacity="0.65"/>

      <!-- 山脊风力发电机（叶片缓缓转动） -->
      <g transform="translate(296, 108)">
        <line x1="0" y1="0" x2="0" y2="38" stroke="#64748B" stroke-width="2.5"/>
        <g class="toy-fan-spin" style="animation-duration:6s">
          <path d="M0 0 L-3 -22 L3 -22 Z" fill="#FFFFFF" stroke="#64748B" stroke-width="0.8"/>
          <path d="M0 0 L20 10 L17 15 Z" fill="#FFFFFF" stroke="#64748B" stroke-width="0.8"/>
          <path d="M0 0 L-17 15 L-20 10 Z" fill="#FFFFFF" stroke="#64748B" stroke-width="0.8"/>
        </g>
        <circle cx="0" cy="0" r="2.8" fill="#1B4B84"/>
      </g>

      <!-- 现代流线型灯塔智慧工厂 -->
      <g transform="translate(56, 104)">
        <path d="M0 54 V24 Q60 4 120 24 Q180 4 240 24 V54 Z" fill="#FFFFFF" stroke="#1E293B" stroke-width="1.6"/>
        <rect x="14" y="28" width="212" height="14" rx="4" fill="#0284C7" opacity="0.82"/>
        <path d="M24 35 H216" stroke="#BAE6FD" stroke-width="2" stroke-dasharray="10 8"/>
        <rect x="104" y="42" width="32" height="12" fill="#1E293B" opacity="0.85"/>
      </g>

      <!-- 流动的清风空气丝带 -->
      <g class="scene-water-flow">
        <path d="M24 182 Q92 170 160 182 T296 182" fill="none" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round" opacity="0.72"/>
        <path d="M64 196 Q132 186 200 196 T336 196" fill="none" stroke="#E0F2FE" stroke-width="2.4" stroke-linecap="round" opacity="0.6"/>
      </g>
    </svg>
  `;
}

// =========================================================
// 3. 手绘插画风「中国实业资产地图」底图（CASH COW 复古波普五色体系）
// =========================================================
export function renderChinaAtlasSVG(ownedIds, allCompanies) {
  const ownedSet = new Set(ownedIds);

  // 连接线：把已点亮的城市用柔和虚线连成「我的实业版图航线」
  const ownedCoords = ownedIds
    .map((id) => allCompanies[id]?.atlas)
    .filter(Boolean);
  let routeLines = '';
  for (let i = 0; i < ownedCoords.length - 1; i++) {
    const a = ownedCoords[i];
    const b = ownedCoords[i + 1];
    const mx = (a.x + b.x) / 2;
    const my = (a.y + b.y) / 2 - 14;
    routeLines += `<path d="M${a.x} ${a.y} Q${mx} ${my} ${b.x} ${b.y}" fill="none" stroke="#DC2E24" stroke-width="1.6" stroke-dasharray="4 4" opacity="0.45"/>`;
  }

  return `
    <svg class="atlas-map-svg" viewBox="0 0 360 300" fill="none" xmlns="http://www.w3.org/2000/svg" aria-label="中国实业资产地图">
      <defs>
        <linearGradient id="atlasSea" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#EAF3FA"/>
          <stop offset="100%" stop-color="#DCEAF6"/>
        </linearGradient>
        <linearGradient id="atlasLand" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#FDF8EB"/>
          <stop offset="55%" stop-color="#F6EBD3"/>
          <stop offset="100%" stop-color="#EEDFB9"/>
        </linearGradient>
        <pattern id="atlasGrid" width="24" height="24" patternUnits="userSpaceOnUse">
          <path d="M24 0 H0 V24" fill="none" stroke="#1B4B84" stroke-width="0.5" opacity="0.09"/>
        </pattern>
      </defs>

      <!-- 复古海图底色 + 经纬格 -->
      <rect width="360" height="300" fill="url(#atlasSea)"/>
      <rect width="360" height="300" fill="url(#atlasGrid)"/>

      <!-- 海洋手绘波纹 -->
      <g stroke="#1B4B84" stroke-width="1.2" stroke-linecap="round" opacity="0.22">
        <path d="M294 148 Q304 144 314 148 T334 148"/>
        <path d="M306 184 Q316 180 326 184 T344 184"/>
        <path d="M296 266 Q306 262 316 266 T336 266"/>
        <path d="M28 264 Q38 260 48 264 T68 264"/>
      </g>

      <!-- 中国陆地轮廓（手绘圆润插画版）钴蓝硬阴影 -->
      <g transform="translate(3, 4)" opacity="0.22">
        <path d="M62 84 C74 72 94 74 114 82 C132 90 156 94 180 86 C204 78 228 60 248 42 C264 28 286 24 302 36 C318 48 328 66 322 86 C318 98 302 108 290 116 C282 122 280 132 288 142 C298 154 304 170 298 188 C292 204 282 220 272 234 C260 248 242 256 222 258 C206 260 192 254 182 248 C170 242 156 248 142 246 C126 244 112 232 96 224 C78 214 54 206 38 190 C22 174 20 150 28 130 C36 112 48 96 62 84 Z" fill="#1B4B84"/>
      </g>

      <!-- 中国陆地主体 -->
      <path d="M62 84 C74 72 94 74 114 82 C132 90 156 94 180 86 C204 78 228 60 248 42 C264 28 286 24 302 36 C318 48 328 66 322 86 C318 98 302 108 290 116 C282 122 280 132 288 142 C298 154 304 170 298 188 C292 204 282 220 272 234 C260 248 242 256 222 258 C206 260 192 254 182 248 C170 242 156 248 142 246 C126 244 112 232 96 224 C78 214 54 206 38 190 C22 174 20 150 28 130 C36 112 48 96 62 84 Z" fill="url(#atlasLand)" stroke="#18181B" stroke-width="2.2" stroke-linejoin="round"/>

      <!-- 台湾岛 & 海南岛 -->
      <path d="M294 218 C300 214 306 220 304 232 C302 242 296 246 292 242 C288 238 289 224 294 218 Z" fill="#F6EBD3" stroke="#18181B" stroke-width="1.8"/>
      <ellipse cx="218" cy="274" rx="10" ry="6.5" transform="rotate(-12 218 274)" fill="#F6EBD3" stroke="#18181B" stroke-width="1.8"/>

      <!-- 呼伦贝尔大草原绿意晕染 -->
      <ellipse cx="268" cy="68" rx="28" ry="15" fill="#86EFAC" opacity="0.45"/>
      <!-- 西南青山绿意 -->
      <ellipse cx="174" cy="204" rx="24" ry="18" fill="#A7F3D0" opacity="0.38"/>

      <!-- 手绘小山脉（西部青藏/秦岭） -->
      <g stroke="#B49A6E" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" opacity="0.65">
        <path d="M68 158 L78 142 L88 158"/>
        <path d="M84 162 L94 148 L104 162"/>
        <path d="M116 172 L126 158 L136 172"/>
      </g>

      <!-- 手绘小草丛（内蒙古草原） -->
      <g stroke="#43A047" stroke-width="1.4" stroke-linecap="round" opacity="0.65">
        <path d="M244 74 Q246 66 248 74 M246 74 Q250 67 252 74"/>
        <path d="M282 78 Q284 71 286 78 M284 78 Q288 72 290 78"/>
      </g>

      <!-- 黄河 & 长江（水蓝丝带） -->
      <path d="M116 156 C142 152 162 126 188 122 C214 118 230 132 262 134" fill="none" stroke="#60A5FA" stroke-width="2" stroke-linecap="round" opacity="0.6"/>
      <path d="M104 184 C136 186 156 196 186 190 C216 184 244 176 284 174" fill="none" stroke="#38BDF8" stroke-width="2.4" stroke-linecap="round" opacity="0.72"/>

      <!-- 实业航线虚线 -->
      ${routeLines}

      <!-- 复古罗盘（左下角） -->
      <g transform="translate(38, 252)">
        <circle cx="0" cy="0" r="16" fill="#FCFBF7" stroke="#18181B" stroke-width="1.5" opacity="0.92"/>
        <path d="M0 -11 L3.2 0 L0 11 L-3.2 0 Z" fill="#DC2E24" stroke="#18181B" stroke-width="0.9"/>
        <path d="M-11 0 L0 -3.2 L11 0 L0 3.2 Z" fill="#1B4B84" stroke="#18181B" stroke-width="0.9"/>
        <circle cx="0" cy="0" r="2.2" fill="#FCFBF7" stroke="#18181B" stroke-width="1"/>
        <text x="0" y="-19" text-anchor="middle" font-size="8" font-weight="700" fill="#1B4B84" font-family="Space Mono, monospace">N</text>
      </g>

      <!-- 地图左下/左上复古图例 -->
      <g transform="translate(14, 14)">
        <rect x="0" y="0" width="128" height="24" rx="8" fill="#FCFBF7" stroke="#18181B" stroke-width="1.4"/>
        <circle cx="12" cy="12" r="4" fill="#DC2E24"/>
        <text x="22" y="15.5" font-size="9.5" font-weight="700" fill="#18181B" font-family="Fredoka, PingFang SC, sans-serif">已点亮实业据点 (${ownedSet.size})</text>
      </g>
    </svg>
  `;
}
