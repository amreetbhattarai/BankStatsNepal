#!/usr/bin/env python3
"""
Fetches the daily Indicators section from Nepal Rastra Bank's homepage
(https://www.nrb.org.np/) and updates data/nrb-daily.json.

Uses only the Python standard library so it runs anywhere (locally or
inside GitHub Actions) with zero extra packages.

Safety: if nrb.org.np is unreachable or no numeric values can be parsed,
the existing data/nrb-daily.json is left untouched.
"""
import json
import re
import shutil
import subprocess
import sys
import urllib.request
from datetime import datetime, timezone
from html import unescape
from html.parser import HTMLParser
from pathlib import Path

ROOT = Path(__file__).parent
OUT_FILE = ROOT / 'data' / 'nrb-daily.json'
NRB_URL = 'https://www.nrb.org.np/'
NRB_POLICY_URL = 'https://www.nrb.org.np/cmfm_rates/policy_rates'
NRB_SHORT_TERM_URL = 'https://www.nrb.org.np/cmfm_rates/short_term_rates'

INDICATOR_META = [
    ('total_deposits', 'Total Deposits', 'NPR Bn', 'liquidity'),
    ('total_lending', 'Total Lending', 'NPR Bn', 'liquidity'),
    ('cd_ratio', 'CD Ratio', '%', 'liquidity'),
    ('bank_rate', 'Bank Rate (SLF)', '%', 'corridor'),
    ('policy_rate', 'Policy Rate', '%', 'corridor'),
    ('interbank_rate', 'Interbank Rate', '%', 'corridor'),
    ('sdf_rate', 'SDF (Floor Rate)', '%', 'corridor'),
    ('tbill_28d', '28-Day T-Bill', '%', 'tbills'),
    ('tbill_91d', '91-Day T-Bill', '%', 'tbills'),
    ('tbill_182d', '182-Day T-Bill', '%', 'tbills'),
    ('tbill_364d', '364-Day T-Bill', '%', 'tbills'),
]

INDICATOR_PATTERNS = [
    ('total_deposits', 'Total Deposits', 'NPR Bn', 'liquidity',
     re.compile(r'total\s+deposits?[^0-9]{0,40}([\d,]+\.\d+|\d{3,})', re.I)),
    ('total_lending', 'Total Lending', 'NPR Bn', 'liquidity',
     re.compile(r'total\s+(?:lending|credit)[^0-9]{0,40}([\d,]+\.\d+|\d{3,})', re.I)),
    ('cd_ratio', 'CD Ratio', '%', 'liquidity',
     re.compile(r'\bcd\s+ratio[^0-9]{0,40}(\d{1,3}\.\d+|\d{1,3})', re.I)),
    ('interbank_rate', 'Interbank Rate', '%', 'rates',
     re.compile(r'interbank(?:\s+interest)?\s+rate[^0-9]{0,40}(\d{1,2}\.\d+|\d{1,2})', re.I)),
    ('tbill_91d', '91-Day T-Bill', '%', 'rates',
     re.compile(r'91[- ]day\s+t[- ]?bill[^0-9]{0,40}(\d{1,2}\.\d+|\d{1,2})', re.I)),
    ('bank_rate', 'Bank Rate (SLF)', '%', 'corridor',
     re.compile(r'(?:bank\s+rate|slf\s+rate)[^0-9]{0,40}(\d{1,2}\.\d+|\d{1,2})', re.I)),
    ('policy_rate', 'Policy Rate', '%', 'corridor',
     re.compile(r'policy\s+rate[^0-9]{0,40}(\d{1,2}\.\d+|\d{1,2})', re.I)),
    ('sdf_rate', 'SDF (Floor Rate)', '%', 'corridor',
     re.compile(r'(?:sdf|standing\s+deposit\s+facility|deposit\s+collection\s+rate)[^0-9]{0,40}(\d{1,2}\.\d+|\d{1,2})', re.I)),
]


def _clean_cell(html_fragment):
    return re.sub(r'\s+', ' ', unescape(re.sub(r'<[^>]+>', ' ', html_fragment))).strip()


def _parse_num(text):
    if not text:
        return None
    m = re.search(r'-?[\d,]+(?:\.\d+)?', text)
    if not m:
        return None
    try:
        return float(m.group(0).replace(',', ''))
    except ValueError:
        return None


def _extract_tables(raw_html):
    tables = []
    for tm in re.finditer(r'<table[^>]*>(.*?)</table>', raw_html, re.S | re.I):
        rows = []
        for rm in re.finditer(r'<tr[^>]*>(.*?)</tr>', tm.group(1), re.S | re.I):
            cells = [_clean_cell(c) for c in re.findall(r'<t[hd][^>]*>(.*?)</t[hd]>', rm.group(1), re.S | re.I)]
            if cells:
                rows.append(cells)
        if rows:
            tables.append(rows)
    return tables


def _format_nrb_date(date_str):
    m = re.match(r'^(\d{1,2})/(\d{1,2})/(\d{4})$', date_str.strip())
    if m:
        day, month, year = int(m.group(1)), int(m.group(2)), int(m.group(3))
        try:
            return datetime(year, month, day).strftime('%d %b %Y')
        except ValueError:
            pass
    return date_str.strip()


class _TextExtractor(HTMLParser):
    def __init__(self):
        super().__init__()
        self._skip = False
        self.parts = []

    def handle_starttag(self, tag, attrs):
        if tag in ('script', 'style', 'noscript'):
            self._skip = True

    def handle_endtag(self, tag):
        if tag in ('script', 'style', 'noscript'):
            self._skip = False
        elif tag in ('div', 'p', 'li', 'tr', 'td', 'th', 'br', 'h1', 'h2', 'h3', 'h4', 'span'):
            self.parts.append(' ')

    def handle_data(self, data):
        if not self._skip:
            self.parts.append(data)

    def text(self):
        return re.sub(r'\s+', ' ', ''.join(self.parts)).strip()


def fetch_html(url):
    req = urllib.request.Request(
        url,
        headers={'User-Agent': 'BankStatsNepalBot/1.0 (+https://bankstatsnepal.com)'}
    )
    try:
        with urllib.request.urlopen(req, timeout=25) as resp:
            return resp.read().decode('utf-8', errors='replace')
    except Exception:
        curl = shutil.which('curl')
        if not curl:
            raise
        proc = subprocess.run(
            [curl, '-sSL', '-A', 'BankStatsNepalBot/1.0 (+https://bankstatsnepal.com)', url],
            check=True,
            capture_output=True,
            text=True,
            timeout=30,
        )
        return proc.stdout


def load_existing_baselines():
    """Preserve manually maintained year_end_value, breakdown baselines & ytd_baseline_label across runs."""
    if not OUT_FILE.exists():
        return None, {}, {}
    try:
        prev = json.loads(OUT_FILE.read_text(encoding='utf-8'))
        baselines = {
            it.get('key'): it.get('year_end_value')
            for it in prev.get('indicators', [])
            if it.get('key')
        }
        bd_baselines = {
            it.get('key'): {
                'commercial_year_end': it['breakdown'].get('commercial_year_end'),
                'other_bfis_year_end': it['breakdown'].get('other_bfis_year_end'),
            }
            for it in prev.get('indicators', [])
            if it.get('key') and isinstance(it.get('breakdown'), dict)
        }
        return prev.get('ytd_baseline_label'), baselines, bd_baselines
    except Exception:
        return None, {}, {}


def parse_policy_rates(policy_html):
    """Extract Bank Rate (SLF), Policy Rate, and SDF (Floor Rate) from NRB policy rates page."""
    found = {}
    if not policy_html:
        return found
    for rows in _extract_tables(policy_html):
        for cells in rows[1:]:
            if len(cells) < 2:
                continue
            label_l = cells[0].lower()
            curr_val = _parse_num(cells[1])
            if curr_val is None:
                continue
            if 'ceiling rate' in label_l or ('standing liquidity facility' in label_l and 'bank_rate' not in found):
                found['bank_rate'] = curr_val
            elif 'bank rate' in label_l:
                found['bank_rate'] = curr_val
            elif 'policy rate' in label_l:
                found['policy_rate'] = curr_val
            elif 'floor rate' in label_l or 'standing deposit facility' in label_l:
                found['sdf_rate'] = curr_val
    return found


def _parse_short_date(text):
    m = re.search(r'(January|February|March|April|May|June|July|August|September|October|November|December)\s+(\d{1,2}),\s*(\d{4})', text, re.I)
    if not m:
        return None
    try:
        dt = datetime.strptime(f'{m.group(1)} {m.group(2)}, {m.group(3)}', '%B %d, %Y')
        # Ignore obvious NRB CMS typo dates in the future (e.g., January 2, 2100)
        if dt.year > datetime.now().year + 1 or dt.year < 2000:
            return None
        return dt.strftime('%d %b %Y')
    except ValueError:
        return None


def parse_short_term_rates(short_html):
    """Extract 28 / 91 / 182 / 364-Day Weighted Average Treasury Bill rates + auction dates."""
    found = {}
    if not short_html:
        return found
    tenor_map = {
        '28 days': 'tbill_28d',
        '91 days': 'tbill_91d',
        '182 days': 'tbill_182d',
        '364 days': 'tbill_364d',
    }
    for rows in _extract_tables(short_html):
        for cells in rows[1:]:
            if len(cells) < 2:
                continue
            label_l = cells[0].lower()
            curr_val = _parse_num(cells[1])
            prev_val = _parse_num(cells[2]) if len(cells) >= 3 else None
            daily = round(curr_val - prev_val, 4) if (curr_val is not None and prev_val is not None and prev_val > 0) else None
            as_of_date = _parse_short_date(cells[1]) or _parse_short_date(cells[0])
            if curr_val is None:
                continue
            for prefix, key in tenor_map.items():
                if label_l.startswith(prefix) and key not in found:
                    found[key] = (round(curr_val, 2), round(daily, 2) if daily is not None else None, as_of_date)
    return found


def parse_indicators(raw_html, policy_html='', short_html='', existing_baselines=None, existing_bd_baselines=None):
    existing_baselines = existing_baselines or {}
    existing_bd_baselines = existing_bd_baselines or {}
    parsed = {}
    splits = {
        'deposits': {'commercial': None, 'other_bfis': None, 'prev_commercial': None, 'prev_other_bfis': None},
        'lending': {'commercial': None, 'other_bfis': None, 'prev_commercial': None, 'prev_other_bfis': None},
    }
    as_of = None

    # 1. Structured homepage Indicators table (exact latest + previous day values + A/other splits)
    for rows in _extract_tables(raw_html):
        header_l = ' '.join(rows[0]).lower() if rows else ''
        if 'last updated' in header_l or any('total deposits' in (r[0].lower() if r else '') for r in rows):
            if rows and len(rows[0]) >= 2 and 'last updated' in rows[0][0].lower():
                as_of = _format_nrb_date(rows[0][1])
            for cells in rows[1:]:
                if len(cells) < 2:
                    continue
                lbl = cells[0].lower()
                val = _parse_num(cells[1])
                prev = _parse_num(cells[2]) if len(cells) >= 3 else None
                daily = round(val - prev, 2) if (val is not None and prev is not None) else None
                if val is None:
                    continue
                if lbl.startswith('total deposits'):
                    parsed['total_deposits'] = (val, daily)
                elif lbl.startswith('commercial banks total deposits'):
                    splits['deposits']['commercial'] = val
                    splits['deposits']['prev_commercial'] = prev
                elif lbl.startswith('other bfis total deposits'):
                    splits['deposits']['other_bfis'] = val
                    splits['deposits']['prev_other_bfis'] = prev
                elif lbl.startswith('total lending'):
                    parsed['total_lending'] = (val, daily)
                elif lbl.startswith('commercial banks total lending'):
                    splits['lending']['commercial'] = val
                    splits['lending']['prev_commercial'] = prev
                elif lbl.startswith('other bfis total lending'):
                    splits['lending']['other_bfis'] = val
                    splits['lending']['prev_other_bfis'] = prev
                elif lbl.startswith('cd ratio'):
                    parsed['cd_ratio'] = (val, daily)
                elif lbl.startswith('interbank interest rate'):
                    parsed['interbank_rate'] = (val, daily)
            break

    # 2. Structured NRB Policy Rates page
    for key, val in parse_policy_rates(policy_html).items():
        if key not in parsed:
            parsed[key] = (val, None)

    # 3. Structured NRB Short-Term Interest Rates page (28/91/182/364-Day T-Bills)
    tbill_dates = {}
    for key, triple in parse_short_term_rates(short_html).items():
        if key not in parsed:
            parsed[key] = (triple[0], triple[1])
            if triple[2]:
                tbill_dates[key] = triple[2]

    # 4. Fallback regex pass only for keys still missing
    if len(parsed) < 4:
        parser = _TextExtractor()
        parser.feed(raw_html)
        plain = parser.text()
        for key, _label, _unit, _group, pat in INDICATOR_PATTERNS:
            if key in parsed:
                continue
            m = pat.search(plain)
            if m:
                try:
                    parsed[key] = (float(m.group(1).replace(',', '')), None)
                except ValueError:
                    pass
        if not as_of:
            as_of_match = re.search(r'as\s+of\s+([A-Za-z0-9,.\-/ ]{4,32})', plain, re.I)
            as_of = as_of_match.group(1).strip() if as_of_match else None

    indicators = []
    matched = 0
    for key, label, unit, group in INDICATOR_META:
        val, daily = parsed.get(key, (None, None))
        if val is not None:
            matched += 1
        entry = {
            'key': key,
            'label': label,
            'value': val,
            'daily_change': daily,
            'year_end_value': existing_baselines.get(key),
            'unit': unit,
            'group': group,
        }
        if key in tbill_dates:
            entry['as_of'] = tbill_dates[key]
        if key == 'total_deposits' and splits['deposits']['commercial'] is not None:
            bd_prev = existing_bd_baselines.get(key, {})
            d_comm = round(splits['deposits']['commercial'] - splits['deposits']['prev_commercial'], 2) if splits['deposits']['prev_commercial'] is not None else None
            d_other = round(splits['deposits']['other_bfis'] - splits['deposits']['prev_other_bfis'], 2) if (splits['deposits']['other_bfis'] is not None and splits['deposits']['prev_other_bfis'] is not None) else None
            entry['breakdown'] = {
                'commercial': splits['deposits']['commercial'],
                'other_bfis': splits['deposits']['other_bfis'],
                'commercial_daily': d_comm,
                'other_bfis_daily': d_other,
                'commercial_year_end': bd_prev.get('commercial_year_end'),
                'other_bfis_year_end': bd_prev.get('other_bfis_year_end'),
            }
        elif key == 'total_lending' and splits['lending']['commercial'] is not None:
            bd_prev = existing_bd_baselines.get(key, {})
            d_comm = round(splits['lending']['commercial'] - splits['lending']['prev_commercial'], 2) if splits['lending']['prev_commercial'] is not None else None
            d_other = round(splits['lending']['other_bfis'] - splits['lending']['prev_other_bfis'], 2) if (splits['lending']['other_bfis'] is not None and splits['lending']['prev_other_bfis'] is not None) else None
            entry['breakdown'] = {
                'commercial': splits['lending']['commercial'],
                'other_bfis': splits['lending']['other_bfis'],
                'commercial_daily': d_comm,
                'other_bfis_daily': d_other,
                'commercial_year_end': bd_prev.get('commercial_year_end'),
                'other_bfis_year_end': bd_prev.get('other_bfis_year_end'),
            }
        indicators.append(entry)

    return indicators, matched, as_of


def main():
    args = sys.argv[1:]
    home_file = args[args.index('--home-file') + 1] if '--home-file' in args else None
    policy_file = args[args.index('--policy-file') + 1] if '--policy-file' in args else None
    short_file = args[args.index('--short-file') + 1] if '--short-file' in args else None

    try:
        raw_html = Path(home_file).read_text(encoding='utf-8', errors='replace') if home_file else fetch_html(NRB_URL)
    except Exception as exc:
        print(f'ERROR fetching {NRB_URL}: {exc}', file=sys.stderr)
        return 1

    try:
        policy_html = Path(policy_file).read_text(encoding='utf-8', errors='replace') if policy_file else fetch_html(NRB_POLICY_URL)
    except Exception as exc:
        print(f'WARN fetching {NRB_POLICY_URL}: {exc}', file=sys.stderr)
        policy_html = ''

    try:
        short_html = Path(short_file).read_text(encoding='utf-8', errors='replace') if short_file else fetch_html(NRB_SHORT_TERM_URL)
    except Exception as exc:
        print(f'WARN fetching {NRB_SHORT_TERM_URL}: {exc}', file=sys.stderr)
        short_html = ''

    baseline_label, existing_baselines, existing_bd_baselines = load_existing_baselines()
    indicators, matched, as_of = parse_indicators(
        raw_html,
        policy_html=policy_html,
        short_html=short_html,
        existing_baselines=existing_baselines,
        existing_bd_baselines=existing_bd_baselines,
    )
    if matched == 0:
        print('No indicators matched from NRB; keeping existing data/nrb-daily.json.', file=sys.stderr)
        return 1

    payload = {
        'status': 'live',
        'source': 'Nepal Rastra Bank (nrb.org.np)',
        'source_url': NRB_URL,
        'as_of': as_of,
        'updated_at': datetime.now(timezone.utc).isoformat().replace('+00:00', 'Z'),
        'ytd_baseline_label': baseline_label or 'FY 2082/83 End',
        'indicators': indicators,
    }
    OUT_FILE.write_text(json.dumps(payload, indent=2) + '\n', encoding='utf-8')
    print(f'Updated {OUT_FILE} ({matched}/{len(indicators)} indicators parsed, as of {as_of})')
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
