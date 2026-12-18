export function renderScenicDioramaSVG(id: string): string {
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
