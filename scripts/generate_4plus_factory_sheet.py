#!/usr/bin/env python3
"""
Fast, concurrent, resumable Eastmoney F10 data pipeline for all A-share companies
with 奶牛总分 >= 4.0 in docs/cash-cow-all-ashares.csv.

Outputs:
  /Users/rongchen/Desktop/cash-cow/backend/data/factory_sheet_4plus.json

Usage:
  python3 scripts/generate_4plus_factory_sheet.py
  python3 scripts/generate_4plus_factory_sheet.py --fresh   # ignore cached API responses
"""

from __future__ import annotations

import argparse
import concurrent.futures
import csv
import datetime as dt
import gzip
import json
import math
import os
import re
import subprocess
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path
from typing import Any

REPO_ROOT = Path("/Users/rongchen/Desktop/cash-cow")
CSV_PATH = REPO_ROOT / "docs" / "cash-cow-all-ashares.csv"
ONEPAGE_TS = REPO_ROOT / "frontend" / "src" / "domain" / "companyOnePage.ts"
RETURN_TS = REPO_ROOT / "frontend" / "src" / "domain" / "shareholderReturn.ts"
OUTPUT_PATH = REPO_ROOT / "backend" / "data" / "factory_sheet_4plus.json"
CACHE_DIR = Path("/tmp/cashcow_4plus_f10_cache")

DATACENTER_URL = "https://datacenter-web.eastmoney.com/api/data/v1/get"
ZYGC_URL = "https://emweb.securities.eastmoney.com/PC_HSF10/BusinessAnalysis/PageAjax"
PUSH2_URL = "https://push2.eastmoney.com/api/qt/stock/get"

YEARS = [2021, 2022, 2023, 2024, 2025]
FINANCIAL_INDUSTRIES = {"银行Ⅱ", "证券Ⅱ", "保险Ⅱ", "多元金融"}

# Exact 21 core companies from backend/internal/model/types.go (code -> companyId)
CORE_CODE_TO_ID: dict[str, str] = {
    "600519.SH": "moutai",
    "000858.SZ": "wuliangye",
    "600887.SH": "yili",
    "600036.SH": "cmb",
    "601288.SH": "abc",
    "601318.SH": "pingan",
    "601088.SH": "shenhua",
    "600938.SH": "cnooc",
    "601857.SH": "petrochina",
    "000333.SZ": "midea",
    "000651.SZ": "gree",
    "600690.SH": "haier",
    "600660.SH": "fuyao",
    "600900.SH": "cypc",
    "600941.SH": "cmcc",
    "601728.SH": "ctcc",
    "002027.SZ": "focus_media",
    "000538.SZ": "yunnan_baiyao",
    "300760.SZ": "mindray",
    "601899.SH": "zijin",
    "600309.SH": "wanhua",
}

SECTOR_NAMES: dict[int, str] = {
    1: "能源",
    2: "消费",
    3: "金融",
    4: "工业",
    5: "科技",
    6: "医药",
    7: "公用",
    8: "交运",
    9: "材料",
}

SUBSECTOR_NAMES: dict[int, str] = {
    1: "高端白酒",
    2: "浓香白酒",
    3: "零售金融",
    4: "智能制造",
    5: "水力发电",
    6: "能源矿山",
    7: "数字科技",
    8: "乳业牧场",
    9: "国有大行",
    10: "综合保险",
    11: "油气开采",
    12: "食品饮料",
    13: "汽车制造",
    14: "高速公路",
    15: "通信运营",
    16: "中药保健",
    17: "铁路港口",
    18: "有色矿业",
    19: "化工建材",
    20: "医疗器械",
    21: "传媒出版",
    22: "核力发电",
    23: "快递航运",
    24: "电工电气",
}

# Mapping from CSV 行业 -> (sector, subSector)
INDUSTRY_MAP: dict[str, tuple[int, int]] = {
    # 能源 (1)
    "煤炭开采": (1, 6),
    "油服工程": (1, 11),
    "炼化及贸易": (1, 11),
    # 消费 (2)
    "白酒Ⅱ": (2, 1),
    "非白酒": (2, 12),
    "饮料乳品": (2, 8),
    "食品加工": (2, 12),
    "休闲食品": (2, 12),
    "调味发酵品Ⅱ": (2, 12),
    "养殖业": (2, 12),
    "种植业": (2, 12),
    "饲料": (2, 12),
    "白色家电": (2, 4),
    "黑色家电": (2, 4),
    "小家电": (2, 4),
    "厨卫电器": (2, 4),
    "其他家电Ⅱ": (2, 4),
    "照明设备Ⅱ": (2, 4),
    "家居用品": (2, 12),
    "服装家纺": (2, 12),
    "纺织制造": (2, 12),
    "个护用品": (2, 12),
    "化妆品": (2, 12),
    "饰品": (2, 12),
    "文娱用品": (2, 12),
    "一般零售": (2, 12),
    "专业连锁Ⅱ": (2, 12),
    "互联网电商": (2, 7),
    "教育": (2, 21),
    # 金融 (3)
    "银行Ⅱ": (3, 3),
    "保险Ⅱ": (3, 10),
    "证券Ⅱ": (3, 3),
    "多元金融": (3, 3),
    # 工业 (4)
    "通用设备": (4, 4),
    "专用设备": (4, 4),
    "自动化设备": (4, 4),
    "工程机械": (4, 4),
    "电机Ⅱ": (4, 24),
    "电网设备": (4, 24),
    "其他电源设备Ⅱ": (4, 24),
    "光伏设备": (4, 24),
    "电池": (4, 24),
    "汽车零部件": (4, 13),
    "乘用车": (4, 13),
    "商用车": (4, 13),
    "摩托车及其他": (4, 13),
    "家电零部件Ⅱ": (4, 4),
    "航天装备Ⅱ": (4, 4),
    "军工电子Ⅱ": (4, 4),
    "专业工程": (4, 4),
    "基础建设": (4, 4),
    "装修装饰Ⅱ": (4, 4),
    "工程咨询服务Ⅱ": (4, 4),
    "专业服务": (4, 4),
    "包装印刷": (4, 4),
    "房地产开发": (4, 4),
    # 科技 (5)
    "软件开发": (5, 7),
    "IT服务Ⅱ": (5, 7),
    "计算机设备": (5, 7),
    "半导体": (5, 7),
    "元件": (5, 7),
    "光学光电子": (5, 7),
    "消费电子": (5, 7),
    "通信设备": (5, 15),
    "通信服务": (5, 15),
    "出版": (5, 21),
    "数字媒体": (5, 21),
    "电视广播Ⅱ": (5, 21),
    "游戏Ⅱ": (5, 21),
    # 医药 (6)
    "中药Ⅱ": (6, 16),
    "化学制药": (6, 16),
    "生物制品": (6, 16),
    "医药商业": (6, 16),
    "医疗器械": (6, 20),
    "医疗服务": (6, 16),
    "医疗美容": (6, 16),
    # 公用 (7)
    "电力": (7, 5),
    "燃气Ⅱ": (7, 5),
    "环境治理": (7, 5),
    # 交运 (8)
    "铁路公路": (8, 14),
    "航运港口": (8, 17),
    "航空机场": (8, 23),
    "物流": (8, 23),
    # 材料 (9)
    "化学制品": (9, 19),
    "化学原料": (9, 19),
    "化学纤维": (9, 19),
    "农化制品": (9, 19),
    "塑料": (9, 19),
    "玻璃玻纤": (9, 19),
    "装修建材": (9, 19),
    "非金属材料Ⅱ": (9, 19),
    "造纸": (9, 19),
    "工业金属": (9, 18),
    "小金属": (9, 18),
    "贵金属": (9, 18),
    "能源金属": (9, 18),
    "普钢": (9, 18),
    "特钢Ⅱ": (9, 18),
}

# Bypass local HTTP/HTTPS proxy (e.g. 127.0.0.1:7897)
OPENER = urllib.request.build_opener(urllib.request.ProxyHandler({}))
HEADERS = {
    "User-Agent": (
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) "
        "AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36"
    ),
    "Referer": "https://emweb.securities.eastmoney.com/",
    "Accept-Encoding": "gzip",
}


def fetch_json(url: str, retries: int = 4, timeout: int = 20) -> Any:
    last_err: Exception | None = None
    for attempt in range(retries):
        try:
            req = urllib.request.Request(url, headers=HEADERS)
            with OPENER.open(req, timeout=timeout) as resp:
                raw = resp.read()
                if resp.headers.get("Content-Encoding") == "gzip" or raw[:2] == b"\x1f\x8b":
                    raw = gzip.decompress(raw)
                return json.loads(raw.decode("utf-8"))
        except Exception as exc:
            last_err = exc
            time.sleep(0.4 * (2**attempt))
    raise RuntimeError(f"Failed to fetch {url}: {last_err}")


def fetch_datacenter_paginated(
    report_name: str,
    columns: str,
    filt: str,
    page_size: int = 500,
) -> list[dict[str, Any]]:
    rows: list[dict[str, Any]] = []
    page = 1
    while True:
        params = urllib.parse.urlencode(
            {
                "reportName": report_name,
                "columns": columns,
                "filter": filt,
                "pageSize": str(page_size),
                "pageNumber": str(page),
            }
        )
        data = fetch_json(f"{DATACENTER_URL}?{params}")
        res = data.get("result") or {}
        batch = res.get("data") or []
        rows.extend(batch)
        pages = int(res.get("pages") or 1)
        if page >= pages or not batch:
            break
        page += 1
    return rows


def load_or_fetch_cache(
    cache_file: Path, fresh: bool, fetcher: Any
) -> Any:
    if not fresh and cache_file.exists():
        try:
            return json.loads(cache_file.read_text(encoding="utf-8"))
        except Exception:
            pass
    data = fetcher()
    cache_file.parent.mkdir(parents=True, exist_ok=True)
    tmp = cache_file.with_suffix(".tmp")
    tmp.write_text(json.dumps(data, ensure_ascii=False), encoding="utf-8")
    tmp.replace(cache_file)
    return data


def code_to_company_id(code: str) -> str:
    if code in CORE_CODE_TO_ID:
        return CORE_CODE_TO_ID[code]
    num, exch = code.split(".")
    return f"{exch.lower()}{num}"


def code_to_emweb(code: str) -> str:
    num, exch = code.split(".")
    return f"{exch.upper()}{num}"


def code_to_push2_secid(code: str) -> str:
    num, exch = code.split(".")
    market = "1" if exch.upper() == "SH" else "0"
    return f"{market}.{num}"


def extract_core_ts_data() -> tuple[dict[str, Any], dict[str, Any]]:
    """Extract exact verified 21-company maps directly from TS source files via Node."""
    node_script = r"""
const fs = require('fs');
function evalConst(filePath, constName) {
  let src = fs.readFileSync(filePath, 'utf8');
  src = src.replace(/^import .*$/gm, '');
  src = src.replace(/^export interface[\s\S]*?^\}/gm, '');
  src = src.replace(/^export function[\s\S]*$/m, '');
  src = src.replace(new RegExp(`export const ${constName}[^=]*=`), `const ${constName} =`);
  return new Function(`${src}\nreturn ${constName};`)();
}
const onePage = evalConst(process.argv[1], 'COMPANY_ONEPAGE_DATA');
const fiveYear = evalConst(process.argv[2], 'FIVE_YEAR_SHAREHOLDER_RETURN');
console.log(JSON.stringify({ onePage, fiveYear }));
"""
    proc = subprocess.run(
        ["node", "-e", node_script, str(ONEPAGE_TS), str(RETURN_TS)],
        capture_output=True,
        text=True,
        check=True,
    )
    parsed = json.loads(proc.stdout)
    return parsed["onePage"], parsed["fiveYear"]


def safe_float(val: Any, default: float = 0.0) -> float:
    if val is None or val == "":
        return default
    try:
        f = float(val)
        return f if math.isfinite(f) else default
    except Exception:
        return default


def batch_fetch_table(
    name: str,
    codes: list[str],
    report_name: str,
    columns: str,
    extra_filter: str,
    batch_size: int,
    fresh: bool,
    workers: int = 8,
) -> dict[str, list[dict[str, Any]]]:
    cache_file = CACHE_DIR / f"table_{name}.json"

    def _fetch_all() -> dict[str, list[dict[str, Any]]]:
        chunks = [codes[i : i + batch_size] for i in range(0, len(codes), batch_size)]
        grouped: dict[str, list[dict[str, Any]]] = {c: [] for c in codes}

        def _fetch_chunk(chunk: list[str]) -> list[dict[str, Any]]:
            in_list = ",".join(f'"{c}"' for c in chunk)
            filt = f"(SECUCODE in ({in_list})){extra_filter}"
            return fetch_datacenter_paginated(report_name, columns, filt)

        with concurrent.futures.ThreadPoolExecutor(max_workers=workers) as ex:
            futs = [ex.submit(_fetch_chunk, ch) for ch in chunks]
            for fut in concurrent.futures.as_completed(futs):
                for row in fut.result():
                    sc = row.get("SECUCODE")
                    if sc in grouped:
                        grouped[sc].append(row)
        return grouped

    return load_or_fetch_cache(cache_file, fresh, _fetch_all)


def fetch_all_zygc(codes: list[str], fresh: bool, workers: int = 16) -> dict[str, list[dict[str, Any]]]:
    zygc_dir = CACHE_DIR / "zygc"
    zygc_dir.mkdir(parents=True, exist_ok=True)
    result: dict[str, list[dict[str, Any]]] = {}

    def _fetch_one(code: str) -> tuple[str, list[dict[str, Any]]]:
        cf = zygc_dir / f"{code}.json"
        if not fresh and cf.exists():
            try:
                return code, json.loads(cf.read_text(encoding="utf-8"))
            except Exception:
                pass
        em = code_to_emweb(code)
        try:
            data = fetch_json(f"{ZYGC_URL}?code={em}")
            rows = data.get("zygcfx") or []
        except Exception:
            rows = []
        cf.write_text(json.dumps(rows, ensure_ascii=False), encoding="utf-8")
        return code, rows

    with concurrent.futures.ThreadPoolExecutor(max_workers=workers) as ex:
        futs = [ex.submit(_fetch_one, c) for c in codes]
        for fut in concurrent.futures.as_completed(futs):
            c, rows = fut.result()
            result[c] = rows
    return result


def fetch_total_shares_push2(codes: list[str], fresh: bool, workers: int = 12) -> dict[str, int]:
    if not codes:
        return {}
    cache_file = CACHE_DIR / "push2_shares.json"
    existing: dict[str, int] = {}
    if not fresh and cache_file.exists():
        try:
            existing = json.loads(cache_file.read_text(encoding="utf-8"))
        except Exception:
            existing = {}

    missing = [c for c in codes if c not in existing]
    if missing:
        def _fetch_one(code: str) -> tuple[str, int]:
            secid = code_to_push2_secid(code)
            try:
                data = fetch_json(f"{PUSH2_URL}?secid={secid}&fields=f84")
                val = (data.get("data") or {}).get("f84")
                if val is not None and val != "-":
                    return code, int(round(float(val)))
            except Exception:
                pass
            return code, 0

        with concurrent.futures.ThreadPoolExecutor(max_workers=workers) as ex:
            for c, sh in ex.map(_fetch_one, missing):
                existing[c] = sh
        cache_file.parent.mkdir(parents=True, exist_ok=True)
        cache_file.write_text(json.dumps(existing, ensure_ascii=False), encoding="utf-8")
    return existing


def shorten_mix_name(raw: str) -> str:
    s = (raw or "").strip()
    # If outer label is generic (e.g. "产品销售收入(印制电路板业务)"), prefer descriptive parenthetical content
    m_paren = re.match(r"^(?:产品销售收入|主营业务收入|营业收入|主营业务|产品销售)[（(]([^）)]+)[）)]$", s)
    if m_paren:
        inner = m_paren.group(1).strip()
        if inner and inner not in ("补充", "含税", "不含税"):
            s = inner
    # Strip parenthetical notes like (补充), （含税）, (产品)
    s = re.sub(r"[（(][^）)]*[）)]", "", s).strip()
    # Remove common verbose prefixes/suffixes
    for pat in [
        r"^其中[:：]",
        r"营业收入$",
        r"主营业务收入$",
        r"产品及服务$",
        r"产品销售$",
        r"销售收入$",
        r"及相关服务$",
        r"及服务$",
        r"及配件$",
        r"业务$",
        r"系列$",
        r"产品$",
        r"销售$",
        r"类$",
    ]:
        cand = re.sub(pat, "", s).strip()
        if len(cand) >= 2:
            s = cand
    s = s.replace(" ", "").replace("、", "/").replace("，", "/")
    if not s:
        return "主营业务"
    if len(s) > 6:
        s = s[:6]
    return s


def is_elimination_or_other(name: str) -> tuple[bool, bool]:
    n = (name or "").strip()
    is_elim = (
        n.startswith("其中:")
        or n.startswith("其中：")
        or any(k in n for k in ("抵销", "抵消", "减:", "减：", "分部间", "内部交易", "合计", "小计"))
    )
    is_other = (
        n in ("其他", "其他业务", "其他(补充)", "其他（补充）", "其他收入", "其他产品", "补充")
        or n.startswith("其他")
    )
    return is_elim, is_other


def build_revenue_mix(
    zygc_rows: list[dict[str, Any]], industry: str
) -> tuple[int, list[dict[str, Any]]]:
    """Return (mixYear, revenueMix) with 2-3 items, concise names <= 6 chars, pct summing to 100.0."""
    by_date: dict[str, list[dict[str, Any]]] = {}
    for r in zygc_rows:
        d = (r.get("REPORT_DATE") or "")[:10]
        if d:
            by_date.setdefault(d, []).append(r)

    # Prefer 2025-12-31, then 2024-12-31, then 2025-06-30, then 2026-06-30, then latest
    preferred_dates = ["2025-12-31", "2024-12-31", "2025-06-30", "2026-06-30", "2024-06-30"]
    ordered_dates = [d for d in preferred_dates if d in by_date] + [
        d for d in sorted(by_date.keys(), reverse=True) if d not in preferred_dates
    ]

    for date_str in ordered_dates:
        mix_year = int(date_str[:4])
        if mix_year > 2025:
            mix_year = 2025
        elif mix_year < 2024:
            mix_year = 2024
        rows_for_date = by_date[date_str]

        # Try MAINOP_TYPE: '2' (by product) -> '1' (by industry) -> '3' (by region)
        for mtype in ("2", "1", "3"):
            typed = [r for r in rows_for_date if str(r.get("MAINOP_TYPE") or "") == mtype]
            if not typed:
                continue

            # Extract positive non-elimination items
            named_items: list[tuple[str, float, bool]] = []
            for r in typed:
                raw_name = (r.get("ITEM_NAME") or "").strip()
                is_elim, is_other = is_elimination_or_other(raw_name)
                if is_elim:
                    continue
                val = safe_float(r.get("MAIN_BUSINESS_INCOME"), 0.0)
                ratio = safe_float(r.get("MBI_RATIO"), 0.0)
                weight = val if val > 0 else (ratio if ratio > 0 else 0.0)
                if weight <= 0:
                    continue
                named_items.append((raw_name, weight, is_other))

            if not named_items:
                continue

            total_w = sum(w for _, w, _ in named_items)
            if total_w <= 0:
                continue

            # Aggregate non-other items by shortened name, and sum other items
            agg: dict[str, float] = {}
            other_w = 0.0
            for raw_name, w, is_other in named_items:
                if is_other:
                    other_w += w
                else:
                    short = shorten_mix_name(raw_name)
                    if short == "其他":
                        other_w += w
                    else:
                        agg[short] = agg.get(short, 0.0) + w

            sorted_main = sorted(agg.items(), key=lambda kv: kv[1], reverse=True)
            if not sorted_main:
                continue

            # If only 1 item accounts for >= 99.95% (single-line disclosure), try next MAINOP_TYPE first
            if len(sorted_main) == 1 and (other_w / total_w) < 0.001 and mtype != "3":
                continue

            top_items = sorted_main[:2]
            rest_w = sum(w for _, w in sorted_main[2:]) + other_w

            result_items: list[dict[str, Any]] = []
            for name, w in top_items:
                pct = round((w / total_w) * 100.0, 1)
                if pct > 0:
                    result_items.append({"name": name, "pct": pct})

            rest_pct = round(100.0 - sum(x["pct"] for x in result_items), 1)
            if rest_pct > 0:
                result_items.append({"name": "其他", "pct": rest_pct})
            elif len(result_items) == 1:
                # Edge case: 1 item rounded to 100.0
                if mtype != "3":
                    continue
                result_items[0]["pct"] = 99.9
                result_items.append({"name": "其他", "pct": 0.1})
            elif len(result_items) >= 2:
                # Re-adjust last item so sum is strictly 100.0
                diff = round(100.0 - sum(x["pct"] for x in result_items), 1)
                result_items[-1]["pct"] = round(result_items[-1]["pct"] + diff, 1)

            # Final sanity check: 2-3 items, all > 0, sum == 100.0
            if 2 <= len(result_items) <= 3 and all(x["pct"] > 0 for x in result_items):
                total_pct = round(sum(x["pct"] for x in result_items), 1)
                if abs(total_pct - 100.0) <= 0.05:
                    return mix_year, result_items

    # Fallback if no usable zygc found
    clean_ind = shorten_mix_name(industry.replace("Ⅱ", ""))
    if clean_ind == "其他":
        clean_ind = "核心主业"
    return 2025, [{"name": clean_ind, "pct": 95.0}, {"name": "其他", "pct": 5.0}]


def parse_buyback_year(row: dict[str, Any]) -> int | None:
    """Attribute implemented buyback amount to completion/update year."""
    for key in ("FINISHDATE", "UPDATEDATE", "REPURENDDATE", "REPURSTARTDATE", "DIM_DATE"):
        val = row.get(key)
        if val and isinstance(val, str) and len(val) >= 4 and val[:4].isdigit():
            return int(val[:4])
    return None


def is_cancel_buyback(row: dict[str, Any]) -> bool:
    obj = str(row.get("REPUROBJECTIVE") or "")
    return any(k in obj for k in ("注销", "减少注册资本", "减少公司注册资本"))


# Curated (verb, product) overrides for well-known companies & companies whose
# F10 revenueMix[0] is generic/regional/accounting-labeled.
CURATED_COMPANY_PRODUCTS: dict[str, tuple[str, str]] = {
    # 白酒 / 啤酒 / 饮料 / 食品
    "山西汾酒": ("售出", "汾酒"),
    "泸州老窖": ("售出", "老窖"),
    "洋河股份": ("售出", "洋河酒"),
    "古井贡酒": ("售出", "古井酒"),
    "今世缘": ("售出", "白酒"),
    "迎驾贡酒": ("售出", "白酒"),
    "口子窖": ("售出", "白酒"),
    "舍得酒业": ("售出", "白酒"),
    "水井坊": ("售出", "白酒"),
    "老白干酒": ("售出", "白酒"),
    "青岛啤酒": ("售出", "啤酒"),
    "重庆啤酒": ("售出", "啤酒"),
    "燕京啤酒": ("售出", "啤酒"),
    "珠江啤酒": ("售出", "啤酒"),
    "海天味业": ("售出", "酱油"),
    "千禾味业": ("售出", "酱油"),
    "中炬高新": ("售出", "酱油"),
    "承德露露": ("售出", "杏仁露"),
    "养元饮品": ("售出", "核桃乳"),
    "东鹏饮料": ("售出", "功能饮料"),
    "涪陵榨菜": ("售出", "榨菜"),
    "双汇发展": ("售出", "肉制品"),
    "广州酒家": ("售出", "月饼"),
    "洽洽食品": ("售出", "瓜子"),
    "安琪酵母": ("售出", "酵母"),
    "桃李面包": ("售出", "面包"),
    "绝味食品": ("售出", "卤味"),
    "元祖股份": ("售出", "糕点"),
    "苏垦农发": ("售出", "粮油"),
    "北大荒": ("产出", "粮食"),
    # 医药 / 中药 / 医疗器械
    "东阿阿胶": ("售出", "阿胶"),
    "片仔癀": ("售出", "片仔癀"),
    "同仁堂": ("售出", "中药"),
    "健民集团": ("售出", "中药"),
    "天士力": ("售出", "中药"),
    "济川药业": ("售出", "中药"),
    "华润三九": ("售出", "感冒药"),
    "马应龙": ("售出", "痔疮膏"),
    "江中药业": ("售出", "健胃药"),
    "羚锐制药": ("售出", "贴膏"),
    "葵花药业": ("售出", "儿童药"),
    "恒瑞医药": ("售出", "创新药"),
    "华东医药": ("售出", "药品"),
    "百洋制药": ("售出", "钙剂"),
    "京新药业": ("售出", "化药"),
    "卫信康": ("售出", "维生素"),
    "华特达因": ("售出", "滴剂"),
    "华兰生物": ("售出", "血制品"),
    "安科生物": ("售出", "生物药"),
    "我武生物": ("售出", "滴剂"),
    "特宝生物": ("售出", "生物药"),
    "九州通": ("配送", "药品"),
    "健帆生物": ("交付", "灌流器"),
    "九安医疗": ("交付", "医疗器械"),
    "鱼跃医疗": ("交付", "医疗器械"),
    "惠泰医疗": ("交付", "医疗器械"),
    "开立医疗": ("交付", "超声仪"),
    "新产业": ("交付", "诊断仪"),
    "安图生物": ("交付", "诊断试剂"),
    # 科技 / 电子 / 软件 / 通信
    "海康威视": ("交付", "安防设备"),
    "大华股份": ("交付", "安防设备"),
    "法拉电子": ("交付", "电容"),
    "沪电股份": ("交付", "电路板"),
    "生益科技": ("交付", "电路板"),
    "依顿电子": ("交付", "电路板"),
    "深南电路": ("交付", "电路板"),
    "胜宏科技": ("交付", "电路板"),
    "景旺电子": ("交付", "电路板"),
    "世运电路": ("交付", "电路板"),
    "恒生电子": ("交付", "软件"),
    "同花顺": ("交付", "软件"),
    "宝信软件": ("交付", "软件"),
    "博思软件": ("交付", "软件"),
    "上海钢联": ("提供", "数据服务"),
    "亿联网络": ("交付", "通信终端"),
    "瑞芯微": ("交付", "芯片"),
    "澜起科技": ("交付", "芯片"),
    "兆易创新": ("交付", "存储芯片"),
    "圣邦股份": ("交付", "模拟芯片"),
    "立讯精密": ("交付", "电子件"),
    "传音控股": ("售出", "手机"),
    # 家电 / 家居 / 消费品 / 黄金珠宝
    "苏泊尔": ("交付", "厨电"),
    "海信家电": ("交付", "家电"),
    "老板电器": ("交付", "油烟机"),
    "九阳股份": ("交付", "小家电"),
    "新宝股份": ("交付", "小家电"),
    "石头科技": ("交付", "扫地机"),
    "科沃斯": ("交付", "扫地机"),
    "小熊电器": ("交付", "小家电"),
    "欧普照明": ("售出", "灯具"),
    "公牛集团": ("售出", "插座"),
    "欧派家居": ("交付", "衣柜"),
    "顾家家居": ("交付", "沙发"),
    "索菲亚": ("交付", "衣柜"),
    "松霖科技": ("交付", "卫浴"),
    "嘉益股份": ("售出", "保温杯"),
    "老凤祥": ("售出", "金饰"),
    "菜百股份": ("售出", "黄金"),
    "周大生": ("售出", "金饰"),
    "潮宏基": ("售出", "金饰"),
    "飞亚达": ("售出", "腕表"),
    "森马服饰": ("售出", "服饰"),
    "海澜之家": ("售出", "男装"),
    "比音勒芬": ("售出", "服饰"),
    "伟星股份": ("售出", "纽扣拉链"),
    "珀莱雅": ("售出", "护肤品"),
    "丸美生物": ("售出", "护肤品"),
    "百亚股份": ("售出", "卫生巾"),
    "晨光股份": ("售出", "文具"),
    # 汽车 / 工业 / 机械 / 电网
    "宇通客车": ("交付", "客车"),
    "长城汽车": ("交付", "汽车"),
    "江铃汽车": ("交付", "轻卡"),
    "比亚迪": ("交付", "汽车"),
    "长安汽车": ("交付", "汽车"),
    "华域汽车": ("交付", "汽配"),
    "星宇股份": ("交付", "车灯"),
    "伯特利": ("交付", "制动件"),
    "新坐标": ("交付", "汽配"),
    "隆鑫通用": ("交付", "摩托车"),
    "春风动力": ("交付", "摩托车"),
    "安徽合力": ("交付", "叉车"),
    "杭叉集团": ("交付", "叉车"),
    "浙江鼎力": ("交付", "高空车"),
    "景津装备": ("交付", "压滤机"),
    "纽威股份": ("交付", "阀门"),
    "川仪股份": ("交付", "仪表"),
    "海天精工": ("交付", "机床"),
    "豪迈科技": ("交付", "模具"),
    "长盛轴承": ("交付", "轴承"),
    "中创智领": ("交付", "汽配"),
    "陕鼓动力": ("交付", "压缩机"),
    "汇川技术": ("交付", "工控设备"),
    "中控技术": ("交付", "工控系统"),
    "大豪科技": ("交付", "电控系统"),
    "杰克科技": ("交付", "缝纫机"),
    "国电南瑞": ("交付", "电网设备"),
    "思源电气": ("交付", "电网设备"),
    "四方股份": ("交付", "电网设备"),
    "平高电气": ("交付", "开关设备"),
    "许继电气": ("交付", "电网设备"),
    "三星医疗": ("交付", "电表"),
    "海兴电力": ("交付", "电表"),
    "正泰电器": ("交付", "低压电器"),
    "宏发股份": ("交付", "继电器"),
    "宁德时代": ("交付", "电池"),
    # 材料 / 化工 / 钢铁 / 煤炭 / 油气 / 矿业
    "宝钢股份": ("生产", "钢材"),
    "中信特钢": ("生产", "特钢"),
    "伟星新材": ("生产", "管材"),
    "东方雨虹": ("生产", "防水材料"),
    "北新建材": ("生产", "石膏板"),
    "海螺水泥": ("生产", "水泥"),
    "金禾实业": ("生产", "甜味剂"),
    "蓝晓科技": ("生产", "吸附材料"),
    "海利得": ("生产", "涤纶丝"),
    "龙佰集团": ("生产", "钛白粉"),
    "扬农化工": ("生产", "农药"),
    "华鲁恒升": ("生产", "化工品"),
    "卫星化学": ("生产", "化工品"),
    "新和成": ("生产", "维生素"),
    "太阳纸业": ("生产", "纸品"),
    "裕同科技": ("生产", "精品包装"),
    "永新股份": ("生产", "彩印包装"),
    "玲珑轮胎": ("生产", "轮胎"),
    "赛轮轮胎": ("生产", "轮胎"),
    "森麒麟": ("生产", "轮胎"),
    "中煤能源": ("开采", "煤炭"),
    "陕西煤业": ("开采", "煤炭"),
    "兖矿能源": ("开采", "煤炭"),
    "潞安环能": ("开采", "煤炭"),
    "淮北矿业": ("开采", "煤炭"),
    "平煤股份": ("开采", "煤炭"),
    "山煤国际": ("开采", "煤炭"),
    "广汇能源": ("开采", "能源"),
    "山金国际": ("开采", "黄金"),
    "山东黄金": ("开采", "黄金"),
    "中金黄金": ("开采", "黄金"),
    "洛阳钼业": ("开采", "铜钴"),
    "中国铝业": ("生产", "电解铝"),
    "云铝股份": ("生产", "电解铝"),
    "神火股份": ("生产", "电解铝"),
    # 交运 / 港口 / 物流 / 出版 / 地产 / 工程 / 油服
    "青岛港": ("吞吐", "货物"),
    "秦港股份": ("吞吐", "煤炭"),
    "上港集团": ("吞吐", "集装箱"),
    "唐山港": ("吞吐", "货物"),
    "招商港口": ("吞吐", "集装箱"),
    "中谷物流": ("承运", "集装箱"),
    "中远海控": ("承运", "集装箱"),
    "招商轮船": ("承运", "油轮货"),
    "华贸物流": ("承运", "货运"),
    "嘉友国际": ("承运", "跨境物流"),
    "顺丰控股": ("承运", "快递"),
    "圆通速递": ("承运", "快递"),
    "韵达股份": ("承运", "快递"),
    "建发股份": ("供应", "大宗商品"),
    "厦门空港": ("服务", "航空"),
    "上海机场": ("服务", "航空"),
    "大秦铁路": ("承运", "煤炭"),
    "京沪高铁": ("承运", "旅客"),
    "广深铁路": ("承运", "旅客"),
    "新华文轩": ("发行", "图书"),
    "吉比特": ("运营", "游戏"),
    "第一医药": ("售出", "药品"),
    "中国外运": ("承运", "货运"),
    "爱尔眼科": ("提供", "眼科诊疗"),
    "今天国际": ("交付", "物流系统"),
    "中国电研": ("提供", "检测认证"),
    "中南传媒": ("发行", "图书"),
    "凤凰传媒": ("发行", "图书"),
    "皖新传媒": ("发行", "图书"),
    "山东出版": ("发行", "图书"),
    "中原传媒": ("发行", "图书"),
    "中文传媒": ("发行", "图书"),
    "长江传媒": ("发行", "图书"),
    "中国国贸": ("出租", "写字楼"),
    "富森美": ("出租", "卖场"),
    "汇通能源": ("出租", "物业"),
    "中海油服": ("提供", "油服"),
    "海油发展": ("提供", "油服"),
    "海油工程": ("承建", "海工"),
    "中国交建": ("承建", "基建"),
    "隧道股份": ("承建", "隧道"),
    "江河集团": ("承建", "幕墙"),
    "亚翔集成": ("承建", "洁净室"),
    "三维化学": ("承建", "化工工程"),
    "镇海股份": ("承建", "石化工程"),
}

# Fallback (verb, product) by industry when mix0 is unusable
INDUSTRY_DEFAULT_PRODUCT: dict[str, tuple[str, str]] = {
    "白酒Ⅱ": ("售出", "白酒"),
    "非白酒": ("售出", "饮品"),
    "饮料乳品": ("售出", "饮品"),
    "食品加工": ("售出", "食品"),
    "休闲食品": ("售出", "零食"),
    "调味发酵品Ⅱ": ("售出", "调味品"),
    "养殖业": ("售出", "农产品"),
    "种植业": ("售出", "农产品"),
    "饲料": ("售出", "饲料"),
    "白色家电": ("交付", "家电"),
    "黑色家电": ("交付", "家电"),
    "小家电": ("交付", "小家电"),
    "厨卫电器": ("交付", "厨电"),
    "其他家电Ⅱ": ("交付", "家电"),
    "照明设备Ⅱ": ("售出", "灯具"),
    "家居用品": ("售出", "家居"),
    "服装家纺": ("售出", "服饰"),
    "纺织制造": ("生产", "面料"),
    "个护用品": ("售出", "个护品"),
    "化妆品": ("售出", "护肤品"),
    "饰品": ("售出", "金饰"),
    "文娱用品": ("售出", "文具"),
    "一般零售": ("售出", "商品"),
    "专业连锁Ⅱ": ("售出", "商品"),
    "互联网电商": ("售出", "商品"),
    "教育": ("提供", "教育"),
    "通用设备": ("交付", "设备"),
    "专用设备": ("交付", "设备"),
    "自动化设备": ("交付", "工控设备"),
    "工程机械": ("交付", "工程机械"),
    "电机Ⅱ": ("交付", "电机"),
    "电网设备": ("交付", "电网设备"),
    "其他电源设备Ⅱ": ("交付", "电源设备"),
    "光伏设备": ("交付", "光伏设备"),
    "电池": ("交付", "电池"),
    "汽车零部件": ("交付", "汽配"),
    "乘用车": ("交付", "汽车"),
    "商用车": ("交付", "商用车"),
    "摩托车及其他": ("交付", "摩托车"),
    "家电零部件Ⅱ": ("交付", "家电配件"),
    "航天装备Ⅱ": ("交付", "航天装备"),
    "军工电子Ⅱ": ("交付", "军工电子"),
    "专业工程": ("承建", "工程"),
    "基础建设": ("承建", "基建"),
    "装修装饰Ⅱ": ("承建", "装饰"),
    "工程咨询服务Ⅱ": ("提供", "工程咨询"),
    "专业服务": ("提供", "专业服务"),
    "包装印刷": ("生产", "包装"),
    "房地产开发": ("交付", "物业"),
    "软件开发": ("交付", "软件"),
    "IT服务Ⅱ": ("提供", "IT服务"),
    "计算机设备": ("交付", "硬件"),
    "半导体": ("交付", "芯片"),
    "元件": ("交付", "电子元件"),
    "光学光电子": ("交付", "光学件"),
    "消费电子": ("交付", "电子件"),
    "通信设备": ("交付", "通信设备"),
    "通信服务": ("提供", "通信服务"),
    "出版": ("发行", "图书"),
    "数字媒体": ("运营", "内容"),
    "电视广播Ⅱ": ("运营", "传媒"),
    "游戏Ⅱ": ("运营", "游戏"),
    "中药Ⅱ": ("售出", "中药"),
    "化学制药": ("售出", "药品"),
    "生物制品": ("售出", "生物药"),
    "医药商业": ("配送", "药品"),
    "医疗器械": ("交付", "医疗器械"),
    "医疗服务": ("提供", "医疗服务"),
    "医疗美容": ("售出", "医美产品"),
    "煤炭开采": ("开采", "煤炭"),
    "油服工程": ("提供", "油服"),
    "炼化及贸易": ("生产", "石化品"),
    "航运港口": ("承运", "货物"),
    "航空机场": ("服务", "航空"),
    "物流": ("承运", "货运"),
    "化学制品": ("生产", "化工品"),
    "化学原料": ("生产", "化工品"),
    "化学纤维": ("生产", "化纤"),
    "农化制品": ("生产", "农化品"),
    "塑料": ("生产", "塑料"),
    "玻璃玻纤": ("生产", "玻璃"),
    "装修建材": ("生产", "建材"),
    "非金属材料Ⅱ": ("生产", "新材料"),
    "造纸": ("生产", "纸品"),
    "工业金属": ("生产", "金属"),
    "小金属": ("生产", "稀有金属"),
    "贵金属": ("开采", "黄金"),
    "能源金属": ("生产", "锂钴"),
    "普钢": ("生产", "钢材"),
    "特钢Ⅱ": ("生产", "特钢"),
}


def clean_product_from_mix(raw: str) -> str:
    """Clean a revenueMix[0].name into a natural 2-4 char everyday Chinese product noun."""
    s = (raw or "").strip()
    if "/" in s:
        s = s.split("/")[0].strip()
    # Reject generic / regional / accounting / non-Chinese labels
    bad_markers = (
        "主业", "其他", "公司", "分部", "国内", "国外", "境内", "境外",
        "地区", "华东", "华南", "华北", "华中", "西南", "西北", "东北", "北部", "中部", "南部",
        "中国", "建造", "前五", "非酒", "合计", "小计", "贸易", "商业", "工业",
        "行业", "销售商品", "市场服务", "收入",
    )
    if any(b in s for b in bad_markers):
        return ""
    if not re.search(r"[\u4e00-\u9fff]", s):
        return ""

    # Strip verbose accounting/modifier suffixes
    for pat in (
        r"^销售",
        r"^生产",
        r"^自产",
        r"^中高档",
        r"^高端",
        r"^普通",
        r"^一次性的?",
        r"^一次性使用",
        r"^智能",
        r"^工业自动化",
        r"及相关.*$",
        r"及配套.*$",
        r"及配件.*$",
        r"及零件.*$",
        r"及服务.*$",
        r"及系列.*$",
        r"及其他.*$",
        r"及其.*$",
        r"应用产品$",
        r"产品$",
        r"系列$",
        r"业务$",
        r"销售$",
        r"制造$",
        r"制造业$",
        r"服务$",
        r"整机$",
        r"零件$",
        r"配件$",
        r"类$",
    ):
        cand = re.sub(pat, "", s).strip()
        if len(cand) >= 2:
            s = cand

    # Reject if still generic or truncated awkward length > 4
    if s in ("", "产品", "商品", "材料", "设备", "系统", "工程", "建筑", "医药", "食品", "电子", "机械", "软件业", "医疗"):
        return ""
    if len(s) > 4:
        # Try keeping meaningful 4-char core if it ends with a clean noun
        if any(s.endswith(suf) for suf in ("设备", "材料", "芯片", "药物", "用药", "药品", "制剂", "疫苗", "包装", "制品", "电器", "元件", "终端", "软件", "系统", "汽车", "机械", "仪器", "仪表", "零件", "配件", "玻璃", "塑料", "纤维", "涂料", "树脂", "家具", "家电", "酒类")):
            s = s[-4:]
        else:
            return ""
    if len(s) < 2:
        return ""
    return s


def derive_physical_verb_product(
    name: str, industry: str, revenue_mix: list[dict[str, Any]]
) -> tuple[str, str]:
    """Return natural Chinese (verb, product) for FactorySheet / LedgerCard."""
    # 1. Exact financial / utility / highway rules
    if industry == "银行Ⅱ":
        return ("收息", "")
    if industry == "保险Ⅱ":
        return ("收保费", "")
    if industry == "证券Ⅱ":
        return ("收佣", "")
    if industry == "多元金融":
        return ("创收", "")
    if industry == "铁路公路":
        if any(k in name for k in ("铁", "大秦", "京沪", "广深")):
            return ("承运", "铁路")
        return ("收通行费", "")
    if industry == "电力":
        if "水电" in name or "桂冠" in name or "川投" in name or "国投电力" in name:
            return ("发出", "水电")
        if "核" in name:
            return ("发出", "核电")
        return ("发出", "电力")
    if industry == "燃气Ⅱ":
        return ("供应", "燃气")
    if industry == "环境治理":
        if "水" in name or "环保" in name:
            return ("处理", "污水")
        return ("提供", "环保")

    # 2. Curated company-specific map
    if name in CURATED_COMPANY_PRODUCTS:
        return CURATED_COMPANY_PRODUCTS[name]

    # 3. Clean primary product from real 2025 revenueMix[0]
    default_verb, default_prod = INDUSTRY_DEFAULT_PRODUCT.get(industry, ("交付", "产品"))
    mix0 = revenue_mix[0]["name"] if revenue_mix else ""
    cleaned = clean_product_from_mix(mix0)
    if cleaned:
        return (default_verb, cleaned)

    # 4. Clean industry default
    return (default_verb, default_prod)


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--fresh", action="store_true", help="Ignore local cache and re-fetch all API data")
    args = parser.parse_args()

    t0 = time.time()
    print(f"[1/6] Loading CSV from {CSV_PATH} ...")
    with CSV_PATH.open("r", encoding="utf-8-sig", newline="") as f:
        all_rows = list(csv.DictReader(f))

    four_plus_rows = [
        r for r in all_rows if safe_float(r.get("奶牛总分(满分5)"), 0.0) >= 4.0
    ]
    print(f"      Total CSV rows: {len(all_rows)}, >= 4.0 rows: {len(four_plus_rows)}")

    # Separate 17 overlapping core vs 428 newly added
    core_overlap = [r for r in four_plus_rows if r["代码"] in CORE_CODE_TO_ID]
    new_rows = [r for r in four_plus_rows if r["代码"] not in CORE_CODE_TO_ID]
    new_codes = [r["代码"] for r in new_rows]
    print(f"      Core overlap: {len(core_overlap)}, Newly added: {len(new_rows)}")

    print("[2/6] Extracting exact verified 21 core companies from TS files ...")
    core_onepage, core_return = extract_core_ts_data()
    assert len(core_onepage) == 21, f"Expected 21 core onePage, got {len(core_onepage)}"
    assert len(core_return) == 21, f"Expected 21 core fiveYearReturn, got {len(core_return)}"

    print(f"[3/6] Batch-fetching Eastmoney F10 tables for {len(new_codes)} new companies ...")
    year_dates = "('2021-12-31','2022-12-31','2023-12-31','2024-12-31','2025-12-31')"
    income_map = batch_fetch_table(
        "income",
        new_codes,
        "RPT_DMSK_FN_INCOME",
        "SECUCODE,REPORT_DATE,TOTAL_OPERATE_INCOME,OPERATE_INCOME,OPERATE_COST,PARENT_NETPROFIT",
        f"(REPORT_DATE in {year_dates})",
        batch_size=25,
        fresh=args.fresh,
    )
    cashflow_map = batch_fetch_table(
        "cashflow",
        new_codes,
        "RPT_DMSK_FN_CASHFLOW",
        "SECUCODE,REPORT_DATE,NETCASH_OPERATE,CONSTRUCT_LONG_ASSET",
        f"(REPORT_DATE in {year_dates})",
        batch_size=25,
        fresh=args.fresh,
    )
    div_map = batch_fetch_table(
        "dividend",
        new_codes,
        "RPT_SHAREBONUS_DET",
        "SECUCODE,REPORT_DATE,PRETAX_BONUS_RMB,TOTAL_SHARES,EX_DIVIDEND_DATE,ASSIGN_PROGRESS",
        "(REPORT_DATE>='2021-01-01')",
        batch_size=15,
        fresh=args.fresh,
    )
    buyback_map = batch_fetch_table(
        "buyback",
        new_codes,
        "RPTA_WEB_GETHGLIST_NEW",
        "SECUCODE,REPUROBJECTIVE,REPURPROGRESS,REPURAMOUNT,UPDATEDATE,FINISHDATE,REPURSTARTDATE,REPURENDDATE,DIM_DATE",
        "",
        batch_size=20,
        fresh=args.fresh,
    )
    print(f"      Datacenter tables fetched in {time.time() - t0:.1f}s")

    print(f"[4/6] Fetching Eastmoney F10 revenue mix (zygcfx) for {len(new_codes)} new companies ...")
    t1 = time.time()
    zygc_map = fetch_all_zygc(new_codes, fresh=args.fresh, workers=16)
    print(f"      zygcfx fetched in {time.time() - t1:.1f}s")

    # Find companies missing totalShares from RPT_SHAREBONUS_DET
    missing_shares_codes: list[str] = []
    for code in new_codes:
        has_sh = any(safe_float(d.get("TOTAL_SHARES"), 0.0) > 0 for d in div_map.get(code, []))
        if not has_sh:
            missing_shares_codes.append(code)
    push2_shares = fetch_total_shares_push2(missing_shares_codes, fresh=args.fresh)
    if missing_shares_codes:
        print(f"      Fetched push2 totalShares fallback for {len(missing_shares_codes)} companies")

    print("[5/6] Assembling Company, OnePage, and FiveYearReturn records ...")
    onepage_out: dict[str, Any] = dict(core_onepage)
    return_out: dict[str, Any] = dict(core_return)
    companies_out: list[dict[str, Any]] = []

    complete_count = 0
    partial_count = 0
    missing_2025_income: list[str] = []
    fallback_mix_codes: list[str] = []

    for row in new_rows:
        code = row["代码"]
        name = row["公司"].strip()
        industry = row["行业"].strip()
        cid = code_to_company_id(code)
        is_fin = industry in FINANCIAL_INDUSTRIES
        sector, sub_sector = INDUSTRY_MAP.get(industry, (4, 4))

        # 1. All-time metrics from CSV
        csv_div_yi = safe_float(row.get("累计分红(亿)"), 0.0)
        csv_bb_yi = safe_float(row.get("累计回购(亿)"), 0.0)
        csv_fin_yi = safe_float(row.get("累计融资(亿)"), 0.0)
        csv_rtf = safe_float(row.get("回报/融资(倍)"), 0.0)
        all_time_return_yi = round(csv_div_yi + csv_bb_yi, 1)
        all_time_buyback_yi = round(csv_bb_yi, 1)
        all_time_financing_yi = round(csv_fin_yi, 1)
        if all_time_financing_yi > 0:
            return_to_financing = round(all_time_return_yi / all_time_financing_yi, 1)
        else:
            return_to_financing = round(csv_rtf, 1)

        # 2. Index income & cashflow by year
        inc_by_year: dict[int, dict[str, Any]] = {}
        for r in income_map.get(code, []):
            y = int((r.get("REPORT_DATE") or "0000")[:4])
            if y in YEARS:
                inc_by_year[y] = r

        cf_by_year: dict[int, dict[str, Any]] = {}
        for r in cashflow_map.get(code, []):
            y = int((r.get("REPORT_DATE") or "0000")[:4])
            if y in YEARS:
                cf_by_year[y] = r

        # 3. Latest total shares
        div_rows = sorted(
            div_map.get(code, []),
            key=lambda d: str(d.get("REPORT_DATE") or ""),
            reverse=True,
        )
        latest_shares = 0
        for d in div_rows:
            sh = safe_float(d.get("TOTAL_SHARES"), 0.0)
            if sh > 0:
                latest_shares = int(round(sh))
                break
        if latest_shares <= 0:
            latest_shares = push2_shares.get(code, 0)
        if latest_shares <= 0:
            latest_shares = 100_000_000  # safe fallback

        # 4. Dividends by fiscal year (2021..2025)
        dps_by_year: dict[int, float] = {y: 0.0 for y in YEARS}
        div_rmb_by_year: dict[int, float] = {y: 0.0 for y in YEARS}
        for d in div_rows:
            prog = str(d.get("ASSIGN_PROGRESS") or "")
            if any(bad in prog for bad in ("不分配", "未通过", "取消", "停止")):
                continue
            rdate = str(d.get("REPORT_DATE") or "")
            if len(rdate) < 4 or not rdate[:4].isdigit():
                continue
            y = int(rdate[:4])
            if y not in dps_by_year:
                continue
            bonus_per_10 = safe_float(d.get("PRETAX_BONUS_RMB"), 0.0)
            if bonus_per_10 <= 0:
                continue
            dps = bonus_per_10 / 10.0
            sh = safe_float(d.get("TOTAL_SHARES"), 0.0) or float(latest_shares)
            dps_by_year[y] += dps
            div_rmb_by_year[y] += dps * sh

        # 5. Buybacks by year (2021..2025)
        bb_rmb_by_year: dict[int, float] = {y: 0.0 for y in YEARS}
        cancel_bb_rmb_by_year: dict[int, float] = {y: 0.0 for y in YEARS}
        for b in buyback_map.get(code, []):
            amt = safe_float(b.get("REPURAMOUNT"), 0.0)
            if amt <= 0:
                continue
            y = parse_buyback_year(b)
            if y not in bb_rmb_by_year:
                continue
            bb_rmb_by_year[y] += amt
            if is_cancel_buyback(b):
                cancel_bb_rmb_by_year[y] += amt

        # 6. Build 5-year rows
        five_year_rows: list[dict[str, Any]] = []
        ret_year_rows: list[dict[str, Any]] = []
        has_all_5_inc = True
        for y in YEARS:
            inc = inc_by_year.get(y)
            if not inc:
                has_all_5_inc = False
                rev_yuan = 0.0
                np_yuan = 0.0
            else:
                rev_yuan = safe_float(inc.get("TOTAL_OPERATE_INCOME"), 0.0)
                if rev_yuan == 0.0:
                    rev_yuan = safe_float(inc.get("OPERATE_INCOME"), 0.0)
                np_yuan = safe_float(inc.get("PARENT_NETPROFIT"), 0.0)

            if is_fin:
                fcf_yi: float | None = None
            else:
                cf = cf_by_year.get(y)
                if cf:
                    ocf = safe_float(cf.get("NETCASH_OPERATE"), 0.0)
                    capex = safe_float(cf.get("CONSTRUCT_LONG_ASSET"), 0.0)
                    fcf_yi = round((ocf - capex) / 1e8, 1)
                else:
                    fcf_yi = 0.0

            ret_yi = round((div_rmb_by_year[y] + bb_rmb_by_year[y]) / 1e8, 1)
            five_year_rows.append(
                {
                    "year": y,
                    "revenueYi": round(rev_yuan / 1e8, 1),
                    "netProfitYi": round(np_yuan / 1e8, 1),
                    "fcfYi": fcf_yi,
                    "returnYi": ret_yi,
                }
            )

            dps_val = round(dps_by_year[y], 2)
            tot_bb_ps = round(bb_rmb_by_year[y] / latest_shares, 2) if latest_shares > 0 else 0.0
            can_bb_ps = round(cancel_bb_rmb_by_year[y] / latest_shares, 2) if latest_shares > 0 else 0.0
            ret_year_rows.append(
                {
                    "year": y,
                    "dividendPerShare": dps_val,
                    "cancelBuybackPerShare": can_bb_ps,
                    "totalBuybackPerShare": tot_bb_ps,
                }
            )

        if 2025 not in inc_by_year:
            missing_2025_income.append(code)

        # 7. Revenue mix
        zy_rows = zygc_map.get(code, [])
        mix_year, revenue_mix = build_revenue_mix(zy_rows, industry)
        if not zy_rows:
            fallback_mix_codes.append(code)

        if has_all_5_inc and zy_rows:
            complete_count += 1
        else:
            partial_count += 1

        # 8. OnePage record
        onepage_out[cid] = {
            "companyId": cid,
            "allTimeReturnYi": all_time_return_yi,
            "allTimeBuybackYi": all_time_buyback_yi,
            "allTimeFinancingYi": all_time_financing_yi,
            "returnToFinancing": return_to_financing,
            "mixYear": mix_year,
            "revenueMix": revenue_mix,
            "isFinancial": is_fin,
            "fiveYear": five_year_rows,
        }

        # 9. FiveYearReturnProfile
        fy_div = round(sum(x["dividendPerShare"] for x in ret_year_rows), 2)
        fy_bb = round(sum(x["totalBuybackPerShare"] for x in ret_year_rows), 2)
        fy_can_bb = round(sum(x["cancelBuybackPerShare"] for x in ret_year_rows), 2)
        fy_tot = round(fy_div + fy_bb, 2)
        return_out[cid] = {
            "companyId": cid,
            "fiveYearDividend": fy_div,
            "fiveYearBuyback": fy_bb,
            "fiveYearCancelBuyback": fy_can_bb,
            "fiveYearTotal": fy_tot,
            "years": ret_year_rows,
        }

        # 10. Catalog model.Company record (latest full FY: 2025 else 2024)
        latest_fy = 2025 if 2025 in inc_by_year else (2024 if 2024 in inc_by_year else 2025)
        inc_latest = inc_by_year.get(latest_fy, {})
        rev_latest = safe_float(inc_latest.get("TOTAL_OPERATE_INCOME"), 0.0) or safe_float(
            inc_latest.get("OPERATE_INCOME"), 0.0
        )
        cost_latest = safe_float(inc_latest.get("OPERATE_COST"), 0.0)
        np_latest = safe_float(inc_latest.get("PARENT_NETPROFIT"), 0.0)

        ttm_gm: str | None = None
        ttm_fcf: str | None = None
        if is_fin:
            ttm_owner = f"{np_latest:.2f}"
        else:
            if rev_latest > 0 and cost_latest > 0 and cost_latest <= rev_latest:
                ttm_gm = f"{(rev_latest - cost_latest) / rev_latest:.4f}"
            cf_latest = cf_by_year.get(latest_fy)
            if cf_latest:
                fcf_yuan = safe_float(cf_latest.get("NETCASH_OPERATE"), 0.0) - safe_float(
                    cf_latest.get("CONSTRUCT_LONG_ASSET"), 0.0
                )
            else:
                fcf_yuan = np_latest
            ttm_fcf = f"{fcf_yuan:.2f}"
            ttm_owner = ttm_fcf

        div_latest = div_rmb_by_year.get(latest_fy, 0.0)
        if div_latest <= 0:
            div_latest = div_rmb_by_year.get(2024, 0.0)

        score_str = row.get("奶牛总分(满分5)", "4.0")
        release_str = row.get("5年释放", "")
        alias = industry.replace("Ⅱ", "").strip() or name
        phys_verb, phys_product = derive_physical_verb_product(name, industry, revenue_mix)
        companies_out.append(
            {
                "id": cid,
                "code": code,
                "name": name,
                "alias": alias,
                "sector": sector,
                "sectorName": SECTOR_NAMES[sector],
                "subSector": sub_sector,
                "subSectorName": SUBSECTOR_NAMES[sub_sector],
                "totalShares": latest_shares,
                "reportCurrency": "CNY",
                "ttmRevenue": f"{rev_latest:.2f}",
                "ttmGrossMargin": ttm_gm,
                "ttmRoic": None,
                "ttmRoe": None,
                "ttmNetProfit": f"{np_latest:.2f}",
                "ttmFreeCashFlow": ttm_fcf,
                "ttmOwnerEarnings": ttm_owner,
                "dividendCurrency": "CNY",
                "ttmDividend": f"{div_latest:.2f}",
                "ttmUpdatedQuarter": f"{latest_fy}FY",
                "physicalJson": {
                    "verb": phys_verb,
                    "product": phys_product,
                    "unitName": "份公司权益",
                    "shortUnit": "份",
                    "totalOutput": 10000000,
                },
                "admissionNote": f"奶牛总分 {score_str} · 5年释放 {release_str} · 回报/融资 {return_to_financing:.1f}x",
                "isCashCow": True,
            }
        )

    payload = {
        "generatedAt": dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "sourceCsv": "docs/cash-cow-all-ashares.csv",
        "minScore": 4.0,
        "stats": {
            "csvFourPlusCount": len(four_plus_rows),
            "coreTotalCount": len(CORE_CODE_TO_ID),
            "coreOverlapCount": len(core_overlap),
            "newlyAddedCount": len(new_rows),
            "totalCompanies": len(CORE_CODE_TO_ID) + len(new_rows),
            "financialCount": sum(1 for r in four_plus_rows if r["行业"] in FINANCIAL_INDUSTRIES),
            "newCompleteCount": complete_count,
            "newPartialCount": partial_count,
            "missing2025IncomeCount": len(missing_2025_income),
            "fallbackMixCount": len(fallback_mix_codes),
        },
        "fourPlusCodes": [r["代码"] for r in four_plus_rows],
        "companies": companies_out,
        "onePage": onepage_out,
        "fiveYearReturn": return_out,
    }

    print(f"[6/6] Writing {OUTPUT_PATH} ...")
    OUTPUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    OUTPUT_PATH.write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")
    size_kb = OUTPUT_PATH.stat().st_size / 1024.0
    print(f"Done in {time.time() - t0:.1f}s! Output size: {size_kb:.1f} KB")
    print("Stats:", json.dumps(payload["stats"], ensure_ascii=False, indent=2))
    if missing_2025_income:
        print("Missing 2025 income:", missing_2025_income[:20])
    if fallback_mix_codes:
        print("Fallback revenueMix:", fallback_mix_codes[:20])


if __name__ == "__main__":
    main()
