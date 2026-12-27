#!/usr/bin/env python3
"""
Extracts 7 macroeconomic indicator datasets from NRB's Four-Month (2083/84)
Current Macroeconomic & Financial Situation Excel workbook into data/macro.json.

Uses only the Python standard library (zipfile + ElementTree) so no openpyxl
dependency is required.

Usage: python3 build_macro.py
"""
import json
import re
import zipfile
import xml.etree.ElementTree as ET
from pathlib import Path

ROOT = Path(__file__).parent
DATA_DIR = ROOT / 'data'
OUT_FILE = DATA_DIR / 'macro.json'

NS = {
    'm': 'http://schemas.openxmlformats.org/spreadsheetml/2006/main',
    'r': 'http://schemas.openxmlformats.org/officeDocument/2006/relationships',
}


def find_xlsx():
    candidates = sorted(DATA_DIR.glob('Current-macroeconomic-situation*.xlsx'))
    if not candidates:
        raise FileNotFoundError('No Current-macroeconomic-situation*.xlsx found in data/')
    return candidates[-1]


def col_idx(cell_ref):
    letters = re.match(r'[A-Z]+', cell_ref).group(0)
    idx = 0
    for ch in letters:
        idx = idx * 26 + (ord(ch) - 64)
    return idx - 1


def to_num(val):
    if val is None:
        return None
    s = str(val).strip().replace(',', '')
    if s in ('', '-', '–', '—', 'N/A', 'n.a.'):
        return None
    try:
        return float(s)
    except ValueError:
        return None


def r2(val):
    n = to_num(val)
    return round(n, 2) if n is not None else None


def open_reader(z):
    sst = []
    if 'xl/sharedStrings.xml' in z.namelist():
        sr = ET.fromstring(z.read('xl/sharedStrings.xml'))
        for si in sr.findall('m:si', NS):
            sst.append(''.join(t.text or '' for t in si.findall('.//m:t', NS)))

    wb = ET.fromstring(z.read('xl/workbook.xml'))
    rels = ET.fromstring(z.read('xl/_rels/workbook.xml.rels'))
    rid_map = {rel.attrib['Id']: rel.attrib['Target'] for rel in rels}
    sheet_paths = {}
    for sh in wb.findall('.//m:sheet', NS):
        rid = sh.attrib['{http://schemas.openxmlformats.org/officeDocument/2006/relationships}id']
        tgt = rid_map[rid].lstrip('/')
        if not tgt.startswith('xl/'):
            tgt = 'xl/' + tgt
        sheet_paths[sh.attrib['name']] = tgt

    def read_sheet(name):
        root = ET.fromstring(z.read(sheet_paths[name]))
        rows = []
        for row in root.findall('.//m:sheetData/m:row', NS):
            vals = {}
            for c in row.findall('m:c', NS):
                ci = col_idx(c.attrib['r'])
                t = c.attrib.get('t')
                v = c.find('m:v', NS)
                if v is None:
                    inl = c.find('m:is/m:t', NS)
                    if inl is not None:
                        vals[ci] = inl.text
                    continue
                vals[ci] = sst[int(v.text)] if t == 's' else v.text
            if vals:
                rows.append(vals)
        return rows

    return read_sheet


def short_month_label(fy, month_name):
    m = str(month_name or '').strip()
    short = m[:3].title() if m else ''
    fy_clean = re.sub(r'[A-Za-z]', '', str(fy or '')).strip()
    if fy_clean and '/' in fy_clean:
        y1, y2 = fy_clean.split('/')[:2]
        yr = y1[-2:] if m.lower() in ('august', 'september', 'october', 'november', 'december') else f'{int(y1[-2:]) + 1:02d}'
        return f'{short} {yr}'
    return short


def extract_cpi(read_sheet):
    rows = read_sheet('A2.Price Statistics')
    fy = ''
    series = []
    for r in rows:
        if r.get(0) and re.match(r'\d{4}/\d{2}', str(r.get(0)).strip()):
            fy = str(r.get(0)).strip()
        m = str(r.get(1) or '').strip()
        overall = r2(r.get(3))
        if m and overall is not None and m.lower() in (
            'august', 'september', 'october', 'november', 'december',
            'january', 'february', 'march', 'april', 'may', 'june', 'july'
        ):
            series.append({
                'label': short_month_label(fy, m),
                'month': m,
                'fy': fy,
                'overall': overall,
                'food': r2(r.get(5)),
                'nonfood': r2(r.get(7)),
            })
    return series[-18:]


def extract_forex(read_sheet):
    rows = read_sheet('A10.Forex_Reserves_Annex')
    fy = ''
    series = []
    for r in rows:
        if r.get(1) and re.match(r'\d{4}/\d{2}', str(r.get(1)).strip()):
            fy = str(r.get(1)).strip()
        m = str(r.get(2) or '').strip()
        npr_m = to_num(r.get(3))
        usd_m = to_num(r.get(4))
        if m and usd_m is not None and m.lower() in (
            'august', 'september', 'october', 'november', 'december',
            'january', 'february', 'march', 'april', 'may', 'june', 'july'
        ):
            series.append({
                'label': short_month_label(fy, m),
                'month': m,
                'fy': fy,
                'npr_b': round(npr_m, 2) if npr_m is not None else None,
                'usd_b': round(usd_m / 1000.0, 2),
                'import_cover_merch': r2(r.get(5)),
                'import_cover_ms': r2(r.get(6)),
            })
    return series[-18:]


def extract_deposits_share(read_sheet):
    rows = read_sheet('46.Deposits')
    clean_labels = {
        '1. Non Residential': 'Non-Resident Deposits',
        '2. Resident FCY': 'Resident FCY',
        '3. Municipality': 'Municipality',
        '4. Non-banks Financial': 'Non-Bank Financial Inst.',
        '5. Govt Institutions': 'Govt. Institutions',
        '6. Non Govt Institutions': 'Non-Govt. Institutions',
        '7. Inter Bank': 'Inter-Bank Deposits',
        '8. Non Profit': 'Non-Profit Organisations',
        '9. Individuals': 'Individuals',
        '10. Others': 'Others',
    }
    total_m = None
    items = []
    for r in rows:
        raw = str(r.get(0) or '').strip()
        if raw.lower().startswith('total'):
            total_m = to_num(r.get(4))
            continue
        for prefix, pretty in clean_labels.items():
            if raw.startswith(prefix):
                amt_m = to_num(r.get(4))
                chg_pct = to_num(r.get(8))
                if amt_m is not None:
                    items.append({
                        'label': pretty,
                        'amount_b': round(amt_m / 1000.0, 2),
                        'chg_4m_pct': round(chg_pct, 2) if chg_pct is not None else None,
                    })
                break
    total_b = round(total_m / 1000.0, 2) if total_m else round(sum(i['amount_b'] for i in items), 2)
    for it in items:
        it['share_pct'] = round((it['amount_b'] / total_b) * 100.0, 2) if total_b else 0.0
    items.sort(key=lambda x: x['share_pct'], reverse=True)
    return {'period': 'Mid-Nov 2026 (Kartik 2083)', 'total_b': total_b, 'items': items}


def extract_liquidity_ops(read_sheet):
    rows = read_sheet('52.MO Summary')
    by_label = {}
    for r in rows:
        lbl = str(r.get(1) or '').strip()
        if lbl:
            by_label[lbl] = r

    def get_series(prefix, col):
        for k, row in by_label.items():
            if k.lower().startswith(prefix.lower()):
                v = to_num(row.get(col))
                return round(v / 1000.0, 2) if v is not None else 0.0
        return 0.0

    periods = [
        ('FY 2023/24', 2),
        ('FY 2024/25', 3),
        ('FY 2025/26', 4),
        ('3M 2025/26', 5),
        ('3M 2026/27', 6),
    ]
    out = []
    for label, col in periods:
        out.append({
            'label': label,
            'injection_b': get_series('A. Liquidity Injection', col),
            'absorption_b': get_series('B. Liquidity Absorption', col),
            'sdf_b': get_series('5. Standing Deposit', col),
            'deposit_collection_b': get_series('3. Deposit Collection', col),
            'nrb_bond_b': get_series('6.NRB Bond', col),
            'olf_b': get_series('5. OLF', col),
        })
    return out


def extract_interbank(read_sheet):
    rows = read_sheet('56.Inter bank')
    months = ('august', 'september', 'october', 'november', 'december',
              'january', 'february', 'march', 'april', 'may', 'june', 'july')
    series = []
    for r in rows:
        m = str(r.get(0) or '').strip()
        if m.lower() not in months:
            continue
        amt_2526 = to_num(r.get(9))
        rate_2526 = to_num(r.get(10))
        amt_2627 = to_num(r.get(11))
        rate_2627 = to_num(r.get(12))
        if amt_2526 is not None or amt_2627 is not None:
            series.append({
                'label': m[:3].title(),
                'month': m,
                'amt_prev_b': round(amt_2526 / 1000.0, 2) if amt_2526 is not None else None,
                'rate_prev': round(rate_2526, 2) if rate_2526 is not None else None,
                'amt_curr_b': round(amt_2627 / 1000.0, 2) if amt_2627 is not None else None,
                'rate_curr': round(rate_2627, 2) if rate_2627 is not None else None,
            })
    return series


def extract_mei_flows(read_sheet):
    rows = read_sheet('65.MEI (Monthly)')
    month_row = {}
    by_label = {}
    for r in rows:
        if r.get(92) and re.search(r'[A-Za-z]+-[A-Za-z]+', str(r.get(92))):
            month_row = r
        lbl = str(r.get(0) or '').strip()
        if lbl:
            by_label[lbl] = r

    def row_matching(prefix):
        for k, row in by_label.items():
            if k.lower().startswith(prefix.lower()):
                return row
        return {}

    dep_row = row_matching('Deposit Mobilization')
    cred_row = row_matching('Private Sector Credit')
    exp_row = row_matching('Government Expenditure')
    curr_row = row_matching('Current Expenditure')
    cap_row = row_matching('Capital Expenditure')
    rev_row = row_matching('Revenue')
    dep_rate_row = row_matching('Weighted Average Deposit Rate')
    lend_rate_row = row_matching('Weighted Average Lending Rate')

    cols = sorted([c for c in month_row.keys() if c >= 75 and month_row.get(c)])
    credit_series = []
    fiscal_monthly = []
    for c in cols:
        lbl = str(month_row.get(c)).strip()
        credit_series.append({
            'label': lbl,
            'deposit_flow_b': r2(dep_row.get(c)),
            'credit_flow_b': r2(cred_row.get(c)),
            'deposit_rate': r2(dep_rate_row.get(c)),
            'lending_rate': r2(lend_rate_row.get(c)),
        })
        fiscal_monthly.append({
            'label': lbl,
            'revenue_b': r2(rev_row.get(c)),
            'expenditure_b': r2(exp_row.get(c)),
            'current_b': r2(curr_row.get(c)),
            'capital_b': r2(cap_row.get(c)),
        })
    return credit_series[-14:], fiscal_monthly[-12:]


def extract_gov_summary(read_sheet):
    rows = read_sheet('34.GBO')
    out = {}
    for r in rows:
        lbl = str(r.get(1) or '').strip()
        if lbl.startswith('Total Expenditure'):
            out['exp_prev_4m_b'] = round((to_num(r.get(4)) or 0) / 1000.0, 2)
            out['exp_curr_4m_b'] = round((to_num(r.get(5)) or 0) / 1000.0, 2)
        elif lbl.startswith('Total Resources'):
            out['res_prev_4m_b'] = round((to_num(r.get(4)) or 0) / 1000.0, 2)
            out['res_curr_4m_b'] = round((to_num(r.get(5)) or 0) / 1000.0, 2)
        elif lbl.startswith('i. Revenue'):
            out['rev_prev_4m_b'] = round((to_num(r.get(4)) or 0) / 1000.0, 2)
            out['rev_curr_4m_b'] = round((to_num(r.get(5)) or 0) / 1000.0, 2)
    return out


def main():
    xlsx = find_xlsx()
    with zipfile.ZipFile(xlsx) as z:
        read_sheet = open_reader(z)
        cpi = extract_cpi(read_sheet)
        forex = extract_forex(read_sheet)
        deposits_share = extract_deposits_share(read_sheet)
        liquidity_ops = extract_liquidity_ops(read_sheet)
        interbank = extract_interbank(read_sheet)
        credit_flows, fiscal_monthly = extract_mei_flows(read_sheet)
        gov_summary = extract_gov_summary(read_sheet)

    latest_cpi = cpi[-1] if cpi else {}
    latest_fx = forex[-1] if forex else {}
    latest_mo = liquidity_ops[-1] if liquidity_ops else {}
    latest_ib_rows = [r for r in interbank if r.get('amt_curr_b') is not None]
    latest_ib = latest_ib_rows[-1] if latest_ib_rows else {}
    latest_cf = credit_flows[-1] if credit_flows else {}
    top_dep = deposits_share['items'][0] if deposits_share.get('items') else {}

    # 4M cumulative credit flow in current FY (last 4 entries: Jul-Aug .. Oct-Nov)
    cred_4m_b = round(sum((x.get('credit_flow_b') or 0) for x in credit_flows[-4:]), 2)
    dep_4m_b = round(sum((x.get('deposit_flow_b') or 0) for x in credit_flows[-4:]), 2)

    rev_yoy = None
    if gov_summary.get('rev_prev_4m_b'):
        rev_yoy = round(((gov_summary['rev_curr_4m_b'] - gov_summary['rev_prev_4m_b']) / gov_summary['rev_prev_4m_b']) * 100, 1)
    exp_yoy = None
    if gov_summary.get('exp_prev_4m_b'):
        exp_yoy = round(((gov_summary['exp_curr_4m_b'] - gov_summary['exp_prev_4m_b']) / gov_summary['exp_prev_4m_b']) * 100, 1)

    payload = {
        'meta': {
            'source_file': xlsx.name,
            'as_of': 'Kartik 2083 (Mid-Nov 2026)',
            'period_note': 'Based on Four-Month Data FY 2083/84 (2026/27)',
        },
        'highlights': {
            'cpi_yoy': latest_cpi.get('overall'),
            'food_cpi_yoy': latest_cpi.get('food'),
            'nonfood_cpi_yoy': latest_cpi.get('nonfood'),
            'fx_usd_b': latest_fx.get('usd_b'),
            'fx_npr_b': latest_fx.get('npr_b'),
            'import_cover_merch': latest_fx.get('import_cover_merch'),
            'import_cover_ms': latest_fx.get('import_cover_ms'),
            'top_deposit_label': top_dep.get('label'),
            'top_deposit_share': top_dep.get('share_pct'),
            'total_deposits_b': deposits_share.get('total_b'),
            'mo_period': latest_mo.get('label'),
            'mo_absorption_b': latest_mo.get('absorption_b'),
            'mo_sdf_b': latest_mo.get('sdf_b'),
            'ib_month': latest_ib.get('month'),
            'ib_turnover_b': latest_ib.get('amt_curr_b'),
            'ib_rate': latest_ib.get('rate_curr'),
            'credit_4m_b': cred_4m_b,
            'deposit_4m_b': dep_4m_b,
            'credit_latest_b': latest_cf.get('credit_flow_b'),
            'gov_rev_4m_b': gov_summary.get('rev_curr_4m_b'),
            'gov_exp_4m_b': gov_summary.get('exp_curr_4m_b'),
            'gov_rev_yoy': rev_yoy,
            'gov_exp_yoy': exp_yoy,
        },
        'cpi': cpi,
        'forex': forex,
        'deposits_share': deposits_share,
        'liquidity_ops': liquidity_ops,
        'interbank': interbank,
        'credit_flows': credit_flows,
        'gov_finances': {
            'summary': gov_summary,
            'monthly': fiscal_monthly,
        },
    }

    OUT_FILE.write_text(json.dumps(payload, indent=2) + '\n', encoding='utf-8')
    print(f'wrote {OUT_FILE} ({payload["meta"]["as_of"]})')
    print('highlights:', json.dumps(payload['highlights'], indent=2))


if __name__ == '__main__':
    main()
