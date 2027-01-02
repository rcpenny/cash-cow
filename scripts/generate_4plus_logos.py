#!/usr/bin/env python3
"""
Deterministic 64x64 套色木刻/铜版雕刻风 SVG + 128x128 PNG logo generator
for all 428 newly added (>= 4.0) A-share cash cow companies.

Matches the exact visual language of `moutai` and `cypc` in PixelCowIcon.tsx:
  - viewBox="4 4 56 56"
  - Charcoal ink outlines #1a1d1b (stroke-width 1.8 - 2.2)
  - Woodcut hatching & shading accents
  - 19 bespoke hand-crafted motifs for all newly added 5.0-score companies
  - 28 rich sub-industry woodcut motifs covering all 98 industries
  - Deterministic heritage colorway & woodcut crest variation per company

Outputs:
  /Users/rongchen/Desktop/cash-cow/backend/data/logos/<companyId>.svg
  /Users/rongchen/Desktop/cash-cow/backend/data/logos/<companyId>.png  (128x128 transparent PNG via qlmanage)
"""

from __future__ import annotations

import concurrent.futures
import csv
import hashlib
import json
import shutil
import struct
import subprocess
import sys
import tempfile
import time
import zlib
from collections import deque
from pathlib import Path
from typing import Any

REPO_ROOT = Path("/Users/rongchen/Desktop/cash-cow")
DATA_JSON = REPO_ROOT / "backend" / "data" / "factory_sheet_4plus.json"
CSV_PATH = REPO_ROOT / "docs" / "cash-cow-all-ashares.csv"
OUT_DIR = REPO_ROOT / "backend" / "data" / "logos"

INK = "#1a1d1b"

# 27 curated heritage woodcut palettes: (primary, secondary, accent, light, shade)
PALETTES: list[tuple[str, str, str, str, str]] = [
    ("#c8161d", "#e5b53a", "#8c0d12", "#faf8f2", "#e6dfd1"),  # 01 朱砂鎏金
    ("#1d4ed8", "#f5c43d", "#1e3a8a", "#f8fafc", "#dbeafe"),  # 02 青花宣白
    ("#007a5e", "#e5b53a", "#004d3b", "#f7faf8", "#d1ece3"),  # 03 翡翠暖金
    ("#b45309", "#fbbf24", "#78350f", "#fffbeb", "#f3e2c7"),  # 04 琥珀赤铜
    ("#0369a1", "#38bdf8", "#0c4a6e", "#f0f9ff", "#cfe7f5"),  # 05 沧海天青
    ("#9f1239", "#f4b942", "#6b0f2a", "#fff5f7", "#edd5dc"),  # 06 绛红金印
    ("#2f6f4e", "#d97706", "#1d4732", "#f5f9f6", "#d7e6dc"),  # 07 松烟黛绿
    ("#334155", "#e11d48", "#1e293b", "#f8fafc", "#dce3ec"),  # 08 精钢朱印
    ("#6d28d9", "#f59e0b", "#4c1d95", "#faf5ff", "#e5daf8"),  # 09 紫檀鎏金
    ("#0f766e", "#f97316", "#115e59", "#f0fdfa", "#ccece7"),  # 10 碧玉橘红
    ("#a16207", "#1e40af", "#713f12", "#fefce8", "#ece2bd"),  # 11 赭石靛蓝
    ("#be123c", "#0284c7", "#881337", "#fff1f2", "#f1d7dc"),  # 12 胭脂海蓝
    ("#15803d", "#facc15", "#14532d", "#f0fdf4", "#d1f0da"),  # 13 竹青明黄
    ("#c2410c", "#fde047", "#7c2d12", "#fff7ed", "#f5dac6"),  # 14 柿红鹅黄
    ("#1e40af", "#fb7185", "#172554", "#eff6ff", "#d4e3fc"),  # 15 景泰珊瑚
    ("#0e7490", "#f59e0b", "#164e63", "#ecfeff", "#cdeef3"),  # 16 孔雀琥珀
    ("#7e22ce", "#38bdf8", "#581c87", "#faf5ff", "#ead8fb"),  # 17 绛紫天蓝
    ("#4d7c0f", "#eab308", "#365314", "#f7fee7", "#e0efc4"),  # 18 苔绿暖金
    ("#9a3412", "#34d399", "#6c230c", "#fff7ed", "#efd7c8"),  # 19 陶褐翠绿
    ("#4338ca", "#fbbf24", "#312e81", "#eef2ff", "#d8defc"),  # 20 靛青鎏金
    ("#b91c1c", "#60a5fa", "#7f1d1d", "#fef2f2", "#f4d4d4"),  # 21 丹砂晴蓝
    ("#047857", "#fb923c", "#064e3b", "#ecfdf5", "#cdeee0"),  # 22 苍松丹橘
    ("#7c2d12", "#f472b6", "#431407", "#fff7ed", "#edd6c8"),  # 23 栗棕海棠
    ("#1d4ed8", "#34d399", "#1e3a8a", "#eff6ff", "#d3e5fa"),  # 24 钴蓝碧波
    ("#a21caf", "#facc15", "#701a75", "#fdf4ff", "#f0d4f7"),  # 25 梅紫金砂
    ("#0f766e", "#f43f5e", "#134e4a", "#f0fdfa", "#cbece6"),  # 26 黛青朱砂
    ("#475569", "#eab308", "#1e293b", "#f8fafc", "#dde4ed"),  # 27 玄铁鎏金
]


def wrap_svg(body: str) -> str:
    return (
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="4 4 56 56" '
        'width="64" height="64" fill="none">'
        f"{body}"
        "</svg>"
    )


def pick_palette_for_rank(rank: int, motif_seed: int) -> tuple[str, str, str, str, str]:
    idx = (rank + motif_seed * 5) % len(PALETTES)
    p, s, a, lt, sh = PALETTES[idx]
    if rank >= len(PALETTES):
        # Visibly invert accent/primary hierarchy for large groups (>27)
        return (a, s, p, lt, sh)
    return (p, s, a, lt, sh)


def variant_index(company_id: str, mod: int) -> int:
    h = int(hashlib.md5(company_id.encode("utf-8")).hexdigest(), 16)
    return h % mod


def render_woodcut_frame(badge_idx: int, p: str, s: str, a: str, lt: str, sh: str) -> tuple[str, bool]:
    """Return (frame_svg_markup, needs_scale_down). Keeps all 4 outer corners transparent."""
    if badge_idx == 0:
        return ("", False)
    if badge_idx == 1:
        # 1. Circular woodcut seal with dashed copperplate inner ring
        return ("".join([
            f'<circle cx="32" cy="32" r="24.5" fill="{sh}" stroke="{INK}" stroke-width="2.1"/>',
            f'<circle cx="32" cy="32" r="21" fill="{lt}" stroke="{a}" stroke-width="1.2" stroke-dasharray="3.2 2.2"/>',
        ]), True)
    if badge_idx == 2:
        # 2. Octagonal heritage stamp
        return ("".join([
            f'<polygon points="21,8 43,8 56,21 56,43 43,56 21,56 8,43 8,21" fill="{sh}" stroke="{INK}" stroke-width="2.1" stroke-linejoin="round"/>',
            f'<polygon points="22.5,11.5 41.5,11.5 52.5,22.5 52.5,41.5 41.5,52.5 22.5,52.5 11.5,41.5 11.5,22.5" fill="{lt}" stroke="{s}" stroke-width="1.5" stroke-linejoin="round"/>',
        ]), True)
    if badge_idx == 3:
        # 3. Heraldic woodcut shield backplate
        return ("".join([
            f'<path d="M32 7.5 L53 14.5 V33 C53 44.5 44 52 32 56.5 C20 52 11 44.5 11 33 V14.5 Z" fill="{sh}" stroke="{INK}" stroke-width="2.1" stroke-linejoin="round"/>',
            f'<path d="M32 11 L49.5 17 V32.8 C49.5 42.5 42 49 32 52.8 C22 49 14.5 42.5 14.5 32.8 V17 Z" fill="{lt}" stroke="{p}" stroke-width="1.4" stroke-linejoin="round"/>',
        ]), True)
    if badge_idx == 4:
        # 4. Diamond cartouche stamp
        return ("".join([
            f'<polygon points="32,7 57,32 32,57 7,32" fill="{sh}" stroke="{INK}" stroke-width="2.1" stroke-linejoin="round"/>',
            f'<polygon points="32,11.5 52.5,32 32,52.5 11.5,32" fill="{lt}" stroke="{s}" stroke-width="1.4" stroke-linejoin="round"/>',
        ]), True)
    if badge_idx == 5:
        # 5. Double-ring copperplate medallion
        return ("".join([
            f'<circle cx="32" cy="32" r="24.5" fill="{p}" stroke="{INK}" stroke-width="2.1"/>',
            f'<circle cx="32" cy="32" r="20.5" fill="{lt}" stroke="{INK}" stroke-width="1.6"/>',
            f'<circle cx="32" cy="32" r="18.2" fill="none" stroke="{s}" stroke-width="1.2"/>',
        ]), True)
    # 6. Notched heritage plaque (chamfered rounded plate with inner border)
    return ("".join([
        f'<path d="M16 9 H48 L55 16 V48 L48 55 H16 L9 48 V16 Z" fill="{sh}" stroke="{INK}" stroke-width="2.1" stroke-linejoin="round"/>',
        f'<path d="M18 12.5 H46 L51.5 18 V46 L46 51.5 H18 L12.5 46 V18 Z" fill="{lt}" stroke="{a}" stroke-width="1.3" stroke-linejoin="round"/>',
    ]), True)


def render_woodcut_ornament(orn_idx: int, p: str, s: str, a: str, lt: str) -> str:
    """Crisp pure-geometric woodcut accent detail (no text/font dependency)."""
    if orn_idx == 0:
        return ""
    if orn_idx == 1:
        # Top-right 4-point compass spark
        return f'<polygon points="50,10 51.8,13.2 55,15 51.8,16.8 50,20 48.2,16.8 45,15 48.2,13.2" fill="{s}" stroke="{INK}" stroke-width="1.2" stroke-linejoin="round"/>'
    if orn_idx == 2:
        # Twin copperplate side engraving chevrons
        return (
            f'<path d="M7.5 29 L10.5 32 L7.5 35 M56.5 29 L53.5 32 L56.5 35" '
            f'stroke="{INK}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>'
            f'<circle cx="9.5" cy="24" r="1.4" fill="{s}"/><circle cx="54.5" cy="24" r="1.4" fill="{s}"/>'
        )
    if orn_idx == 3:
        # Top-left wax-seal heritage dot with gold rim
        return (
            f'<circle cx="14" cy="14" r="4.2" fill="{p}" stroke="{INK}" stroke-width="1.5"/>'
            f'<circle cx="14" cy="14" r="1.8" fill="{s}"/>'
        )
    # 4. Bottom laurel-bead triple mark
    return (
        f'<circle cx="25" cy="54.5" r="1.9" fill="{s}" stroke="{INK}" stroke-width="1.1"/>'
        f'<circle cx="32" cy="55.5" r="2.3" fill="{p}" stroke="{INK}" stroke-width="1.2"/>'
        f'<circle cx="39" cy="54.5" r="1.9" fill="{s}" stroke="{INK}" stroke-width="1.1"/>'
    )


# ---------------------------------------------------------------------------
# Tier 1: 19 Bespoke Hand-Crafted Woodcut Motifs for Newly Added 5.0 Companies
# ---------------------------------------------------------------------------

def bespoke_5_0(company_id: str) -> str | None:
    if company_id == "sh600809":
        # 山西汾酒：青花汾酒瓷瓶（高挑梅瓶轮廓 + 青花缠枝纹 + 鎏金顶盖）
        return "".join([
            f'<path d="M27 16 H37 V20.5 C43.5 22.5 46.5 27.5 45.5 35 L43 52.5 C42.6 55 40.6 56.5 38 56.5 H26 C23.4 56.5 21.4 55 21 52.5 L18.5 35 C17.5 27.5 20.5 22.5 27 20.5 Z" fill="#faf9f5" stroke="{INK}" stroke-width="2.2" stroke-linejoin="round"/>',
            '<path d="M35.5 20.5 C42 22.5 45 27.5 44 35 L41.8 52.5 C41.4 54.4 40 55.4 38 55.4 H35.5 Z" fill="#dbe8f8"/>',
            # 青花缠枝肩纹与腰带
            f'<path d="M20.5 28 Q32 24.5 43.5 28 V33.5 Q32 30 20.5 33.5 Z" fill="#1d4ed8" stroke="{INK}" stroke-width="1.5" stroke-linejoin="round"/>',
            '<path d="M23 30.8 Q27.5 28.8 32 30.8 Q36.5 32.8 41 30.8" stroke="#faf9f5" stroke-width="1.3" stroke-linecap="round"/>',
            # 正中青花菱形印标
            f'<path d="M32 35 L40 42.5 L32 50 L24 42.5 Z" fill="#1e40af" stroke="{INK}" stroke-width="1.6" stroke-linejoin="round"/>',
            '<path d="M32 38 L37 42.5 L32 47 L27 42.5 Z" fill="#faf9f5" stroke="#e5b53a" stroke-width="1.2"/>',
            '<circle cx="32" cy="42.5" r="2" fill="#1d4ed8"/>',
            # 木刻排线
            '<path d="M22.5 24 H26 M21.5 49 H25.5 M38.5 49 H42" stroke="#64748b" stroke-width="1" stroke-linecap="round"/>',
            # 鎏金瓶盖
            f'<rect x="26.5" y="7.5" width="11" height="8.5" rx="2" fill="#e5b53a" stroke="{INK}" stroke-width="2"/>',
            '<path d="M30 9 V15 M34 9 V15" stroke="#9a6b0d" stroke-width="1.1"/>',
            f'<path d="M25.5 16 H38.5" stroke="#1d4ed8" stroke-width="1.8" stroke-linecap="round"/>',
        ])

    if company_id == "sz000550":
        # 江铃汽车：经典轻卡/商用货车（红色车头 + 银白厢体 + 坚固双轮）
        return "".join([
            f'<rect x="8" y="16" width="28" height="25" rx="2.5" fill="#f8fafc" stroke="{INK}" stroke-width="2.2"/>',
            '<path d="M12 21 H32 M12 26 H32 M12 31 H32" stroke="#94a3b8" stroke-width="1.4" stroke-linecap="round"/>',
            '<rect x="10" y="34.5" width="24" height="4" rx="1" fill="#c8161d"/>',
            f'<path d="M36 22 H47.5 C50 22 52 23.5 53.5 26.5 L56 32 V41 H36 Z" fill="#c8161d" stroke="{INK}" stroke-width="2.2" stroke-linejoin="round"/>',
            f'<path d="M39.5 25 H47.5 L51.5 31.5 H39.5 Z" fill="#bae6fd" stroke="{INK}" stroke-width="1.5" stroke-linejoin="round"/>',
            f'<rect x="52" y="34" width="3.5" height="3.5" rx="0.8" fill="#fde047" stroke="{INK}" stroke-width="1.1"/>',
            f'<rect x="8" y="41" width="48" height="4" rx="1.2" fill="#334155" stroke="{INK}" stroke-width="1.6"/>',
            f'<circle cx="19" cy="46.5" r="6.5" fill="#1e293b" stroke="{INK}" stroke-width="2"/>',
            f'<circle cx="19" cy="46.5" r="2.8" fill="#e2e8f0" stroke="{INK}" stroke-width="1.2"/>',
            f'<circle cx="45" cy="46.5" r="6.5" fill="#1e293b" stroke="{INK}" stroke-width="2"/>',
            f'<circle cx="45" cy="46.5" r="2.8" fill="#e2e8f0" stroke="{INK}" stroke-width="1.2"/>',
        ])

    if company_id == "sh600132":
        # 重庆啤酒：翠绿精酿啤酒瓶 + 红金徽标 + 雪白麦芽泡沫冠
        return "".join([
            f'<path d="M27.5 11 H36.5 V20 C41.5 23 44.5 27.5 44.5 33 V53 C44.5 55 43 56.5 40.5 56.5 H23.5 C21 56.5 19.5 55 19.5 53 V33 C19.5 27.5 22.5 23 27.5 20 Z" fill="#15803d" stroke="{INK}" stroke-width="2.2" stroke-linejoin="round"/>',
            '<path d="M35.5 21.5 C40 24 43 28 43 33 V53 C43 54.4 42 55.4 40 55.4 H35.5 Z" fill="#14532d"/>',
            '<path d="M23 30 V50" stroke="#86efac" stroke-width="2" stroke-linecap="round" opacity="0.8"/>',
            # 红金盾标
            f'<path d="M22.5 32 H41.5 V45.5 Q32 49.5 22.5 45.5 Z" fill="#c8161d" stroke="{INK}" stroke-width="1.7" stroke-linejoin="round"/>',
            f'<path d="M25 34.5 H39 V43.5 Q32 46.5 25 43.5 Z" fill="none" stroke="#f5c43d" stroke-width="1.3"/>',
            f'<circle cx="32" cy="39.5" r="3.4" fill="#f5c43d" stroke="{INK}" stroke-width="1.1"/>',
            # 金色皇冠瓶盖 + 泡沫
            f'<rect x="26.5" y="7" width="11" height="4.5" rx="1.4" fill="#f5c43d" stroke="{INK}" stroke-width="1.9"/>',
            f'<path d="M27.5 15 H36.5" stroke="#f5c43d" stroke-width="2"/>',
            f'<circle cx="47" cy="21" r="3.5" fill="#faf8f2" stroke="{INK}" stroke-width="1.5"/>',
            f'<circle cx="51" cy="24.5" r="2.5" fill="#faf8f2" stroke="{INK}" stroke-width="1.4"/>',
        ])

    if company_id == "sh600276":
        # 恒瑞医药：创新药蓝白胶囊 + 分子六元环
        return "".join([
            # 背景六元分子环（木刻铜版线条）
            f'<polygon points="32,8 50,18.5 50,39.5 32,50 14,39.5 14,18.5" fill="#eff6ff" stroke="{INK}" stroke-width="2" stroke-linejoin="round"/>',
            '<polygon points="32,12.5 46,20.5 46,37.5 32,45.5 18,37.5 18,20.5" fill="none" stroke="#93c5fd" stroke-width="1.2" stroke-dasharray="3 2"/>',
            # 斜置双色创新药胶囊
            f'<g transform="rotate(-35 32 29)">',
            f'<rect x="17" y="21" width="30" height="16" rx="8" fill="#ffffff" stroke="{INK}" stroke-width="2.2"/>',
            f'<path d="M32 21 H39 A8 8 0 0 1 39 37 H32 Z" fill="#005bac" stroke="{INK}" stroke-width="2"/>',
            '<line x1="22" y1="25" x2="29" y2="25" stroke="#93c5fd" stroke-width="2" stroke-linecap="round"/>',
            '<path d="M36 25 V33 M39.5 25 V33" stroke="#003a70" stroke-width="1.1"/>',
            '</g>',
            # 底部医疗红十字小章
            f'<circle cx="46" cy="46" r="7.5" fill="#e11d48" stroke="{INK}" stroke-width="1.8"/>',
            '<path d="M46 42 V50 M42 46 H50" stroke="#ffffff" stroke-width="2.4" stroke-linecap="round"/>',
        ])

    if company_id == "sz002415":
        # 海康威视：安防光学球机镜头（银白半球机身 + 深邃光学镜组 + 海康红环）
        return "".join([
            f'<path d="M12 15 H52 V21 C52 24 49 26 45 26 H19 C15 26 12 24 12 21 Z" fill="#e2e8f0" stroke="{INK}" stroke-width="2.2" stroke-linejoin="round"/>',
            f'<rect x="16" y="9" width="32" height="6.5" rx="2" fill="#cbd5e1" stroke="{INK}" stroke-width="2"/>',
            f'<path d="M15 25 H49 V34 C49 45.5 41.5 54 32 54 C22.5 54 15 45.5 15 34 Z" fill="#f8fafc" stroke="{INK}" stroke-width="2.2" stroke-linejoin="round"/>',
            # 海康红装饰环
            f'<path d="M16 28 H48" stroke="#d91e2a" stroke-width="3"/>',
            # 核心大光学镜头
            f'<circle cx="32" cy="39.5" r="10.5" fill="#1e293b" stroke="{INK}" stroke-width="2.1"/>',
            f'<circle cx="32" cy="39.5" r="6.8" fill="#0f172a" stroke="#38bdf8" stroke-width="1.5"/>',
            '<circle cx="32" cy="39.5" r="3.4" fill="#1d4ed8"/>',
            '<circle cx="29.5" cy="37" r="1.6" fill="#ffffff"/>',
            '<circle cx="44" cy="33" r="1.5" fill="#22c55e"/>',
        ])

    if company_id == "sz000423":
        # 东阿阿胶：经典红金漆器阿胶铁盒 + 琥珀胶块
        return "".join([
            f'<rect x="10" y="13" width="44" height="39" rx="5" fill="#991b1b" stroke="{INK}" stroke-width="2.2"/>',
            f'<rect x="14" y="17" width="36" height="31" rx="3" fill="#b91c1c" stroke="#f5c43d" stroke-width="1.6"/>',
            # 四角云纹金饰
            '<path d="M16 22 H20 V18 M48 22 H44 V18 M16 43 H20 V47 M48 43 H44 V47" stroke="#f5c43d" stroke-width="1.5" stroke-linecap="round"/>',
            # 居中乌亮琥珀阿胶块
            f'<rect x="20" y="23" width="24" height="19" rx="2.5" fill="#451a03" stroke="{INK}" stroke-width="1.9"/>',
            '<path d="M23 26 H41 V39 H23 Z" fill="none" stroke="#f5c43d" stroke-width="1.3"/>',
            '<circle cx="32" cy="32.5" r="4.5" fill="#d97706" stroke="#f5c43d" stroke-width="1.3"/>',
            '<path d="M24 27 L28 27 M24 30 L26.5 30" stroke="#fde68a" stroke-width="1.3" stroke-linecap="round"/>',
        ])

    if company_id == "sh600012":
        # 皖通高速：徽派马头墙高速拱门 + 透视柏油高速车道
        return "".join([
            # 徽派黛瓦白墙拱门
            f'<path d="M10 24 L15 24 V20 H21 V16 H43 V20 H49 V24 L54 24 V31 H10 Z" fill="#f8fafc" stroke="{INK}" stroke-width="2.1" stroke-linejoin="round"/>',
            f'<path d="M10 24 H54 V27 H10 Z" fill="#1e293b"/>',
            f'<rect x="14" y="31" width="6" height="23" fill="#e2e8f0" stroke="{INK}" stroke-width="1.8"/>',
            f'<rect x="44" y="31" width="6" height="23" fill="#e2e8f0" stroke="{INK}" stroke-width="1.8"/>',
            # 透视高速公路路面
            f'<path d="M24 31 H40 L51 55 H13 Z" fill="#334155" stroke="{INK}" stroke-width="2" stroke-linejoin="round"/>',
            '<path d="M32 34 V38 M32 41 V46 M32 49 V54" stroke="#facc15" stroke-width="2.2" stroke-linecap="round"/>',
            '<path d="M25.5 33 L18 53 M38.5 33 L46 53" stroke="#ffffff" stroke-width="1.3" opacity="0.8"/>',
        ])

    if company_id == "sh603288":
        # 海天味业：经典海天酱油瓶（琥珀深棕瓶身 + 红黄顶盖 + 菱形海天标）
        return "".join([
            f'<path d="M27 14 H37 V21 C43 23.5 46 28 46 34 V53 C46 55 44.2 56.5 41.5 56.5 H22.5 C19.8 56.5 18 55 18 53 V34 C18 28 21 23.5 27 21 Z" fill="#451a03" stroke="{INK}" stroke-width="2.2" stroke-linejoin="round"/>',
            '<path d="M21.5 30 V51" stroke="#b45309" stroke-width="2.2" stroke-linecap="round" opacity="0.75"/>',
            # 海天红黄标志瓶标
            f'<rect x="19" y="30" width="26" height="19" rx="2" fill="#facc15" stroke="{INK}" stroke-width="1.7"/>',
            f'<path d="M32 32.5 L41 39.5 L32 46.5 L23 39.5 Z" fill="#c8161d" stroke="{INK}" stroke-width="1.5" stroke-linejoin="round"/>',
            '<circle cx="32" cy="39.5" r="2.6" fill="#fef08a"/>',
            # 红色瓶盖 + 金颈环
            f'<rect x="26" y="7" width="12" height="7.5" rx="2" fill="#c8161d" stroke="{INK}" stroke-width="2"/>',
            f'<rect x="25.5" y="14.5" width="13" height="3.2" rx="1" fill="#facc15" stroke="{INK}" stroke-width="1.3"/>',
        ])

    if company_id == "sz002032":
        # 苏泊尔：经典苏泊尔红电饭煲/压力锅（圆润红机身 + 不锈钢顶盖 + 蒸汽阀）
        return "".join([
            # 顶部蒸汽丝
            '<path d="M27 9 Q25.5 12 27.5 14 M32 7 Q30.5 10.5 32.5 13 M37 9 Q35.5 12 37.5 14" stroke="#94a3b8" stroke-width="1.8" stroke-linecap="round"/>',
            # 锅盖与提手
            f'<path d="M14 25 C14 18 22 15 32 15 C42 15 50 18 50 25 Z" fill="#cbd5e1" stroke="{INK}" stroke-width="2.1" stroke-linejoin="round"/>',
            f'<rect x="26" y="13.5" width="12" height="4" rx="1.8" fill="#1e293b" stroke="{INK}" stroke-width="1.5"/>',
            # 红色电饭煲机身
            f'<path d="M11 25 H53 V44 C53 50.5 46 54.5 32 54.5 C18 54.5 11 50.5 11 44 Z" fill="#d91e2a" stroke="{INK}" stroke-width="2.2" stroke-linejoin="round"/>',
            '<path d="M12 25 H52 V29 H12 Z" fill="#f8fafc" stroke="{INK}" stroke-width="1.5"/>',
            # 控制面板与数码窗
            f'<rect x="20" y="34" width="24" height="12" rx="3.5" fill="#1e293b" stroke="{INK}" stroke-width="1.7"/>',
            '<circle cx="26" cy="40" r="2.2" fill="#facc15"/>',
            '<rect x="31" y="38" width="9" height="4" rx="1" fill="#38bdf8"/>',
        ])

    if company_id == "sz000915":
        # 华特达因：经典小葫芦儿童维生素滴剂（暖金葫芦滴瓶 + 翠绿嫩叶）
        return "".join([
            f'<path d="M32 17 C38 17 41 21 40 26 C39.5 28.5 37.5 30 37.5 31.5 C43.5 33.5 47 38.5 46.5 45 C46 51.5 40 56 32 56 C24 56 18 51.5 17.5 45 C17 38.5 20.5 33.5 26.5 31.5 C26.5 30 24.5 28.5 24 26 C23 21 26 17 32 17 Z" fill="#f59e0b" stroke="{INK}" stroke-width="2.2" stroke-linejoin="round"/>',
            '<path d="M32 18 C37 18 39.5 21.5 38.8 26 C38 29 36.5 30.5 36.5 32 C42 34 45 38.5 44.8 45 C44.4 50.5 39 54.5 32 54.5 Z" fill="#d97706"/>',
            # 滴瓶白标与暖阳心
            f'<circle cx="32" cy="43.5" r="8.5" fill="#fffbeb" stroke="{INK}" stroke-width="1.6"/>',
            '<path d="M32 38 V49 M26.5 43.5 H37.5" stroke="#e11d48" stroke-width="2.4" stroke-linecap="round"/>',
            # 顶盖与翠绿嫩叶
            f'<rect x="28" y="10" width="8" height="7" rx="2" fill="#0284c7" stroke="{INK}" stroke-width="1.9"/>',
            f'<path d="M36 13 C42 9 48 10 50 14 C46 18 40 17 36 13 Z" fill="#22c55e" stroke="{INK}" stroke-width="1.7" stroke-linejoin="round"/>',
        ])

    if company_id == "sh600570":
        # 恒生电子：金融交易终端显示屏（深蓝屏幕 + 红绿K线柱 + 底座）
        return "".join([
            f'<rect x="8" y="10" width="48" height="35" rx="4.5" fill="#0f2942" stroke="{INK}" stroke-width="2.2"/>',
            f'<rect x="12" y="14" width="40" height="27" rx="2" fill="#1e3a5f" stroke="{INK}" stroke-width="1.4"/>',
            # 网格线
            '<path d="M12 22 H52 M12 31 H52" stroke="#3b82f6" stroke-width="0.9" opacity="0.4"/>',
            # 4根红绿K线
            '<line x1="18" y1="22" x2="18" y2="37" stroke="#22c55e" stroke-width="1.5"/>',
            f'<rect x="15.5" y="25" width="5" height="9" fill="#22c55e" stroke="{INK}" stroke-width="1.2"/>',
            '<line x1="27" y1="19" x2="27" y2="35" stroke="#ef4444" stroke-width="1.5"/>',
            f'<rect x="24.5" y="22" width="5" height="10" fill="#ef4444" stroke="{INK}" stroke-width="1.2"/>',
            '<line x1="36" y1="17" x2="36" y2="33" stroke="#ef4444" stroke-width="1.5"/>',
            f'<rect x="33.5" y="19" width="5" height="11" fill="#ef4444" stroke="{INK}" stroke-width="1.2"/>',
            '<line x1="45" y1="15" x2="45" y2="29" stroke="#facc15" stroke-width="1.5"/>',
            f'<rect x="42.5" y="17" width="5" height="9" fill="#facc15" stroke="{INK}" stroke-width="1.2"/>',
            # 显示器底座
            f'<path d="M27 45 H37 L39 52 H25 Z" fill="#64748b" stroke="{INK}" stroke-width="1.9" stroke-linejoin="round"/>',
            f'<rect x="18" y="51.5" width="28" height="4" rx="1.5" fill="#334155" stroke="{INK}" stroke-width="1.8"/>',
        ])

    if company_id == "sh600600":
        # 青岛啤酒：经典金啤玻璃杯 + 雪白泡沫冠 + 翠绿标牌
        return "".join([
            # 把手
            f'<path d="M43 27 H49 C52 27 54 29.5 54 33 V42 C54 45.5 52 48 49 48 H43" stroke="{INK}" stroke-width="2.4" fill="none"/>',
            f'<path d="M43 29.5 H48.5 C50 29.5 51 31 51 33 V42 C51 44 50 45.5 48.5 45.5 H43" stroke="#f5c43d" stroke-width="2" fill="none"/>',
            # 啤酒杯身
            f'<rect x="14" y="21" width="30" height="34" rx="4" fill="#f59e0b" stroke="{INK}" stroke-width="2.2"/>',
            '<path d="M33 22 H42.5 V53.5 H33 Z" fill="#d97706"/>',
            '<path d="M18 28 V49 M22 28 V49" stroke="#fde68a" stroke-width="1.8" stroke-linecap="round" opacity="0.8"/>',
            # 青啤绿红小标
            f'<circle cx="29" cy="39" r="7" fill="#007a3d" stroke="{INK}" stroke-width="1.6"/>',
            '<circle cx="29" cy="39" r="3.5" fill="#c8161d" stroke="#f5c43d" stroke-width="1.2"/>',
            # 雪白丰富泡沫冠
            f'<path d="M13 22 C11 17 15 13 20 14 C22 9.5 29 8.5 33 12 C37 9.5 44 11.5 44.5 16.5 C47.5 17.5 47 22 44 23 H14 Z" fill="#faf8f2" stroke="{INK}" stroke-width="2.1" stroke-linejoin="round"/>',
        ])

    if company_id == "sz000568":
        # 泸州老窖：国窖1573经典水晶方瓶 + 正红鎏金盒标 + 五星冠
        return "".join([
            f'<rect x="17" y="18" width="30" height="38" rx="4" fill="#f8fafc" stroke="{INK}" stroke-width="2.2"/>',
            '<rect x="35" y="19" width="11" height="36" rx="2" fill="#e2e8f0"/>',
            # 正红金边方标
            f'<rect x="21" y="24" width="22" height="24" rx="2" fill="#c8161d" stroke="{INK}" stroke-width="1.8"/>',
            '<rect x="23.5" y="26.5" width="17" height="19" rx="1" fill="none" stroke="#f5c43d" stroke-width="1.4"/>',
            # 1573 金菱徽
            f'<polygon points="32,29 38,36 32,43 26,36" fill="#f5c43d" stroke="{INK}" stroke-width="1.2"/>',
            '<circle cx="32" cy="36" r="2" fill="#c8161d"/>',
            # 鎏金方盖
            f'<rect x="24" y="8" width="16" height="10" rx="2" fill="#f5c43d" stroke="{INK}" stroke-width="2.1"/>',
            '<path d="M28 9.5 V16.5 M32 9.5 V16.5 M36 9.5 V16.5" stroke="#a16207" stroke-width="1.1"/>',
            '<line x1="21" y1="52" x2="43" y2="52" stroke="#94a3b8" stroke-width="1.4" stroke-linecap="round"/>',
        ])

    if company_id == "sh601336":
        # 新华保险：钴蓝鎏金展翅守护盾牌
        return "".join([
            f'<path d="M32 7 L53 15 V33 C53 45 44 52.5 32 57 C20 52.5 11 45 11 33 V15 Z" fill="#005bac" stroke="{INK}" stroke-width="2.2" stroke-linejoin="round"/>',
            '<path d="M32 8.5 L51.8 16 V33 C51.8 44 43.3 51.2 32 55.5 Z" fill="#003f7d"/>',
            # 展翅金翼
            f'<path d="M16 24 Q24 20 32 29 Q40 20 48 24 Q43 34 32 37 Q21 34 16 24 Z" fill="#f5c43d" stroke="{INK}" stroke-width="1.7" stroke-linejoin="round"/>',
            '<path d="M20 27 Q26 26 31 32 M44 27 Q38 26 33 32" stroke="#9a6b0d" stroke-width="1.3" stroke-linecap="round"/>',
            f'<circle cx="32" cy="44" r="4.5" fill="#ffffff" stroke="{INK}" stroke-width="1.5"/>',
            '<circle cx="32" cy="44" r="2" fill="#e11d48"/>',
        ])

    if company_id == "sz300033":
        # 同花顺：红金行情仪 + 向上突破趋势折线
        return "".join([
            f'<rect x="9" y="10" width="46" height="44" rx="7" fill="#c8161d" stroke="{INK}" stroke-width="2.2"/>',
            f'<rect x="14" y="15" width="36" height="34" rx="4" fill="#fff8eb" stroke="{INK}" stroke-width="1.7"/>',
            # 趋势折线与涨停箭头
            f'<polyline points="18,41 26,33 33,37 45,21" fill="none" stroke="#c8161d" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>',
            f'<polyline points="38,21 45,21 45,28" fill="none" stroke="#c8161d" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>',
            '<circle cx="26" cy="33" r="2.2" fill="#f59e0b" stroke="#1a1d1b" stroke-width="1"/>',
            '<circle cx="33" cy="37" r="2.2" fill="#f59e0b" stroke="#1a1d1b" stroke-width="1"/>',
            '<path d="M18 44 H46" stroke="#d6cfc2" stroke-width="1.4" stroke-linecap="round"/>',
        ])

    if company_id == "sh600563":
        # 法拉电子：经典薄膜电容器元件（钴蓝方壳 + 双铜引脚 + 极性刻度）
        return "".join([
            # 双铜引脚
            f'<rect x="20" y="42" width="4.5" height="14" rx="1" fill="#d97706" stroke="{INK}" stroke-width="1.8"/>',
            f'<rect x="39.5" y="42" width="4.5" height="14" rx="1" fill="#d97706" stroke="{INK}" stroke-width="1.8"/>',
            # 薄膜电容方盒本体
            f'<rect x="11" y="10" width="42" height="33" rx="4.5" fill="#1d4ed8" stroke="{INK}" stroke-width="2.2"/>',
            '<path d="M39 11 H48.5 C50.5 11 52 12.5 52 14.5 V38.5 C52 40.5 50.5 42 48.5 42 H39 Z" fill="#1e3a8a"/>',
            # 顶部环氧封装面 + 电容符号
            f'<rect x="15" y="15" width="34" height="23" rx="2.5" fill="#f8fafc" stroke="{INK}" stroke-width="1.6"/>',
            '<path d="M21 26.5 H28 M36 26.5 H43 M28 20 V33 M36 20 V33" stroke="#1d4ed8" stroke-width="2.6" stroke-linecap="round"/>',
            '<path d="M43 16 V37" stroke="#94a3b8" stroke-width="1.1"/>',
        ])

    if company_id == "sz002007":
        # 华兰生物：生物疫苗玻璃瓶 + 银铝轧盖 + 蓝绿生物护盾
        return "".join([
            f'<path d="M24 19 H40 V24 C44 26 46 29 46 33 V52 C46 54.5 44 56 41 56 H23 C20 56 18 54.5 18 52 V33 C18 29 20 26 24 24 Z" fill="#e0f2fe" stroke="{INK}" stroke-width="2.2" stroke-linejoin="round"/>',
            '<path d="M19.2 40 H44.8 V52 C44.8 53.8 43.4 54.8 41 54.8 H23 C20.6 54.8 19.2 53.8 19.2 52 Z" fill="#0ea5e9"/>',
            # 疫苗白标与绿十字
            f'<rect x="19" y="30" width="26" height="16" fill="#ffffff" stroke="{INK}" stroke-width="1.6"/>',
            '<path d="M32 33 V43 M27 38 H37" stroke="#0d9488" stroke-width="2.8" stroke-linecap="round"/>',
            # 银铝轧盖与蓝顶
            f'<rect x="23" y="13" width="18" height="6.5" rx="1.5" fill="#cbd5e1" stroke="{INK}" stroke-width="1.9"/>',
            f'<rect x="25" y="8" width="14" height="5" rx="1.6" fill="#0284c7" stroke="{INK}" stroke-width="1.8"/>',
            '<path d="M27 14 V18.5 M32 14 V18.5 M37 14 V18.5" stroke="#64748b" stroke-width="1.1"/>',
        ])

    if company_id == "sh600183":
        # 生益科技：翠绿覆铜板 PCB 线路板 + 鎏金铜箔走线与焊盘
        return "".join([
            f'<rect x="9" y="9" width="46" height="46" rx="5" fill="#15803d" stroke="{INK}" stroke-width="2.2"/>',
            '<path d="M44 10 H50 C52.5 10 54 11.5 54 14 V50 C54 52.5 52.5 54 50 54 H44 Z" fill="#14532d"/>',
            # 鎏金走线
            '<path d="M16 18 H26 L31 23 H46 M16 46 H26 L31 41 H46 M16 32 H46" stroke="#f5c43d" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>',
            # 居中芯片焊盘
            f'<rect x="25" y="25" width="14" height="14" rx="2" fill="#1e293b" stroke="{INK}" stroke-width="1.9"/>',
            '<rect x="28.5" y="28.5" width="7" height="7" rx="1" fill="#f5c43d"/>',
            # 四角金属过孔焊盘
            f'<circle cx="16" cy="18" r="2.6" fill="#f5c43d" stroke="{INK}" stroke-width="1.2"/>',
            f'<circle cx="46" cy="23" r="2.6" fill="#f5c43d" stroke="{INK}" stroke-width="1.2"/>',
            f'<circle cx="16" cy="46" r="2.6" fill="#f5c43d" stroke="{INK}" stroke-width="1.2"/>',
            f'<circle cx="46" cy="41" r="2.6" fill="#f5c43d" stroke="{INK}" stroke-width="1.2"/>',
        ])

    if company_id == "sh600612":
        # 老凤祥：经典金凤印章/如意黄金牌（鎏金八角印 + 朱红凤羽纹）
        return "".join([
            f'<polygon points="20,9 44,9 55,20 55,44 44,55 20,55 9,44 9,20" fill="#f5c43d" stroke="{INK}" stroke-width="2.2" stroke-linejoin="round"/>',
            f'<polygon points="22.5,13 41.5,13 51,22.5 51,41.5 41.5,51 22.5,51 13,41.5 13,22.5" fill="#c8161d" stroke="{INK}" stroke-width="1.7" stroke-linejoin="round"/>',
            # 鎏金凤凰展翅剪影
            f'<path d="M18 32 C20 22 28 18 34 21 C31 24 32 27 36 27 C41 27 45 24 47 28 C46 37 39 44 30 45 C24 45 19 40 18 32 Z" fill="#f5c43d" stroke="{INK}" stroke-width="1.6" stroke-linejoin="round"/>',
            '<path d="M23 32 Q29 27 37 31 M25 38 Q32 35 41 34" stroke="#9a6b0d" stroke-width="1.4" stroke-linecap="round"/>',
            '<circle cx="29" cy="24.5" r="1.5" fill="#c8161d"/>',
        ])

    return None


# ---------------------------------------------------------------------------
# Tier 2: 28 Sub-Industry Woodcut Motifs (covering all 98 industries)
# ---------------------------------------------------------------------------

INDUSTRY_TO_MOTIF: dict[str, str] = {
    "白酒Ⅱ": "baijiu",
    "非白酒": "beer_drink",
    "饮料乳品": "beer_drink",
    "食品加工": "food_condiment",
    "休闲食品": "food_condiment",
    "调味发酵品Ⅱ": "food_condiment",
    "养殖业": "food_condiment",
    "种植业": "food_condiment",
    "饲料": "food_condiment",
    "白色家电": "appliance_white",
    "黑色家电": "appliance_white",
    "厨卫电器": "appliance_white",
    "家电零部件Ⅱ": "appliance_white",
    "其他家电Ⅱ": "appliance_white",
    "小家电": "appliance_small",
    "照明设备Ⅱ": "appliance_small",
    "家居用品": "home_fashion",
    "服装家纺": "home_fashion",
    "纺织制造": "home_fashion",
    "个护用品": "home_fashion",
    "化妆品": "home_fashion",
    "饰品": "home_fashion",
    "文娱用品": "home_fashion",
    "一般零售": "retail_ecom",
    "专业连锁Ⅱ": "retail_ecom",
    "互联网电商": "retail_ecom",
    "教育": "retail_ecom",
    "银行Ⅱ": "bank",
    "保险Ⅱ": "insurance",
    "证券Ⅱ": "securities",
    "多元金融": "securities",
    "中药Ⅱ": "tcm",
    "化学制药": "pharma_chem",
    "医药商业": "pharma_chem",
    "生物制品": "biotech",
    "医疗美容": "biotech",
    "医疗服务": "biotech",
    "医疗器械": "med_device",
    "煤炭开采": "coal_oil",
    "油服工程": "coal_oil",
    "炼化及贸易": "coal_oil",
    "电力": "power_hydro",
    "燃气Ⅱ": "power_hydro",
    "环境治理": "power_hydro",
    "电网设备": "grid_battery",
    "电池": "grid_battery",
    "光伏设备": "grid_battery",
    "其他电源设备Ⅱ": "grid_battery",
    "电机Ⅱ": "grid_battery",
    "通用设备": "machinery",
    "专用设备": "machinery",
    "自动化设备": "machinery",
    "工程机械": "machinery",
    "汽车零部件": "auto",
    "乘用车": "auto",
    "商用车": "auto",
    "摩托车及其他": "auto",
    "航天装备Ⅱ": "aerospace",
    "军工电子Ⅱ": "aerospace",
    "专业工程": "construction",
    "基础建设": "construction",
    "装修装饰Ⅱ": "construction",
    "工程咨询服务Ⅱ": "construction",
    "专业服务": "construction",
    "包装印刷": "construction",
    "房地产开发": "construction",
    "半导体": "semiconductor",
    "元件": "semiconductor",
    "光学光电子": "semiconductor",
    "消费电子": "semiconductor",
    "软件开发": "software",
    "IT服务Ⅱ": "software",
    "计算机设备": "software",
    "通信设备": "telecom",
    "通信服务": "telecom",
    "出版": "media_pub",
    "数字媒体": "media_pub",
    "电视广播Ⅱ": "media_pub",
    "游戏Ⅱ": "media_pub",
    "铁路公路": "highway_rail",
    "航运港口": "port_ship",
    "航空机场": "port_ship",
    "物流": "port_ship",
    "化学制品": "chemical",
    "化学原料": "chemical",
    "化学纤维": "chemical",
    "农化制品": "chemical",
    "塑料": "chemical",
    "玻璃玻纤": "chemical",
    "装修建材": "chemical",
    "非金属材料Ⅱ": "chemical",
    "造纸": "chemical",
    "工业金属": "metals",
    "小金属": "metals",
    "贵金属": "metals",
    "能源金属": "metals",
    "普钢": "metals",
    "特钢Ⅱ": "metals",
}


def render_industry_motif(motif: str, cid: str, rank: int, motif_seed: int) -> str:
    p, s, a, lt, sh = pick_palette_for_rank(rank, motif_seed)
    v = variant_index(cid, 3)
    badge_idx = rank % 7
    orn_idx = (rank // 7) % 5
    frame_svg, needs_scale = render_woodcut_frame(badge_idx, p, s, a, lt, sh)
    orn_svg = render_woodcut_ornament(orn_idx, p, s, a, lt)
    motif_svg = _render_motif_core(motif, p, s, a, lt, sh, v)
    if needs_scale:
        motif_svg = f'<g transform="translate(32 32) scale(0.74) translate(-32 -32)">{motif_svg}</g>'
    return f"{frame_svg}{motif_svg}{orn_svg}"


def _render_motif_core(motif: str, p: str, s: str, a: str, lt: str, sh: str, v: int) -> str:

    if motif == "baijiu":
        # 传统陶瓷酒坛/酒瓶（3种瓶肩/印章变体）
        return "".join([
            f'<path d="M26 16 H38 V20 C44 22 47 26.5 47 32.5 V52.5 C47 54.8 45 56.5 42 56.5 H22 C19 56.5 17 54.8 17 52.5 V32.5 C17 26.5 20 22 26 20 Z" fill="{lt}" stroke="{INK}" stroke-width="2.2" stroke-linejoin="round"/>',
            f'<path d="M36 20.5 C42 22.5 45.5 26.5 45.5 32.5 V52.5 C45.5 54 44.2 55 42 55 H36 Z" fill="{sh}"/>',
            f'<rect x="21" y="29" width="22" height="19" rx="2" fill="{p}" stroke="{INK}" stroke-width="1.7"/>',
            f'<rect x="23.5" y="31.5" width="17" height="14" rx="1" fill="none" stroke="{s}" stroke-width="1.3"/>',
            f'<circle cx="32" cy="38.5" r="3.6" fill="{s}" stroke="{INK}" stroke-width="1.1"/>' if v != 2 else f'<polygon points="32,33 37.5,38.5 32,44 26.5,38.5" fill="{s}" stroke="{INK}" stroke-width="1.1"/>',
            f'<rect x="25.5" y="7.5" width="13" height="8.5" rx="2" fill="{p}" stroke="{INK}" stroke-width="2"/>',
            f'<path d="M29 9 V15 M35 9 V15" stroke="{a}" stroke-width="1.1"/>',
            f'<path d="M24.5 16 H39.5" stroke="{s}" stroke-width="1.8" stroke-linecap="round"/>',
            f'<path d="M39 25 H44 M39 50 H44" stroke="{a}" stroke-width="1" opacity="0.6"/>',
        ])

    if motif == "beer_drink":
        return "".join([
            f'<path d="M27 12 H37 V20.5 C42 23 45 27.5 45 33 V53 C45 55 43.2 56.5 40.5 56.5 H23.5 C20.8 56.5 19 55 19 53 V33 C19 27.5 22 23 27 20.5 Z" fill="{p}" stroke="{INK}" stroke-width="2.2" stroke-linejoin="round"/>',
            f'<path d="M35 21 C40 23.5 43.5 27.5 43.5 33 V53 C43.5 54.4 42.2 55.2 40.5 55.2 H35 Z" fill="{a}"/>',
            f'<rect x="20.5" y="31" width="23" height="16" rx="1.8" fill="{lt}" stroke="{INK}" stroke-width="1.6"/>',
            f'<path d="M20.5 36.5 H43.5 V41.5 H20.5 Z" fill="{s}" stroke="{INK}" stroke-width="1.2"/>',
            f'<rect x="26.5" y="7.5" width="11" height="4.8" rx="1.4" fill="{s}" stroke="{INK}" stroke-width="1.9"/>',
            '<path d="M23 29 V49" stroke="#ffffff" stroke-width="1.8" stroke-linecap="round" opacity="0.7"/>',
        ])

    if motif == "food_condiment":
        return "".join([
            f'<path d="M14 23 C14 15 21 12 32 12 C43 12 50 15 50 23 V48 C50 53 45 56 32 56 C19 56 14 53 14 48 Z" fill="{lt}" stroke="{INK}" stroke-width="2.2" stroke-linejoin="round"/>',
            f'<path d="M14 23 H50 V29 H14 Z" fill="{p}" stroke="{INK}" stroke-width="1.8"/>',
            f'<rect x="25" y="7.5" width="14" height="5.5" rx="2" fill="{s}" stroke="{INK}" stroke-width="1.9"/>',
            f'<rect x="19" y="33" width="26" height="16" rx="2.5" fill="{p}" stroke="{INK}" stroke-width="1.7"/>',
            f'<path d="M23 37 H41 M23 41 H37 M23 45 H41" stroke="{s}" stroke-width="1.6" stroke-linecap="round"/>',
            f'<path d="M44 33 V49" stroke="{sh}" stroke-width="2"/>',
        ])

    if motif == "appliance_white":
        return "".join([
            f'<rect x="11" y="9" width="42" height="46" rx="5.5" fill="{lt}" stroke="{INK}" stroke-width="2.2"/>',
            f'<path d="M16.5 9 H47.5 C50.5 9 53 11.5 53 14.5 V20 H11 V14.5 C11 11.5 13.5 9 16.5 9 Z" fill="{p}" stroke="{INK}" stroke-width="2"/>',
            f'<rect x="16" y="12.5" width="12" height="4" rx="1.2" fill="{lt}" stroke="{INK}" stroke-width="1.2"/>',
            f'<circle cx="44" cy="14.5" r="2.2" fill="{s}" stroke="{INK}" stroke-width="1.1"/>',
            f'<circle cx="32" cy="37.5" r="12.5" fill="{p}" stroke="{INK}" stroke-width="2"/>',
            f'<circle cx="32" cy="37.5" r="8.2" fill="{sh}" stroke="{INK}" stroke-width="1.5"/>',
            f'<path d="M25.5 39 Q29 35 32.5 39 Q36 43 39.5 39" stroke="{p}" stroke-width="2" stroke-linecap="round"/>',
        ])

    if motif == "appliance_small":
        return "".join([
            f'<path d="M14 27 C14 19 22 15 32 15 C42 15 50 19 50 27 Z" fill="{sh}" stroke="{INK}" stroke-width="2.1" stroke-linejoin="round"/>',
            f'<rect x="26" y="11" width="12" height="4.5" rx="1.8" fill="{a}" stroke="{INK}" stroke-width="1.6"/>',
            f'<path d="M11 27 H53 V44 C53 50.5 45 55 32 55 C19 55 11 50.5 11 44 Z" fill="{p}" stroke="{INK}" stroke-width="2.2" stroke-linejoin="round"/>',
            f'<rect x="20" y="34" width="24" height="12" rx="3" fill="{lt}" stroke="{INK}" stroke-width="1.6"/>',
            f'<circle cx="27" cy="40" r="2.5" fill="{s}" stroke="{INK}" stroke-width="1.2"/>',
            f'<rect x="33" y="38" width="8" height="4" rx="1" fill="{a}"/>',
        ])

    if motif == "home_fashion":
        return "".join([
            f'<polygon points="32,8 54,22 54,46 32,56 10,46 10,22" fill="{lt}" stroke="{INK}" stroke-width="2.2" stroke-linejoin="round"/>',
            f'<polygon points="32,8 54,22 32,34 10,22" fill="{p}" stroke="{INK}" stroke-width="2" stroke-linejoin="round"/>',
            f'<polygon points="32,34 54,22 54,46 32,56" fill="{sh}" stroke="{INK}" stroke-width="1.8" stroke-linejoin="round"/>',
            f'<path d="M32 34 V56" stroke="{INK}" stroke-width="1.8"/>',
            f'<circle cx="32" cy="21" r="4.5" fill="{s}" stroke="{INK}" stroke-width="1.5"/>',
            f'<path d="M38 35 H49 M38 40 H49 M38 45 H49" stroke="{a}" stroke-width="1.2" opacity="0.65"/>',
        ])

    if motif == "retail_ecom":
        return "".join([
            f'<path d="M10 14 H54 L56 26 H8 Z" fill="{p}" stroke="{INK}" stroke-width="2.2" stroke-linejoin="round"/>',
            f'<path d="M18 14 V26 M27 14 V26 M37 14 V26 M46 14 V26" stroke="{s}" stroke-width="1.6"/>',
            f'<rect x="12" y="26" width="40" height="28" rx="2" fill="{lt}" stroke="{INK}" stroke-width="2.2"/>',
            f'<rect x="17" y="32" width="14" height="14" rx="1.5" fill="{sh}" stroke="{INK}" stroke-width="1.6"/>',
            f'<rect x="35" y="32" width="12" height="22" rx="1.5" fill="{p}" stroke="{INK}" stroke-width="1.6"/>',
            f'<circle cx="38.5" cy="43" r="1.4" fill="{s}"/>',
        ])

    if motif == "bank":
        # 古典钱庄殿柱 + 居中铜钱方孔
        return "".join([
            f'<polygon points="32,8 55,20 9,20" fill="{p}" stroke="{INK}" stroke-width="2.2" stroke-linejoin="round"/>',
            f'<rect x="11" y="20" width="42" height="4.5" fill="{s}" stroke="{INK}" stroke-width="1.7"/>',
            f'<rect x="14" y="24.5" width="6.5" height="24" fill="{lt}" stroke="{INK}" stroke-width="1.9"/>',
            f'<rect x="43.5" y="24.5" width="6.5" height="24" fill="{lt}" stroke="{INK}" stroke-width="1.9"/>',
            f'<circle cx="32" cy="36.5" r="9.5" fill="{p}" stroke="{INK}" stroke-width="2"/>',
            f'<rect x="28.5" y="33" width="7" height="7" rx="0.8" fill="{s}" stroke="{INK}" stroke-width="1.4"/>',
            f'<rect x="9" y="48.5" width="46" height="6" rx="1.5" fill="{a}" stroke="{INK}" stroke-width="2"/>',
        ])

    if motif == "insurance":
        return "".join([
            f'<path d="M32 7 L53 15 V33 C53 45 44 52.5 32 57 C20 52.5 11 45 11 33 V15 Z" fill="{p}" stroke="{INK}" stroke-width="2.2" stroke-linejoin="round"/>',
            f'<path d="M32 8.5 L51.6 16 V33 C51.6 43.8 43.2 51 32 55.4 Z" fill="{a}"/>',
            f'<path d="M32 14.5 L46 20 V32.5 C46 40.5 39.8 46.2 32 49.5 C24.2 46.2 18 40.5 18 32.5 V20 Z" fill="{lt}" stroke="{INK}" stroke-width="1.8" stroke-linejoin="round"/>',
            f'<polygon points="32,21 40,31 32,42 24,31" fill="{s}" stroke="{INK}" stroke-width="1.5"/>',
            f'<circle cx="32" cy="31" r="2.6" fill="{p}"/>',
        ])

    if motif == "securities":
        return "".join([
            f'<rect x="9" y="10" width="46" height="44" rx="5.5" fill="{lt}" stroke="{INK}" stroke-width="2.2"/>',
            f'<rect x="9" y="10" width="46" height="10" rx="4" fill="{p}" stroke="{INK}" stroke-width="2"/>',
            f'<rect x="16" y="34" width="6.5" height="14" fill="{a}" stroke="{INK}" stroke-width="1.5"/>',
            f'<rect x="26" y="28" width="6.5" height="20" fill="{p}" stroke="{INK}" stroke-width="1.5"/>',
            f'<rect x="36" y="24" width="6.5" height="24" fill="{s}" stroke="{INK}" stroke-width="1.5"/>',
            f'<polyline points="15,34 29,25 46,19" fill="none" stroke="{INK}" stroke-width="2.1" stroke-linecap="round"/>',
            f'<circle cx="46" cy="19" r="2.6" fill="{s}" stroke="{INK}" stroke-width="1.3"/>',
        ])

    if motif == "tcm":
        # 传统中药青瓷葫芦/药匣
        return "".join([
            f'<path d="M32 16 C37.5 16 40.5 19.8 39.5 24.8 C39 27.5 37 29.2 37 31 C43 33 47 38 46.5 44.8 C46 51.5 40 56 32 56 C24 56 18 51.5 17.5 44.8 C17 38 21 33 27 31 C27 29.2 25 27.5 24.5 24.8 C23.5 19.8 26.5 16 32 16 Z" fill="{p}" stroke="{INK}" stroke-width="2.2" stroke-linejoin="round"/>',
            f'<path d="M32 17 C36.8 17 39.2 20.5 38.4 24.8 C37.8 27.5 36.2 29.5 36.2 31.5 C41.8 33.5 45.2 38 44.8 44.8 C44.4 50.5 39 54.6 32 54.6 Z" fill="{a}"/>',
            f'<circle cx="32" cy="43" r="8.2" fill="{lt}" stroke="{INK}" stroke-width="1.6"/>',
            f'<path d="M27 43 Q32 37 37 43 Q32 49 27 43 Z" fill="{s}" stroke="{INK}" stroke-width="1.3"/>',
            f'<rect x="28" y="9" width="8" height="7" rx="1.8" fill="{s}" stroke="{INK}" stroke-width="1.9"/>',
        ])

    if motif == "pharma_chem":
        return "".join([
            f'<rect x="14" y="18" width="36" height="37" rx="5" fill="{lt}" stroke="{INK}" stroke-width="2.2"/>',
            f'<rect x="22" y="9" width="20" height="9" rx="2.2" fill="{p}" stroke="{INK}" stroke-width="2"/>',
            f'<rect x="14" y="29" width="36" height="16" fill="{sh}" stroke="{INK}" stroke-width="1.6"/>',
            f'<rect x="29.5" y="31.5" width="5" height="11" rx="1" fill="{p}" stroke="{INK}" stroke-width="1.3"/>',
            f'<rect x="26.5" y="34.5" width="11" height="5" rx="1" fill="{p}" stroke="{INK}" stroke-width="1.3"/>',
            f'<path d="M26 11 V16 M32 11 V16 M38 11 V16" stroke="{s}" stroke-width="1.2"/>',
        ])

    if motif == "biotech":
        return "".join([
            f'<polygon points="32,8 52,19.5 52,44.5 32,56 12,44.5 12,19.5" fill="{lt}" stroke="{INK}" stroke-width="2.2" stroke-linejoin="round"/>',
            f'<path d="M22 18 C22 28 42 28 42 38 C42 44 37 47 32 48" stroke="{p}" stroke-width="3" stroke-linecap="round"/>',
            f'<path d="M42 18 C42 28 22 28 22 38 C22 44 27 47 32 48" stroke="{s}" stroke-width="3" stroke-linecap="round"/>',
            f'<path d="M24 23 H40 M24 33 H40 M25 42 H39" stroke="{INK}" stroke-width="1.5" stroke-linecap="round"/>',
        ])

    if motif == "med_device":
        return "".join([
            f'<rect x="9" y="12" width="46" height="36" rx="5" fill="{lt}" stroke="{INK}" stroke-width="2.2"/>',
            f'<rect x="13" y="16" width="38" height="24" rx="2.5" fill="{a}" stroke="{INK}" stroke-width="1.6"/>',
            f'<polyline points="15,29 22,29 26,20 31,36 35,25 39,29 49,29" fill="none" stroke="{s}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>',
            f'<circle cx="46" cy="44" r="2" fill="{p}"/>',
            f'<rect x="14" y="42.5" width="14" height="3" rx="1" fill="{p}"/>',
            f'<rect x="22" y="48" width="20" height="5" rx="1.5" fill="{sh}" stroke="{INK}" stroke-width="1.8"/>',
        ])

    if motif == "coal_oil":
        return "".join([
            f'<path d="M12 53 H52" stroke="{INK}" stroke-width="2.4" stroke-linecap="round"/>',
            f'<path d="M21 53 L29 14 H35 L43 53 Z" fill="{sh}" stroke="{INK}" stroke-width="2.1" stroke-linejoin="round"/>',
            f'<path d="M24 41 L40 41 M26 30 L38 30 M23 48 L39 34 M41 48 L25 34" stroke="{INK}" stroke-width="1.6"/>',
            f'<path d="M14 21 L50 13 L48 19 L16 26 Z" fill="{p}" stroke="{INK}" stroke-width="2" stroke-linejoin="round"/>',
            f'<path d="M16 24 V38" stroke="{INK}" stroke-width="2"/>',
            f'<path d="M12 40 C12 36 16 33 16 33 C16 33 20 36 20 40 C20 43 18.2 45 16 45 C13.8 45 12 43 12 40 Z" fill="{s}" stroke="{INK}" stroke-width="1.6"/>',
        ])

    if motif == "power_hydro":
        return "".join([
            f'<polygon points="32,8 52,20 52,44 32,56 12,44 12,20" fill="{p}" stroke="{INK}" stroke-width="2.2" stroke-linejoin="round"/>',
            f'<polygon points="32,12 48,21.5 48,42.5 32,52 16,42.5 16,21.5" fill="{lt}" stroke="{INK}" stroke-width="1.5" stroke-linejoin="round"/>',
            f'<polygon points="35,16 21,34 31,34 28,49 43,30 33,30" fill="{s}" stroke="{INK}" stroke-width="1.9" stroke-linejoin="round"/>',
        ])

    if motif == "grid_battery":
        return "".join([
            f'<rect x="24" y="8" width="16" height="5" rx="1.5" fill="{a}" stroke="{INK}" stroke-width="1.9"/>',
            f'<rect x="14" y="13" width="36" height="42" rx="4.5" fill="{lt}" stroke="{INK}" stroke-width="2.2"/>',
            f'<rect x="18" y="18" width="28" height="9" rx="1.5" fill="{p}" stroke="{INK}" stroke-width="1.5"/>',
            f'<rect x="18" y="30" width="28" height="9" rx="1.5" fill="{p}" stroke="{INK}" stroke-width="1.5"/>',
            f'<rect x="18" y="42" width="28" height="9" rx="1.5" fill="{s}" stroke="{INK}" stroke-width="1.5"/>',
        ])

    if motif == "machinery":
        # 工业精密齿轮
        teeth = []
        for deg in range(0, 360, 45):
            teeth.append(
                f'<rect x="28.5" y="7" width="7" height="10" rx="1.5" fill="{p}" stroke="{INK}" stroke-width="1.8" transform="rotate({deg} 32 32)"/>'
            )
        return "".join(teeth + [
            f'<circle cx="32" cy="32" r="18" fill="{p}" stroke="{INK}" stroke-width="2.2"/>',
            f'<circle cx="32" cy="32" r="12" fill="{lt}" stroke="{INK}" stroke-width="1.8"/>',
            f'<circle cx="32" cy="32" r="6" fill="{s}" stroke="{INK}" stroke-width="1.7"/>',
        ])

    if motif == "auto":
        return "".join([
            f'<path d="M10 34 L16 20 C17.5 17 20 15.5 23.5 15.5 H40.5 C44 15.5 46.5 17 48 20 L54 34 V45 H10 Z" fill="{p}" stroke="{INK}" stroke-width="2.2" stroke-linejoin="round"/>',
            f'<path d="M18.5 20 H45.5 L49 30 H15 Z" fill="{lt}" stroke="{INK}" stroke-width="1.7" stroke-linejoin="round"/>',
            f'<rect x="14" y="35" width="7" height="4" rx="1.2" fill="{s}" stroke="{INK}" stroke-width="1.2"/>',
            f'<rect x="43" y="35" width="7" height="4" rx="1.2" fill="{s}" stroke="{INK}" stroke-width="1.2"/>',
            f'<circle cx="19" cy="46.5" r="6" fill="#1e293b" stroke="{INK}" stroke-width="2"/>',
            f'<circle cx="19" cy="46.5" r="2.5" fill="{lt}"/>',
            f'<circle cx="45" cy="46.5" r="6" fill="#1e293b" stroke="{INK}" stroke-width="2"/>',
            f'<circle cx="45" cy="46.5" r="2.5" fill="{lt}"/>',
        ])

    if motif == "aerospace":
        return "".join([
            f'<path d="M32 8 C40 14 44 24 44 36 L52 44 V50 L42 46 H22 L12 50 V44 L20 36 C20 24 24 14 32 8 Z" fill="{lt}" stroke="{INK}" stroke-width="2.2" stroke-linejoin="round"/>',
            f'<path d="M32 8 C38 14 42 22 42.5 31 H21.5 C22 22 26 14 32 8 Z" fill="{p}" stroke="{INK}" stroke-width="1.9" stroke-linejoin="round"/>',
            f'<circle cx="32" cy="28" r="5" fill="{s}" stroke="{INK}" stroke-width="1.7"/>',
            f'<path d="M26 48 L32 56 L38 48 Z" fill="{s}" stroke="{INK}" stroke-width="1.7" stroke-linejoin="round"/>',
        ])

    if motif == "construction":
        return "".join([
            f'<rect x="10" y="24" width="16" height="30" fill="{sh}" stroke="{INK}" stroke-width="2"/>',
            f'<rect x="24" y="11" width="18" height="43" fill="{p}" stroke="{INK}" stroke-width="2.2"/>',
            f'<rect x="40" y="20" width="14" height="34" fill="{lt}" stroke="{INK}" stroke-width="2"/>',
            f'<path d="M28 17 H38 M28 23 H38 M28 29 H38 M28 35 H38 M28 41 H38" stroke="{s}" stroke-width="1.8" stroke-linecap="round"/>',
            f'<path d="M14 30 H21 M14 36 H21 M14 42 H21 M44 26 H50 M44 32 H50 M44 38 H50" stroke="{INK}" stroke-width="1.4" stroke-linecap="round"/>',
        ])

    if motif == "semiconductor":
        pins = []
        for pos in (20, 28, 36, 44):
            pins.append(f'<line x1="{pos}" y1="8" x2="{pos}" y2="15" stroke="{s}" stroke-width="2.6" stroke-linecap="round"/>')
            pins.append(f'<line x1="{pos}" y1="49" x2="{pos}" y2="56" stroke="{s}" stroke-width="2.6" stroke-linecap="round"/>')
            pins.append(f'<line x1="8" y1="{pos}" x2="15" y2="{pos}" stroke="{s}" stroke-width="2.6" stroke-linecap="round"/>')
            pins.append(f'<line x1="49" y1="{pos}" x2="56" y2="{pos}" stroke="{s}" stroke-width="2.6" stroke-linecap="round"/>')
        return "".join(pins + [
            f'<rect x="14" y="14" width="36" height="36" rx="4.5" fill="{a}" stroke="{INK}" stroke-width="2.2"/>',
            f'<rect x="20" y="20" width="24" height="24" rx="2.5" fill="{p}" stroke="{INK}" stroke-width="1.7"/>',
            f'<rect x="26" y="26" width="12" height="12" rx="1.5" fill="{s}" stroke="{INK}" stroke-width="1.4"/>',
        ])

    if motif == "software":
        return "".join([
            f'<rect x="8" y="11" width="48" height="36" rx="4.5" fill="{a}" stroke="{INK}" stroke-width="2.2"/>',
            f'<rect x="12" y="15" width="40" height="28" rx="2" fill="{lt}" stroke="{INK}" stroke-width="1.5"/>',
            f'<path d="M18 23 L25 29 L18 35" stroke="{p}" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>',
            f'<line x1="29" y1="35" x2="45" y2="35" stroke="{s}" stroke-width="3" stroke-linecap="round"/>',
            f'<line x1="29" y1="24" x2="42" y2="24" stroke="{a}" stroke-width="2.2" stroke-linecap="round"/>',
            f'<rect x="20" y="49" width="24" height="4.5" rx="1.5" fill="{p}" stroke="{INK}" stroke-width="1.8"/>',
        ])

    if motif == "telecom":
        return "".join([
            f'<path d="M21 54 L30 22 H34 L43 54 Z" fill="{sh}" stroke="{INK}" stroke-width="2.1" stroke-linejoin="round"/>',
            f'<path d="M25 42 H39 M27 32 H37" stroke="{INK}" stroke-width="1.7"/>',
            f'<circle cx="32" cy="18" r="4.5" fill="{p}" stroke="{INK}" stroke-width="2"/>',
            f'<path d="M21 12 A14 14 0 0 0 21 25 M43 12 A14 14 0 0 1 43 25" stroke="{p}" stroke-width="2.4" stroke-linecap="round"/>',
            f'<path d="M14 8 A22 22 0 0 0 14 29 M50 8 A22 22 0 0 1 50 29" stroke="{s}" stroke-width="2.4" stroke-linecap="round"/>',
        ])

    if motif == "media_pub":
        return "".join([
            f'<path d="M10 14 C18 12 26 14 32 18 C38 14 46 12 54 14 V48 C46 46 38 48 32 52 C26 48 18 46 10 48 Z" fill="{lt}" stroke="{INK}" stroke-width="2.2" stroke-linejoin="round"/>',
            f'<path d="M32 18 V52" stroke="{INK}" stroke-width="2"/>',
            f'<path d="M15 22 H27 M15 28 H27 M15 34 H25 M37 22 H49 M37 28 H49 M37 34 H47" stroke="{p}" stroke-width="2" stroke-linecap="round"/>',
            f'<rect x="37" y="39" width="11" height="5" rx="1" fill="{s}" stroke="{INK}" stroke-width="1.2"/>',
        ])

    if motif == "highway_rail":
        return "".join([
            f'<rect x="10" y="10" width="44" height="44" rx="7" fill="{p}" stroke="{INK}" stroke-width="2.2"/>',
            f'<path d="M23 12 H41 L50 52 H14 Z" fill="#334155" stroke="{INK}" stroke-width="1.8" stroke-linejoin="round"/>',
            f'<path d="M32 17 V24 M32 29 V36 M32 41 V48" stroke="{s}" stroke-width="2.6" stroke-linecap="round"/>',
            '<path d="M24 14 L18 50 M40 14 L46 50" stroke="#ffffff" stroke-width="1.3" opacity="0.8"/>',
        ])

    if motif == "port_ship":
        return "".join([
            f'<rect x="20" y="16" width="24" height="14" rx="2" fill="{lt}" stroke="{INK}" stroke-width="2"/>',
            f'<rect x="26" y="9" width="12" height="7" rx="1.5" fill="{s}" stroke="{INK}" stroke-width="1.8"/>',
            f'<path d="M9 30 H55 L48 45 H16 Z" fill="{p}" stroke="{INK}" stroke-width="2.2" stroke-linejoin="round"/>',
            f'<path d="M25 22 H39" stroke="{p}" stroke-width="2.2" stroke-linecap="round"/>',
            f'<path d="M9 50 Q16 46 23 50 Q30 54 37 50 Q44 46 55 50" stroke="{a}" stroke-width="2.6" stroke-linecap="round"/>',
        ])

    if motif == "chemical":
        return "".join([
            f'<path d="M26 10 H38 V23 L50 47 C51.5 50.5 49 54.5 45 54.5 H19 C15 54.5 12.5 50.5 14 47 L26 23 Z" fill="{lt}" stroke="{INK}" stroke-width="2.2" stroke-linejoin="round"/>',
            f'<path d="M18.5 39 H45.5 L49.5 47.5 C50.5 50 48.8 53 45.5 53 H18.5 C15.2 53 13.5 50 14.5 47.5 Z" fill="{p}" stroke="{INK}" stroke-width="1.6"/>',
            f'<circle cx="28" cy="45" r="2.2" fill="{s}"/>',
            f'<circle cx="36" cy="47" r="1.8" fill="{lt}"/>',
            f'<rect x="24" y="8" width="16" height="4" rx="1.5" fill="{s}" stroke="{INK}" stroke-width="1.8"/>',
        ])

    # metals (default fallback too)
    return "".join([
        f'<polygon points="32,8 53,24 44,54 20,54 11,24" fill="{p}" stroke="{INK}" stroke-width="2.2" stroke-linejoin="round"/>',
        f'<polygon points="32,8 44,24 32,54 20,24" fill="{s}" stroke="{INK}" stroke-width="1.8" stroke-linejoin="round"/>',
        f'<line x1="11" y1="24" x2="53" y2="24" stroke="{INK}" stroke-width="1.8"/>',
        f'<path d="M25 18 L30 14 M36 33 L41 33" stroke="{lt}" stroke-width="1.6" stroke-linecap="round"/>',
    ])


def generate_svg_for_company(company: dict[str, Any], industry: str, rank: int, motif_seed: int) -> str:
    cid = company["id"]
    body = bespoke_5_0(cid)
    if body is None:
        motif = INDUSTRY_TO_MOTIF.get(industry, "machinery")
        body = render_industry_motif(motif, cid, rank, motif_seed)
    return wrap_svg(body)


def _png_chunk(typ: bytes, data: bytes) -> bytes:
    crc = zlib.crc32(typ + data) & 0xFFFFFFFF
    return struct.pack(">I", len(data)) + typ + data + struct.pack(">I", crc)


def floodfill_transparent_png(path: Path) -> None:
    """Flood-fill near-white outer background to transparent (alpha=0) while preserving internal white fills."""
    raw = path.read_bytes()
    if raw[:8] != b"\x89PNG\r\n\x1a\n":
        return
    pos = 8
    idat = bytearray()
    w = h = bd = ct = 0
    while pos < len(raw):
        ln = struct.unpack(">I", raw[pos : pos + 4])[0]
        typ = raw[pos + 4 : pos + 8]
        chunk = raw[pos + 8 : pos + 8 + ln]
        pos += 12 + ln
        if typ == b"IHDR":
            w, h, bd, ct = struct.unpack(">IIBB", chunk[:10])
        elif typ == b"IDAT":
            idat.extend(chunk)
        elif typ == b"IEND":
            break
    if ct != 6 or bd != 8 or w <= 0 or h <= 0:
        return

    decomp = zlib.decompress(bytes(idat))
    bpp = 4
    stride = w * bpp
    rows: list[bytearray] = []
    prev = bytearray(stride)
    idx = 0
    for _ in range(h):
        ft = decomp[idx]
        idx += 1
        row = bytearray(decomp[idx : idx + stride])
        idx += stride
        if ft == 1:
            for i in range(bpp, stride):
                row[i] = (row[i] + row[i - bpp]) & 0xFF
        elif ft == 2:
            for i in range(stride):
                row[i] = (row[i] + prev[i]) & 0xFF
        elif ft == 3:
            for i in range(stride):
                a = row[i - bpp] if i >= bpp else 0
                row[i] = (row[i] + ((a + prev[i]) >> 1)) & 0xFF
        elif ft == 4:
            for i in range(stride):
                a = row[i - bpp] if i >= bpp else 0
                b = prev[i]
                c = prev[i - bpp] if i >= bpp else 0
                p = a + b - c
                pa, pb, pc = abs(p - a), abs(p - b), abs(p - c)
                pr = a if (pa <= pb and pa <= pc) else (b if pb <= pc else c)
                row[i] = (row[i] + pr) & 0xFF
        rows.append(row)
        prev = row

    def is_outer_white(x: int, y: int) -> bool:
        o = x * 4
        r, g, b, a = rows[y][o], rows[y][o + 1], rows[y][o + 2], rows[y][o + 3]
        return a == 0 or (r >= 242 and g >= 242 and b >= 242)

    visited = bytearray(w * h)
    q: deque[tuple[int, int]] = deque()
    for x in range(w):
        for y in (0, h - 1):
            if is_outer_white(x, y):
                visited[y * w + x] = 1
                q.append((x, y))
    for y in range(1, h - 1):
        for x in (0, w - 1):
            if is_outer_white(x, y):
                visited[y * w + x] = 1
                q.append((x, y))

    while q:
        cx, cy = q.popleft()
        o = cx * 4
        rows[cy][o] = 0
        rows[cy][o + 1] = 0
        rows[cy][o + 2] = 0
        rows[cy][o + 3] = 0
        for nx, ny in ((cx - 1, cy), (cx + 1, cy), (cx, cy - 1), (cx, cy + 1)):
            if 0 <= nx < w and 0 <= ny < h:
                ni = ny * w + nx
                if not visited[ni] and is_outer_white(nx, ny):
                    visited[ni] = 1
                    q.append((nx, ny))

    # Re-encode PNG with filter type 0 (fast & clean)
    out_raw = bytearray()
    for row in rows:
        out_raw.append(0)
        out_raw.extend(row)
    ihdr = struct.pack(">IIBBBBB", w, h, 8, 6, 0, 0, 0)
    png_bytes = (
        b"\x89PNG\r\n\x1a\n"
        + _png_chunk(b"IHDR", ihdr)
        + _png_chunk(b"IDAT", zlib.compress(bytes(out_raw), 9))
        + _png_chunk(b"IEND", b"")
    )
    path.write_bytes(png_bytes)


def rasterize_batch_qlmanage(svg_paths: list[Path], out_dir: Path) -> int:
    """Convert a batch of SVGs to full-bleed 128x128 transparent PNGs using macOS qlmanage."""
    tmp_dir = Path(tempfile.mkdtemp(prefix="cashcow_ql_"))
    try:
        # On 2x Retina macOS, qlmanage -s 128 renders SVG at 0.5x CSS px;
        # scale temp SVG width/height to 256 so the output fills all 128x128 px cleanly.
        scaled_paths: list[Path] = []
        for p in svg_paths:
            sp = tmp_dir / p.name
            sp.write_text(
                p.read_text(encoding="utf-8").replace('width="64" height="64"', 'width="256" height="256"'),
                encoding="utf-8",
            )
            scaled_paths.append(sp)
        cmd = ["qlmanage", "-t", "-s", "128", "-o", str(tmp_dir)] + [str(p) for p in scaled_paths]
        subprocess.run(cmd, capture_output=True, check=True)
        count = 0
        for p in svg_paths:
            generated = tmp_dir / f"{p.name}.png"
            if generated.exists():
                target = out_dir / f"{p.stem}.png"
                shutil.move(str(generated), str(target))
                floodfill_transparent_png(target)
                count += 1
        return count
    finally:
        shutil.rmtree(tmp_dir, ignore_errors=True)


def main() -> None:
    t0 = time.time()
    data = json.loads(DATA_JSON.read_text(encoding="utf-8"))
    companies: list[dict[str, Any]] = data["companies"]

    with CSV_PATH.open("r", encoding="utf-8-sig", newline="") as f:
        csv_by_code = {r["代码"]: r for r in csv.DictReader(f)}

    OUT_DIR.mkdir(parents=True, exist_ok=True)

    # Pre-assign deterministic per-motif sequential rank (sorted by companyId)
    # so every company in the same industry gets a unique (palette, frame, ornament) tuple.
    motif_names = sorted(set(INDUSTRY_TO_MOTIF.values()))
    motif_seed_map = {m: idx + 1 for idx, m in enumerate(motif_names)}
    motif_groups: dict[str, list[str]] = {}
    for c in companies:
        cid = c["id"]
        if bespoke_5_0(cid) is not None:
            continue
        industry = (csv_by_code.get(c["code"]) or {}).get("行业", "").strip()
        m = INDUSTRY_TO_MOTIF.get(industry, "machinery")
        motif_groups.setdefault(m, []).append(cid)
    rank_map: dict[str, tuple[int, int]] = {}
    for m, cids in motif_groups.items():
        for rank, cid in enumerate(sorted(cids)):
            rank_map[cid] = (rank, motif_seed_map[m])

    svg_paths: list[Path] = []
    bespoke_count = 0
    for c in companies:
        code = c["code"]
        cid = c["id"]
        industry = (csv_by_code.get(code) or {}).get("行业", "").strip()
        if bespoke_5_0(cid) is not None:
            bespoke_count += 1
        rank, mseed = rank_map.get(cid, (0, 0))
        svg_text = generate_svg_for_company(c, industry, rank, mseed)
        svg_file = OUT_DIR / f"{cid}.svg"
        svg_file.write_text(svg_text, encoding="utf-8")
        svg_paths.append(svg_file)

    print(f"Generated {len(svg_paths)} SVG logos ({bespoke_count} bespoke 5.0 + {len(svg_paths) - bespoke_count} industry woodcuts) in {time.time() - t0:.2f}s")

    # Rasterize to 128x128 transparent PNGs via qlmanage if available
    png_count = 0
    if shutil.which("qlmanage"):
        t1 = time.time()
        chunk_size = 32
        chunks = [svg_paths[i : i + chunk_size] for i in range(0, len(svg_paths), chunk_size)]
        with concurrent.futures.ThreadPoolExecutor(max_workers=6) as ex:
            for n in ex.map(lambda ch: rasterize_batch_qlmanage(ch, OUT_DIR), chunks):
                png_count += n
        print(f"Rasterized {png_count}/{len(svg_paths)} 128x128 PNG logos via qlmanage in {time.time() - t1:.2f}s")
    else:
        print("qlmanage not found; skipped PNG rasterization")

    svg_bytes = sum(p.stat().st_size for p in OUT_DIR.glob("*.svg"))
    png_bytes = sum(p.stat().st_size for p in OUT_DIR.glob("*.png"))
    svg_hashes = {hashlib.sha256(p.read_bytes()).hexdigest() for p in svg_paths}
    png_paths = [OUT_DIR / f"{p.stem}.png" for p in svg_paths]
    png_hashes = {hashlib.sha256(p.read_bytes()).hexdigest() for p in png_paths if p.exists()}
    print(f"Uniqueness: SVG={len(svg_hashes)}/{len(svg_paths)}, PNG={len(png_hashes)}/{len(png_paths)}")
    assert len(svg_hashes) == len(svg_paths), f"Duplicate SVGs detected: {len(svg_hashes)}/{len(svg_paths)}"
    assert len(png_hashes) == len(png_paths), f"Duplicate PNGs detected: {len(png_hashes)}/{len(png_paths)}"
    print(f"Disk size: SVGs = {svg_bytes / 1024:.1f} KB, PNGs = {png_bytes / 1024:.1f} KB, Total = {(svg_bytes + png_bytes) / 1024:.1f} KB")


if __name__ == "__main__":
    main()
