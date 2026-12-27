#!/usr/bin/env python3
"""
Generates static, pre-rendered pages for each Base Rate / Interest Spread
category so they have real, crawlable URLs instead of only existing as
client-side JS state inside index.html.

Re-run this (and commit its output) every time data/base-rates.json or
data/interest-spread.json is updated -- same cadence as the monthly
monthly data update. It also regenerates sitemap.xml.

Usage: python3 build_pages.py
"""
import html as html_lib
import json
import re
from datetime import date
from pathlib import Path

ROOT = Path(__file__).parent
SITE = 'https://bankstatsnepal.com'

ENABLE_HOME = True
ENABLE_QUARTERLY = False

BS_MONTHS = ['Baisakh', 'Jestha', 'Ashadh', 'Shrawan', 'Bhadra', 'Ashwin',
             'Kartik', 'Mangsir', 'Poush', 'Magh', 'Falgun', 'Chaitra']

CATEGORIES = ['commercial_banks', 'development_banks', 'finance_companies']
CATEGORY_SLUG = {'commercial_banks': 'commercial-banks', 'development_banks': 'development-banks', 'finance_companies': 'finance-companies'}
CATEGORY_LABEL = {'commercial_banks': 'Commercial Bank', 'development_banks': 'Development Bank', 'finance_companies': 'Finance Company'}
CATEGORY_LABEL_PLURAL = {'commercial_banks': 'Commercial Banks', 'development_banks': 'Development Banks', 'finance_companies': 'Finance Companies'}

INDICATOR_SLUG = {
    'base_rate': 'base-rate',
    'interest_spread': 'interest-spread',
    'base_rate_spread': 'base-rate-spread',
    'quarterly_indicators': 'quarterly-indicators',
    'macro': 'macro',
    'circulars': 'circulars',
    'articles': 'articles'
}
INDICATOR_LABEL = {
    'base_rate': 'Base Rate',
    'interest_spread': 'Interest Spread',
    'base_rate_spread': 'Base Rate',
    'quarterly_indicators': 'Quarterly Indicators',
    'macro': 'Macroeconomic Overview',
    'circulars': 'Circulars',
    'articles': 'Articles'
}

BASE_SPREAD_DESC = {
    'commercial_banks': "Base rates & interest spreads of commercial banks in Nepal, updated monthly",
    'development_banks': "Base rates & interest spreads of development banks in Nepal, updated monthly",
    'finance_companies': "Base rates & interest spreads of finance companies in Nepal, updated monthly",
}

QUARTERLY_DESC = {
    'commercial_banks': "Quarterly financial indicators (NPL %, CAR, CD Ratio, Cost of Funds, LLP to NPL %, ROE %, ROA %) of commercial banks in Nepal — 'A' class financial institutions",
    'development_banks': "Quarterly financial indicators (NPL %, CAR, CD Ratio, Cost of Funds, LLP to NPL %, ROE %, ROA %) of development banks in Nepal — 'B' class financial institutions",
    'finance_companies': "Quarterly financial indicators (NPL %, CAR, CD Ratio, Cost of Funds, LLP to NPL %, ROE %, ROA %) of finance companies in Nepal — 'C' class financial institutions",
}

UNIFIED_THEAD = '<th>Institution</th><th class="num applicable-col-th">Applicable Rate</th><th class="num">Monthly Rate</th><th class="num">Spread</th><th></th>'


def esc(s):
    return html_lib.escape(str(s), quote=True)


def fmt_date(d):
    year, month = d.split('-')
    return f'{BS_MONTHS[int(month) - 1]} {year}'


def fmt_quarter_label(q):
    if not q:
        return '—'
    m = re.search(r'(Q[1-4])\s*(\d{4})', q, re.IGNORECASE) or re.search(r'(\d{4})\s*(Q[1-4])', q, re.IGNORECASE)
    if m:
        p1, p2 = m.group(1).upper(), m.group(2)
        if re.match(r'^\d{4}$', p1):
            year, q_num = p1, p2.upper()
        else:
            q_num, year = p1, p2
        months = {'Q1': 'Ashwin', 'Q2': 'Poush', 'Q3': 'Chaitra', 'Q4': 'Ashadh'}
        return f'{year} {months.get(q_num, "")} ({q_num})'
    return q


def parse_quarter_key(q_str):
    if not q_str:
        return 0
    m = re.search(r'(Q[1-4])\s*(\d{4})', q_str, re.IGNORECASE) or re.search(r'(\d{4})\s*(Q[1-4])', q_str, re.IGNORECASE)
    if m:
        p1, p2 = m.group(1).upper(), m.group(2)
        if re.match(r'^\d{4}$', p1):
            year, q_num = int(p1), int(p2.upper().replace('Q', ''))
        else:
            q_num, year = int(p1.replace('Q', '')), int(p2)
        return year * 10 + q_num
    return 0


def fmt_rate(r):
    return f'{r:.2f}%'


def avg3(history):
    s = history[:3]
    return sum(h['rate'] for h in s) / len(s)


def trend_chip(curr, prev):
    if prev is None:
        return ''
    diff = round(curr - prev, 2)
    if diff > 0:
        return f'<span class="trend-chip up">+{diff:.2f}</span>'
    if diff < 0:
        return f'<span class="trend-chip down">-{abs(diff):.2f}</span>'
    return '<span class="trend-chip flat">— 0.00</span>'


def get_initials(name):
    if not name:
        return 'BK'
    words = [w for w in name.split() if w.lower() not in ('bank', 'ltd', 'ltd.', 'limited')]
    if len(words) >= 2:
        return (words[0][0] + words[1][0]).upper()
    return name[:2].upper()


def render_logo_html(inst):
    initials = get_initials(inst.get('name', ''))
    inst_id = esc(inst.get('id', ''))
    name = esc(inst.get('name', ''))
    return (
        f'<div class="inst-logo-box">'
        f'<img src="/img/logos/{inst_id}.png" alt="{name}" class="inst-logo" loading="lazy" onerror="if(!this.dataset.icoTry){{this.dataset.icoTry=\'1\';this.src=\'/img/logos/{inst_id}.ico\';}}else{{this.style.display=\'none\';if(this.nextElementSibling)this.nextElementSibling.style.display=\'inline-flex\';}}">'
        f'<span class="inst-logo-fallback" style="display:none;">{initials}</span>'
        f'</div>'
    )


def unified_row(inst, spread_inst, category, latest_date=None, global_latest_date=None):
    hist = inst['history']
    curr, prev = hist[0], (hist[1] if len(hist) > 1 else None)
    chip = trend_chip(curr['rate'], prev['rate'] if prev else None)
    a3 = avg3(hist)
    a3_prev = sum(h['rate'] for h in hist[1:4]) / 3 if len(hist) >= 4 else None
    a3_chip = trend_chip(a3, a3_prev)

    is_pending = bool(latest_date and curr['date'] < latest_date)
    ref_latest = global_latest_date or latest_date
    is_global_latest = bool(ref_latest and curr['date'] >= ref_latest)
    status_dot = (
        f'<span class="status-dot-indicator green" title="{fmt_date(curr["date"])} disclosure up to date"></span>'
        f'<span class="stale-month-badge fresh-month-badge">{fmt_date(curr["date"])}</span>'
        if is_global_latest else
        f'<span class="status-dot-indicator yellow" title="{fmt_date(ref_latest)} pending — displaying {fmt_date(curr["date"])} disclosure"></span>'
        f'<span class="stale-month-badge">{fmt_date(curr["date"])}</span>'
    )
    tr_class = ' class="stale-row"' if is_pending else ''

    spread_html = '<span style="color:var(--slate)">—</span>'
    if spread_inst and spread_inst.get('history'):
        shist = spread_inst['history']
        smatch_idx = next((idx for idx, h in enumerate(shist) if h['date'] == curr['date']), None)
        if smatch_idx is not None:
            scurr = shist[smatch_idx]
            sprev = shist[smatch_idx + 1] if len(shist) > smatch_idx + 1 else None
            schip = trend_chip(scurr['rate'], sprev['rate'] if sprev else None)
            spread_html = f'<div><span class="rate-value" style="font-size:16px">{fmt_rate(scurr["rate"])}</span>{schip}</div>'

    note_html = f'<div class="inst-note">{esc(inst["note"])}</div>' if inst.get('note') else ''

    site_btn = ''
    if inst.get('website'):
        site_btn = (
            f'<a class="inst-site-btn" href="{esc(inst["website"])}" target="_blank" rel="noopener" title="Visit Official Website of {esc(inst["name"])}">'
            f'<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">'
            f'<circle cx="12" cy="12" r="10"></circle>'
            f'<line x1="2" y1="12" x2="22" y2="12"></line>'
            f'<path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"></path>'
            f'</svg>'
            f'</a>'
        )

    return (
        f'<tr data-name="{esc(inst["name"].lower())}"{tr_class}>'
        f'<td><div class="inst-cell">{render_logo_html(inst)}<div><div class="inst-name">{esc(inst["name"])}{status_dot}</div>{note_html}</div></div></td>'
        f'<td class="num applicable-col-td"><div><span class="rate-value">{fmt_rate(a3)}</span>{a3_chip}</div></td>'
        f'<td class="num"><div><span class="rate-value">{fmt_rate(curr["rate"])}</span>{chip}</div></td>'
        f'<td class="num">{spread_html}</td>'
        f'<td style="text-align:right">'
        f'<div class="inst-actions">{site_btn}'
        f'<button class="history-btn" data-cat="{category}" data-id="{esc(inst["id"])}" title="View History">'
        f'<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" style="display:block;margin:auto;">'
        f'<circle cx="12" cy="12" r="10"></circle>'
        f'<polyline points="12 6 12 12 16 14"></polyline>'
        f'<path d="M3.51 9a9 9 0 0 1 14.85-3.36L21 8M21 3v5h-5"></path>'
        f'</svg>'
        f'</button>'
        f'</div>'
        f'</td>'
        f'</tr>'
    )


def compute_latest_date_for_category(category, base_data):
    items = base_data.get(category, [])
    latest = None
    for inst in items:
        if inst.get('history'):
            d = inst['history'][0]['date']
            if not latest or d > latest:
                latest = d
    return latest


def compute_global_latest_date(base_data):
    latest_date = None
    for cat in CATEGORIES:
        for inst in base_data.get(cat, []):
            if inst.get('history'):
                d = inst['history'][0]['date']
                if not latest_date or d > latest_date:
                    latest_date = d
    return latest_date


def compute_asof_html(base_data):
    latest_date = compute_global_latest_date(base_data)
    all_items = []
    for cat in CATEGORIES:
        all_items.extend(base_data.get(cat, []))

    if not latest_date or not all_items:
        return ''

    updated_count = sum(1 for i in all_items if i.get('history') and i['history'][0]['date'] >= latest_date)
    pending_count = len(all_items) - updated_count

    dot = '<span class="asof-dot blinking"></span>' if pending_count > 0 else '<span class="asof-dot"></span>'
    return f'{dot}{fmt_date(latest_date)} Rates · {updated_count} Updated, {pending_count} Pending'


def sort_insts_latest_first(items):
    """Sort institutions with newest disclosure month first, breaking ties A-Z."""
    by_name = sorted(items, key=lambda x: x['name'].lower())
    return sorted(by_name, key=lambda x: x['history'][0]['date'] if x.get('history') else '', reverse=True)


def build_listviews_html(indicator, category, base_data, spread_data):
    cat_items = base_data.get(category, [])
    spread_by_id = {inst['id']: inst for inst in spread_data.get(category, [])}
    items_sorted = sort_insts_latest_first(cat_items)
    latest_date = compute_latest_date_for_category(category, base_data)
    global_latest = compute_global_latest_date(base_data)

    rows = []
    for inst in items_sorted:
        s_inst = spread_by_id.get(inst['id'])
        rows.append(unified_row(inst, s_inst, category, latest_date=latest_date, global_latest_date=global_latest))

    rows_str = '\n'.join(rows)

    html_out = []
    for cat in CATEGORIES:
        style_display = '' if cat == category else ' style="display:none"'
        cat_label = CATEGORY_LABEL_PLURAL[cat]
        cat_sub = BASE_SPREAD_DESC[cat]
        if cat == category:
            cat_rows = rows_str
        else:
            c_items = sort_insts_latest_first(base_data.get(cat, []))
            c_spread = {i['id']: i for i in spread_data.get(cat, [])}
            c_latest = compute_latest_date_for_category(cat, base_data)
            cat_rows = '\n'.join(unified_row(i, c_spread.get(i['id']), cat, latest_date=c_latest, global_latest_date=global_latest) for i in c_items)

        is_active_cls = ' active' if cat == category else ''
        block = f'''      <div class="tab-view{is_active_cls}" data-tab-view="{cat}"{style_display}>
        <div class="rate-table-wrap br-compact-table-wrap"><table class="rate-table"><thead><tr id="thead-{cat}">
          {UNIFIED_THEAD}
        </tr></thead><tbody id="tbody-{cat}">
{cat_rows}
        </tbody></table></div>
        <div class="rate-cards" id="cards-{cat}"></div>
      </div>'''
        html_out.append(block)

    return '\n\n'.join(html_out)


def build_subnav_html(indicator, category, base_data):
    btns = []
    slug_ind = INDICATOR_SLUG.get(indicator, 'base-rate-spread')
    for cat in CATEGORIES:
        cnt = len([i for i in base_data.get(cat, []) if not i.get('inactive')])
        is_active = ' active' if cat == category else ''
        slug_cat = CATEGORY_SLUG[cat]
        btns.append(f'        <a class="cat-pill-btn{is_active}" data-cat="{cat}" href="/{slug_ind}/{slug_cat}/">{CATEGORY_LABEL_PLURAL[cat]} <span class="cat-count" id="count-{cat}">{cnt}</span></a>')
    return '<div class="sub-nav br-table-cat-nav" id="brTableCatNav">\n' + '\n'.join(btns) + '\n              </div>'


def build_subnav_quarterly_html(category, q_data):
    btns = []
    for cat in CATEGORIES:
        cnt = len([i for i in q_data.get(cat, []) if not i.get('inactive')])
        is_active = ' active' if cat == category else ''
        slug_cat = CATEGORY_SLUG[cat]
        btns.append(f'        <a class="cat-pill-btn{is_active}" data-qcat="{cat}" href="/quarterly-indicators/{slug_cat}/">{CATEGORY_LABEL_PLURAL[cat]} <span class="cat-count" id="qcount-{cat}">{cnt}</span></a>')
    return '<div class="sub-nav">\n' + '\n'.join(btns) + '\n      </div>'


def build_quarterly_table_html(category, q_data):
    items = sorted([i for i in q_data.get(category, []) if not i.get('inactive')], key=lambda x: x['name'])
    all_quarters = [inst['history'][0].get('quarter') for inst in items if inst.get('history') and inst['history'][0].get('quarter')]
    all_quarters.sort(key=lambda q: parse_quarter_key(q), reverse=True)
    latest_q = all_quarters[0] if all_quarters else ''

    rows = []
    for inst in items:
        hist = inst.get('history', [])
        curr = hist[0] if hist else {}
        prev = hist[1] if len(hist) > 1 else {}
        is_audited = curr.get('audited', False)
        audit_badge = ' <span class="stale-month-badge" style="background:#E8F5E9;color:#2E7D32;border-color:rgba(46,125,50,0.3)">Audited</span>' if is_audited else ''
        
        is_stale = bool(curr.get('quarter') and curr.get('quarter') != latest_q)
        status_dot = f'<span class="status-dot-indicator yellow" title="{fmt_quarter_label(latest_q)} pending — displaying {fmt_quarter_label(curr.get("quarter"))}"></span>' if is_stale else f'<span class="status-dot-indicator green" title="{fmt_quarter_label(latest_q)} disclosure up to date"></span>'
        date_cls = 'rate-date stale-date' if is_stale else 'rate-date latest-date'
        note_html = f'<div class="inst-note">{esc(inst["note"])}</div>' if inst.get('note') else ''

        val = curr.get('npl')
        val_str = f"{val:.2f}%" if val is not None else '—'
        val_cls = 'rate-value neg-rate' if val is not None and val < 0 else 'rate-value'
        q_label = fmt_quarter_label(curr.get('quarter'))

        # QoQ
        qoq_str = '<span style="color:var(--slate)">—</span>'
        if val is not None and prev.get('npl') is not None:
            diff = val - prev['npl']
            if abs(diff) < 0.005:
                qoq_str = '<span class="trend-chip flat">0.00%</span>'
            else:
                formatted = f'{"+" if diff>0 else ""}{diff:.2f}%'
                cls = 'up' if diff > 0 else 'down'
                qoq_str = f'<span class="trend-chip {cls}">{formatted}</span>'

        # YoY
        yoy_str = '<span style="color:var(--slate)">—</span>'
        curr_q = curr.get('quarter', '')
        q_match = re.search(r'(Q[1-4])\s*(\d{4})', curr_q, re.IGNORECASE) or re.search(r'(\d{4})\s*(Q[1-4])', curr_q, re.IGNORECASE)
        if val is not None and q_match:
            p1, p2 = q_match.group(1).upper(), q_match.group(2)
            if re.match(r'^\d{4}$', p1):
                year, q_num = int(p1), p2.upper()
            else:
                q_num, year = p1, int(p2)

            yoy_rec = None
            for h in hist:
                hq = h.get('quarter', '')
                hm = re.search(r'(Q[1-4])\s*(\d{4})', hq, re.IGNORECASE) or re.search(r'(\d{4})\s*(Q[1-4])', hq, re.IGNORECASE)
                if hm:
                    hp1, hp2 = hm.group(1).upper(), hm.group(2)
                    if re.match(r'^\d{4}$', hp1):
                        hyear, hq_num = int(hp1), hp2.upper()
                    else:
                        hq_num, hyear = hp1, int(hp2)
                    if hq_num == q_num and hyear == year - 1:
                        yoy_rec = h
                        break

            if yoy_rec and yoy_rec.get('npl') is not None:
                diff = val - yoy_rec['npl']
                if abs(diff) < 0.005:
                    yoy_str = '<span class="trend-chip flat">0.00%</span>'
                else:
                    formatted = f'{"+" if diff>0 else ""}{diff:.2f}%'
                    cls = 'up' if diff > 0 else 'down'
                    yoy_str = f'<span class="trend-chip {cls}">{formatted}</span>'

        site_btn = ''
        if inst.get('website'):
            site_btn = (
                f'<a class="inst-site-btn" href="{esc(inst["website"])}" target="_blank" rel="noopener" title="Visit Official Website of {esc(inst["name"])}">'
                f'<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">'
                f'<circle cx="12" cy="12" r="10"></circle>'
                f'<line x1="2" y1="12" x2="22" y2="12"></line>'
                f'<path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"></path>'
                f'</svg>'
                f'</a>'
            )

        rows.append(
            f'<tr>'
            f'<td><div class="inst-cell">{render_logo_html(inst)}<div><div class="inst-name">{esc(inst["name"])}{status_dot}</div>{note_html}</div></div></td>'
            f'<td class="num"><span class="{val_cls}">{val_str}</span></td>'
            f'<td class="num">{qoq_str}</td>'
            f'<td class="num">{yoy_str}</td>'
            f'<td class="num"><span class="{date_cls}">{q_label}{audit_badge}</span></td>'
            f'<td style="text-align:right">'
            f'<div class="inst-actions">{site_btn}'
            f'<button class="history-btn" data-qhist-cat="{category}" data-qhist-id="{inst["id"]}" title="View Quarterly History">'
            f'<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" style="display:block;margin:auto;">'
            f'<circle cx="12" cy="12" r="10"></circle>'
            f'<polyline points="12 6 12 12 16 14"></polyline>'
            f'<path d="M3.51 9a9 9 0 0 1 14.85-3.36L21 8M21 3v5h-5"></path>'
            f'</svg>'
            f'</button>'
            f'</div>'
            f'</td>'
            f'</tr>'
        )

    cat_label = CATEGORY_LABEL_PLURAL[category]
    return f'''      <div id="qTableView">
        <div class="section-head">
          <div>
            <h1>{cat_label} — Non-Performing Loans (NPL %)</h1>
            <div class="section-sub">NPL ratios & asset quality statistics of Nepali BFIs, updated quarterly</div>
          </div>
          <div class="search-box"><input type="text" placeholder="Search bank…" data-search-q="{category}"></div>
        </div>
        <div class="rate-table-wrap"><table class="rate-table"><thead><tr>
          <th class="sortable-th" data-qsort="name">Institution ↕</th>
          <th class="num sortable-th" data-qsort="npl">NPL % ↕</th>
          <th class="num">QoQ Change</th>
          <th class="num">YoY Change</th>
          <th class="num sortable-th" data-qsort="quarter">Reporting Quarter ↕</th>
          <th></th>
        </tr></thead><tbody>
{chr(10).join(rows) if rows else '<tr><td colspan="6" style="text-align:center;padding:36px;color:var(--slate)">No quarterly data reported yet for this category.</td></tr>'}
        </tbody></table></div>
      </div>'''


def build_extra_jsonld(indicator, category, base_data, canonical):
    cat_label = CATEGORY_LABEL_PLURAL[category]
    items_sorted = sorted(base_data.get(category, []), key=lambda x: x['name'])

    breadcrumb = {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        "itemListElement": [
            {"@type": "ListItem", "position": 1, "name": "Home", "item": f"{SITE}/"},
            {"@type": "ListItem", "position": 2, "name": INDICATOR_LABEL.get(indicator, 'Base Rate & Spread Rate'), "item": canonical},
            {"@type": "ListItem", "position": 3, "name": cat_label, "item": canonical}
        ]
    }

    item_list = {
        "@context": "https://schema.org",
        "@type": "ItemList",
        "name": f"{cat_label} — {INDICATOR_LABEL.get(indicator, 'Base Rate & Spread Rate')}",
        "url": canonical,
        "itemListElement": [
            {
                "@type": "ListItem",
                "position": idx + 1,
                "name": inst['name'],
                "description": f"Base rate {inst['history'][0]['rate']:.2f}% as of {fmt_date(inst['history'][0]['date'])}" if inst.get('history') else inst['name']
            }
            for idx, inst in enumerate(items_sorted)
        ],
    }
    return (
        f'<script type="application/ld+json">\n{json.dumps(breadcrumb, indent=2)}\n</script>\n'
        f'<script type="application/ld+json">\n{json.dumps(item_list, indent=2)}\n</script>\n'
    )


def apply_head_meta(html_text, title, description, canonical):
    """Replace page title, meta description, canonical, OG, and Twitter tags uniformly."""
    t_esc = esc(title)
    d_esc = esc(description)
    c_esc = esc(canonical)
    out = re.sub(r'<title>.*?</title>', lambda _: f'<title>{t_esc}</title>', html_text, count=1, flags=re.S)
    out = re.sub(r'<meta name="description" content="[^"]*">', lambda _: f'<meta name="description" content="{d_esc}">', out, count=1)
    out = re.sub(r'<link rel="canonical" href="[^"]*">', lambda _: f'<link rel="canonical" href="{c_esc}">', out, count=1)
    out = re.sub(r'<meta property="og:url" content="[^"]*">', lambda _: f'<meta property="og:url" content="{c_esc}">', out, count=1)
    out = re.sub(r'<meta property="og:title" content="[^"]*">', lambda _: f'<meta property="og:title" content="{t_esc}">', out, count=1)
    out = re.sub(r'<meta property="og:description" content="[^"]*">', lambda _: f'<meta property="og:description" content="{d_esc}">', out, count=1)
    out = re.sub(r'<meta name="twitter:title" content="[^"]*">', lambda _: f'<meta name="twitter:title" content="{t_esc}">', out, count=1)
    out = re.sub(r'<meta name="twitter:description" content="[^"]*">', lambda _: f'<meta name="twitter:description" content="{d_esc}">', out, count=1)
    return out


def deactivate_all_pages_and_nav(html_text):
    """Clear active class from all page containers and header nav links."""
    out = html_text
    for page_id in ('pageDashboard', 'pageData', 'pageQuarterly', 'pageMacro', 'pageCirculars', 'pageArticles', 'pageComingSoon'):
        out = out.replace(f'<div id="{page_id}" class="page active">', f'<div id="{page_id}" class="page">')
    out = re.sub(r'<a class="nav-link active"', '<a class="nav-link"', out)
    return out


def render_quarterly_redirect_page(category):
    slug_cat = CATEGORY_SLUG[category]
    target = f'/base-rate-spread/{slug_cat}/'
    canonical = f'{SITE}{target}'
    return f'''<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="robots" content="noindex">
<meta http-equiv="refresh" content="0; url={target}">
<link rel="canonical" href="{canonical}">
<title>Redirecting to Base Rate — BankStatsNepal</title>
<script>location.replace({json.dumps(target)});</script>
</head>
<body>
<p>Redirecting to <a href="{target}">Base Rate &amp; Spread</a>…</p>
</body>
</html>
'''


def render_page(template, indicator, category, base_data, spread_data, q_data):
    slug_ind, slug_cat = INDICATOR_SLUG.get(indicator, 'base-rate-spread'), CATEGORY_SLUG[category]
    canonical = f'{SITE}/{slug_ind}/{slug_cat}/'

    cat_plural = CATEGORY_LABEL_PLURAL[category]
    cat_lower = cat_plural.lower()

    if indicator == 'quarterly_indicators':
        qn = len(q_data.get(category, []))
        title = f'Quarterly Indicators of {cat_plural} in Nepal (NPL %, CAR, Cost of Funds, ROA, ROE, CD Ratio) — BankStatsNepal'
        description = f'Compare NPL %, Capital Adequacy (CAR %), Cost of Funds %, CD Ratio, LLP to NPL %, ROE %, and ROA % of all {qn} {cat_lower} in Nepal from official NRB quarterly financial disclosures.'
    else:
        bn = len(base_data.get(category, []))
        title = f'Base Rate & Interest Rate Spread of {cat_plural} in Nepal — BankStatsNepal'
        description = f'Current Base Rate, 3-Month Average Base Rate, and Interest Rate Spread of all {bn} {cat_lower} in Nepal. Updated monthly from official NRB disclosures.'

    out = apply_head_meta(template, title, description, canonical)

    # --- extra JSON-LD ---
    extra_jsonld = build_extra_jsonld(indicator, category, base_data, canonical)
    out = out.replace(
        '<link rel="preconnect" href="https://fonts.googleapis.com">',
        extra_jsonld + '<link rel="preconnect" href="https://fonts.googleapis.com">')

    # --- active page / nav ---
    out = deactivate_all_pages_and_nav(out)

    if indicator == 'quarterly_indicators':
        out = out.replace('<div id="pageQuarterly" class="page">', '<div id="pageQuarterly" class="page active">')
        out = out.replace(
            '<a class="nav-link" data-page="quarterly_indicators" href="/quarterly-indicators/commercial-banks/">Quarterly Indicators</a>',
            f'<a class="nav-link active" data-page="quarterly_indicators" href="/{slug_ind}/{slug_cat}/">Quarterly Indicators</a>')

        # Replace subNavQuarterly pills
        start = out.index('<div class="sub-nav">', out.index('id="subNavQuarterly"'))
        end = out.index('<div class="data-asof"', out.index('id="subNavQuarterly"'))
        out = out[:start] + build_subnav_quarterly_html(category, q_data) + '\n      ' + out[end:]

        # Pre-render quarterly table HTML into qTableView
        q_table_html = build_quarterly_table_html(category, q_data)
        out = out.replace('<div id="qTableView"></div>', f'<div id="qTableView">{q_table_html}</div>')
    else:
        out = out.replace('<div id="pageData" class="page">', '<div id="pageData" class="page active">')
        out = out.replace(
            '<a class="nav-link" data-page="base_rate_spread" href="/base-rate-spread/commercial-banks/">Base Rate</a>',
            f'<a class="nav-link active" data-page="base_rate_spread" href="/{slug_ind}/{slug_cat}/">Base Rate</a>')

        out = out.replace(
            '<div class="sub-nav-row" id="subNav" style="display:none;margin-bottom:20px;">',
            '<div class="sub-nav-row" id="subNav" style="margin-bottom:20px;">')
        nav_marker = '<div class="sub-nav br-table-cat-nav" id="brTableCatNav">'
        start = out.index(nav_marker)
        end = out.index('</div>', start) + len('</div>')
        out = out[:start] + build_subnav_html(indicator, category, base_data) + out[end:]

        out = out.replace(
            '<h1 class="sr-only" id="brOverviewHeading">Base Rate &amp; Interest Spread of Commercial Banks in Nepal</h1>',
            f'<h1 class="sr-only" id="brOverviewHeading">Base Rate &amp; Interest Spread of {cat_plural} in Nepal</h1>')
        if category == 'finance_companies':
            out = out.replace(
                'placeholder="Search bank…" id="brGlobalSearchInput"',
                'placeholder="Search company…" id="brGlobalSearchInput"')

        for c_key, c_code in (('commercial_banks', 'cb'), ('development_banks', 'db'), ('finance_companies', 'fc')):
            if c_key == category:
                out = out.replace(
                    f'<button class="dash-cat-pill" data-brdevcat="{c_code}">',
                    f'<button class="dash-cat-pill active-{c_code}" data-brdevcat="{c_code}">')
            else:
                out = out.replace(
                    f'<button class="dash-cat-pill active-{c_code}" data-brdevcat="{c_code}">',
                    f'<button class="dash-cat-pill" data-brdevcat="{c_code}">')

        start = out.index('<div id="listViews">')
        end = out.index('<!-- /listViews -->')
        out = out[:start] + '<div id="listViews">\n' + build_listviews_html(indicator, category, base_data, spread_data) + '\n            </div>\n            ' + out[end:]

    # --- data-asof text ---
    asof_html = compute_asof_html(base_data)
    out = re.sub(r'<div class="data-asof" id="dataAsOf">.*?</div>', lambda _: f'<div class="data-asof" id="dataAsOf">{asof_html}</div>', out, count=1, flags=re.S)
    out = re.sub(r'<div class="data-asof" id="dataAsOfData">.*?</div>', lambda _: f'<div class="data-asof" id="dataAsOfData">{asof_html}</div>', out, count=1, flags=re.S)

    return out


def build_articles_grid_html(articles_data):
    rows_html = []
    for art in articles_data:
        slug = esc(art['slug'])
        row = f'''    <a class="article-list-row" data-slug="{slug}" href="/articles/{slug}/">
      <div class="article-row-main">
        <h2 class="article-row-title">{esc(art.get('title', ''))}</h2>
        <p class="article-row-excerpt">{esc(art.get('excerpt', ''))}</p>
      </div>
      <div class="article-row-meta">
        <span class="article-row-time">{esc(art.get('read_time', ''))}</span>
        <span class="article-row-arrow" aria-hidden="true">→</span>
      </div>
    </a>'''
        rows_html.append(row)
    return '\n'.join(rows_html)


def replace_articles_grid(html, cards_joined):
    start = html.index('<div class="articles-list" id="articlesGrid">')
    end = html.index('<!-- Article Detail Reader View -->')
    return html[:start] + f'<div class="articles-list" id="articlesGrid">\n{cards_joined}\n      </div>\n    </div>\n\n    ' + html[end:]


def render_articles_page(template, articles_data):
    canonical = f'{SITE}/articles/'
    title = "Banking Insights & Guides — BankStatsNepal"
    description = "Read in-depth guides, regulatory breakdowns, and analysis of Nepal's banking sector, base rates, NPL, interest rate corridor, and NRB policies."

    out = apply_head_meta(template, title, description, canonical)

    # active page
    out = deactivate_all_pages_and_nav(out)
    out = out.replace('<div id="pageArticles" class="page">', '<div id="pageArticles" class="page active">')
    out = out.replace(
        '<a class="nav-link" data-page="articles" href="/articles/">Articles</a>',
        '<a class="nav-link active" data-page="articles" href="/articles/">Articles</a>')

    # Update article counter
    out = re.sub(r'id="artCount-all">\d+<', f'id="artCount-all">{len(articles_data)}<', out)

    # Pre-render article cards into articlesGrid
    cards_joined = build_articles_grid_html(articles_data)
    out = replace_articles_grid(out, cards_joined)

    return out


def render_single_article_page(template, art, articles_data):
    canonical = f"{SITE}/articles/{art['slug']}/"
    title = f"{art['title']} — BankStatsNepal"
    description = art.get('excerpt', '')

    out = apply_head_meta(template, title, description, canonical)

    # active page
    out = deactivate_all_pages_and_nav(out)
    out = out.replace('<div id="pageArticles" class="page">', '<div id="pageArticles" class="page active">')
    out = out.replace(
        '<a class="nav-link" data-page="articles" href="/articles/">Articles</a>',
        '<a class="nav-link active" data-page="articles" href="/articles/">Articles</a>')

    # Update article counter
    out = re.sub(r'id="artCount-all">\d+<', f'id="artCount-all">{len(articles_data)}<', out)

    # In single article view, list view is hidden, detail view is displayed
    out = out.replace('<div id="articlesListView">', '<div id="articlesListView" style="display:none">')
    out = out.replace('<div id="articleDetailView" style="display:none">', '<div id="articleDetailView" style="display:block">')

    # Pre-render cards into articlesGrid as well so switching back is instant
    cards_joined = build_articles_grid_html(articles_data)
    out = replace_articles_grid(out, cards_joined)

    # Pre-render article detail reader content
    tag_cls = esc(art.get('category_slug', 'banking-guides'))
    takeaways_html = ''
    if art.get('takeaways'):
        items_html = ''.join(f'<li>{esc(t)}</li>' for t in art['takeaways'])
        takeaways_html = f'''
      <div class="article-takeaways-box">
        <div class="article-takeaways-title">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--gold)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M14 9V5a3 3 0 0 0-3-3l-4 9v11h11.28a2 2 0 0 0 2-1.7l1.38-9a2 2 0 0 0-2-2.3zM7 22H4a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2h3"></path></svg>
          Key Takeaways
        </div>
        <ul>
          {items_html}
        </ul>
      </div>'''

    article_reader_html = f'''
      <div class="article-reader-header">
        <div class="article-reader-meta">
          <span class="article-tag {tag_cls}">{esc(art.get('category', ''))}</span>
        </div>
        <h1 class="article-reader-title">{esc(art.get('title', ''))}</h1>
        <div class="article-reader-subinfo">
          <span>{esc(art.get('read_time', ''))}</span>
        </div>
      </div>

      {takeaways_html}

      <div class="article-body">
        {art.get('content', '')}
      </div>

      <div class="article-footer-nav">
        <button class="back-link" id="articleBottomBackBtn" style="margin-bottom:0">Back to all articles</button>
        <button class="article-share-btn" id="articleShareBtn">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="18" cy="5" r="3"></circle><circle cx="6" cy="12" r="3"></circle><circle cx="18" cy="19" r="3"></circle><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"></line><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"></line></svg>
          <span>Share / Copy Link</span>
        </button>
      </div>'''

    container_cls = 'article-reader-container has-timeline-layout' if 'article-timeline-layout' in art.get('content', '') else 'article-reader-container'
    out = out.replace(
        '<div class="article-reader-container" id="articleReaderContent"></div>',
        f'<div class="{container_cls}" id="articleReaderContent">{article_reader_html}</div>')

    return out


def build_circulars_list_html(circulars_data):
    rows_html = []
    for circ in circulars_data:
        slug = esc(circ['slug'])
        date_txt = circ.get('date_nepali') or circ.get('date') or '—'
        no_badge = f'<span class="circular-ref-badge">{esc(circ["circular_no"])}</span>' if circ.get('circular_no') else '—'
        applies_badge = f'<span class="circular-applies-badge">{esc(circ["applies_to"])}</span>' if circ.get('applies_to') else '—'
        row = f'''            <tr class="circular-list-row" data-cslug="{slug}" tabindex="0" role="button">
              <td data-label="Circular No.">{no_badge}</td>
              <td data-label="Circular Name"><a class="circ-name-link" href="/circulars/{slug}/">{esc(circ.get('title', ''))}</a></td>
              <td data-label="Applies To">{applies_badge}</td>
              <td class="num" data-label="Date"><span class="circ-table-date">{esc(date_txt)}</span></td>
              <td data-label=""><span class="circ-table-arrow" aria-hidden="true">→</span></td>
            </tr>'''
        rows_html.append(row)
    return '\n'.join(rows_html)


def build_circular_mobile_options_html(circulars_data, active_slug=None):
    opts = []
    for circ in circulars_data:
        slug = esc(circ['slug'])
        sel = ' selected' if active_slug and circ['slug'] == active_slug else ''
        no_part = f"{circ['circular_no']} · " if circ.get('circular_no') else ''
        date_txt = circ.get('date_nepali') or circ.get('date', '')
        date_part = f" ({date_txt})" if date_txt else ''
        opts.append(f'<option value="{slug}"{sel}>{esc(no_part + circ.get("title", "") + date_part)}</option>')
    return ''.join(opts)


def build_circular_reader_html(circ):
    changes_html = ''
    if circ.get('key_changes'):
        items = ''.join(f'<li>{esc(k)}</li>' for k in circ['key_changes'])
        changes_html = f'''
      <div class="article-takeaways-box">
        <div class="article-takeaways-title">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--gold)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 11 12 14 22 4"></polyline><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"></path></svg>
          Simplified Key Points
        </div>
        <ul>{items}</ul>
      </div>'''

    official_btn = f'<a class="circular-official-link" href="{esc(circ["official_url"])}" target="_blank" rel="noopener">Official NRB Circulars ↗</a>' if circ.get('official_url') else ''
    ref_badge = f'<span class="circular-ref-badge">{esc(circ["circular_no"])}</span>' if circ.get('circular_no') else ''
    app_badge = f'<span class="circular-applies-badge">{esc(circ["applies_to"])}</span>' if circ.get('applies_to') else ''

    return f'''
      <div class="article-reader-header">
        <div class="circular-row-top" style="margin-bottom:10px">{ref_badge}{app_badge}</div>
        <h1 class="article-reader-title">{esc(circ.get('title', ''))}</h1>
        <div class="article-reader-subinfo">
          <span>{esc(circ.get('date_nepali') or circ.get('date', ''))}</span>
        </div>
      </div>
      {changes_html}
      <div class="article-body">{circ.get('content', '')}</div>
      <div class="article-footer-nav">
        <div>{official_btn}</div>
        <button class="article-share-btn" id="circularShareBtn">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="18" cy="5" r="3"></circle><circle cx="6" cy="12" r="3"></circle><circle cx="18" cy="19" r="3"></circle><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"></line><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"></line></svg>
          <span>Share / Copy Link</span>
        </button>
      </div>'''


def replace_circulars_list(html_text, circulars_data, active_circ=None):
    active_slug = active_circ['slug'] if active_circ else (circulars_data[0]['slug'] if circulars_data else None)
    rows_joined = build_circulars_list_html(circulars_data)
    opts_joined = build_circular_mobile_options_html(circulars_data, active_slug=active_slug)

    start = html_text.index('<tbody id="circularsList">')
    end = html_text.index('</tbody>', start)
    out = html_text[:start] + f'<tbody id="circularsList">\n{rows_joined}\n          ' + html_text[end:]

    out = re.sub(
        r'<select id="circularMobileSelect" aria-label="Switch NRB Circular">.*?</select>',
        lambda _: f'<select id="circularMobileSelect" aria-label="Switch NRB Circular">{opts_joined}</select>',
        out, count=1, flags=re.S
    )

    if active_circ:
        reader_html = build_circular_reader_html(active_circ)
        out = re.sub(
            r'<div class="article-reader-container circ-reader-card" id="circularReaderContent"[^>]*>.*?</div>\s*</section>',
            lambda _: f'<div class="article-reader-container circ-reader-card" id="circularReaderContent" data-rendered-slug="{esc(active_circ["slug"])}">{reader_html}</div>\n        </section>',
            out, count=1, flags=re.S
        )
    return out


def render_macro_page(template, macro_data=None):
    canonical = f'{SITE}/macro/'
    title = 'Macroeconomic Overview — BankStatsNepal'
    description = 'Detailed charts and analysis of Nepal Rastra Bank macroeconomic indicators: CPI inflation, gross FX reserves, deposits by holder, liquidity operations, interbank turnover, credit growth, and government finances.'

    out = apply_head_meta(template, title, description, canonical)
    out = deactivate_all_pages_and_nav(out)
    out = out.replace('<div id="pageMacro" class="page">', '<div id="pageMacro" class="page active">')
    as_of = (macro_data or {}).get('meta', {}).get('as_of')
    if as_of:
        as_of_esc = esc(as_of)
        out = re.sub(
            r'(<span[^>]*id="macroPageDate"[^>]*>).*?(</span>)',
            lambda m: f'{m.group(1)}as on {as_of_esc}{m.group(2)}',
            out, count=1, flags=re.S
        )
    return out


def render_circulars_page(template, circulars_data):
    canonical = f'{SITE}/circulars/'
    title = 'NRB Circulars & Discussion — BankStatsNepal'
    description = 'Plain-language summaries of Nepal Rastra Bank circulars and directives with open community discussion.'

    out = apply_head_meta(template, title, description, canonical)
    out = deactivate_all_pages_and_nav(out)
    out = out.replace('<div id="pageCirculars" class="page">', '<div id="pageCirculars" class="page active">')
    out = out.replace(
        '<a class="nav-link" data-page="circulars" href="/circulars/">Circulars</a>',
        '<a class="nav-link active" data-page="circulars" href="/circulars/">Circulars</a>')
    out = replace_circulars_list(out, circulars_data, active_circ=None)
    return out


def render_single_circular_page(template, circ, circulars_data):
    canonical = f"{SITE}/circulars/{circ['slug']}/"
    title = f"{circ['title']} — NRB Circular — BankStatsNepal"
    description = circ.get('summary', '')

    out = apply_head_meta(template, title, description, canonical)
    out = deactivate_all_pages_and_nav(out)
    out = out.replace('<div id="pageCirculars" class="page">', '<div id="pageCirculars" class="page active">')
    out = out.replace(
        '<a class="nav-link" data-page="circulars" href="/circulars/">Circulars</a>',
        '<a class="nav-link active" data-page="circulars" href="/circulars/">Circulars</a>')
    out = out.replace(
        '<div id="circularsListView" class="circulars-list-shell">',
        '<div id="circularsListView" class="circulars-list-shell" style="display:none">')
    out = out.replace(
        '<div id="circularDetailView" style="display:none">',
        '<div id="circularDetailView" style="display:block">')
    out = replace_circulars_list(out, circulars_data, active_circ=circ)
    return out


def build_sitemap(articles_data=None, circulars_data=None):
    today = date.today().isoformat()
    urls = [f'{SITE}/', f'{SITE}/macro/', f'{SITE}/circulars/', f'{SITE}/articles/']
    active_indicators = ['base_rate_spread']
    if ENABLE_QUARTERLY:
        active_indicators.append('quarterly_indicators')
    for indicator in active_indicators:
        for cat in CATEGORIES:
            urls.append(f'{SITE}/{INDICATOR_SLUG[indicator]}/{CATEGORY_SLUG[cat]}/')
    if circulars_data:
        for circ in circulars_data:
            urls.append(f'{SITE}/circulars/{circ["slug"]}/')
    if articles_data:
        for art in articles_data:
            urls.append(f'{SITE}/articles/{art["slug"]}/')
    entries = '\n'.join(
        f'  <url>\n    <loc>{u}</loc>\n    <lastmod>{today}</lastmod>\n    <changefreq>monthly</changefreq>\n  </url>'
        for u in urls
    )
    xml = f'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n{entries}\n</urlset>\n'
    (ROOT / 'sitemap.xml').write_text(xml)
    print(f'  wrote sitemap.xml ({len(urls)} URLs)')


NOT_FOUND_HTML = '''<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<meta name="robots" content="noindex">
<title>Page not found — BankStatsNepal</title>
<link rel="icon" type="image/png" href="/logo.png">
<link href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,600&family=IBM+Plex+Mono:wght@400;600&family=Plus+Jakarta+Sans:wght@400;600&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/css/styles.css">
</head>
<body>
<main style="max-width:640px;margin:0 auto;padding:120px 28px;text-align:center;">
  <div class="cs-title" style="font-family:\'Fraunces\',serif;font-size:30px;font-weight:600;color:var(--ink);margin-bottom:10px;">Page not found</div>
  <p style="font-size:15px;color:var(--slate);margin-bottom:28px;">That page doesn't exist. It may have moved, or the link is out of date.</p>
  <a href="/" style="font-family:\'Plus Jakarta Sans\',sans-serif;font-size:14px;font-weight:600;color:var(--ink);background:#fff;border:1px solid var(--line);border-radius:10px;padding:11px 22px;text-decoration:none;">&larr; Back to Home</a>
</main>
</body>
</html>
'''


def main():
    import sys
    args = sys.argv[1:]

    # Load articles data
    articles_data = json.loads((ROOT / 'data' / 'articles.json').read_text()) if (ROOT / 'data' / 'articles.json').exists() else []

    # Automatically sync clean external HTML if content/articles/{slug}.html exists
    dirty_articles = False
    for art in articles_data:
        ext_file = ROOT / 'content' / 'articles' / f"{art['slug']}.html"
        if ext_file.exists():
            clean_html = ext_file.read_text(encoding='utf-8').strip()
            if art.get('content', '').strip() != clean_html:
                art['content'] = clean_html
                dirty_articles = True
    if dirty_articles:
        (ROOT / 'data' / 'articles.json').write_text(json.dumps(articles_data, indent=2, ensure_ascii=False), encoding='utf-8')
        print('  ⚡ synced content/articles/*.html into data/articles.json')

    template = (ROOT / 'index.html').read_text()

    # Fast Mode: only rebuild timeline or specific article
    if any(a in args for a in ('--timeline', '--articles', '--article', '-a')):
        target_slug = None
        for i, a in enumerate(args):
            if a in ('--article', '-a') and i + 1 < len(args):
                target_slug = args[i + 1]

        articles_dir = ROOT / 'articles'
        articles_dir.mkdir(parents=True, exist_ok=True)

        if not target_slug or target_slug == 'all':
            articles_html = render_articles_page(template, articles_data)
            (articles_dir / 'index.html').write_text(articles_html)
            print('  wrote articles/index.html')

        for art in articles_data:
            if target_slug and target_slug != 'all' and art['slug'] != target_slug:
                continue
            art_slug_dir = articles_dir / art['slug']
            art_slug_dir.mkdir(parents=True, exist_ok=True)
            single_art_html = render_single_article_page(template, art, articles_data)
            (art_slug_dir / 'index.html').write_text(single_art_html)
            print(f"  ⚡ wrote articles/{art['slug']}/index.html")

        print('✨ Swift timeline update complete!')
        return

    monthly_raw = json.loads((ROOT / 'data' / 'monthly-indicators.json').read_text())
    q_data_raw = json.loads((ROOT / 'data' / 'quarterly-indicators.json').read_text())
    circulars_data = json.loads((ROOT / 'data' / 'circulars.json').read_text()) if (ROOT / 'data' / 'circulars.json').exists() else []
    q_data = {c: [inst for inst in q_data_raw.get(c, []) if not inst.get('inactive')] for c in CATEGORIES}

    base_data = {c: [] for c in CATEGORIES}
    spread_data = {c: [] for c in CATEGORIES}

    for cat in CATEGORIES:
        for inst in monthly_raw.get(cat, []):
            if inst.get('inactive'):
                continue
            b_hist = sorted([{'date': h['date'], 'rate': h['base_rate']} for h in inst.get('history', []) if h.get('base_rate') is not None], key=lambda x: x['date'], reverse=True)
            s_hist = sorted([{'date': h['date'], 'rate': h['interest_spread']} for h in inst.get('history', []) if h.get('interest_spread') is not None], key=lambda x: x['date'], reverse=True)
            b_obj = {'id': inst['id'], 'name': inst['name'], 'website': inst.get('website', ''), 'history': b_hist}
            s_obj = {'id': inst['id'], 'name': inst['name'], 'website': inst.get('website', ''), 'history': s_hist}
            if inst.get('note'):
                b_obj['note'] = inst['note']
                s_obj['note'] = inst['note']
            base_data[cat].append(b_obj)
            spread_data[cat].append(s_obj)

    # Ensure index.html has pre-rendered article & circular rows and (when Home is disabled) Base Rate default view
    cards_joined = build_articles_grid_html(articles_data)
    template = re.sub(r'id="artCount-all">\d+<', f'id="artCount-all">{len(articles_data)}<', template)
    template = replace_articles_grid(template, cards_joined)
    template = replace_circulars_list(template, circulars_data, active_circ=None)

    if not ENABLE_HOME:
        nav_marker = '<div class="sub-nav br-table-cat-nav" id="brTableCatNav">'
        start = template.index(nav_marker)
        end = template.index('</div>', start) + len('</div>')
        template = template[:start] + build_subnav_html('base_rate_spread', 'commercial_banks', base_data) + template[end:]
        start = template.index('<div id="listViews">')
        end = template.index('<!-- /listViews -->')
        template = template[:start] + '<div id="listViews">\n' + build_listviews_html('base_rate_spread', 'commercial_banks', base_data, spread_data) + '\n            </div>\n            ' + template[end:]
        asof_html = compute_asof_html(base_data)
        template = re.sub(r'<div class="data-asof" id="dataAsOfData">.*?</div>', lambda _: f'<div class="data-asof" id="dataAsOfData">{asof_html}</div>', template, count=1, flags=re.S)

    (ROOT / 'index.html').write_text(template)
    print('  updated index.html with pre-rendered content')

    for cat in CATEGORIES:
        html = render_page(template, 'base_rate_spread', cat, base_data, spread_data, q_data)
        out_dir = ROOT / INDICATOR_SLUG['base_rate_spread'] / CATEGORY_SLUG[cat]
        out_dir.mkdir(parents=True, exist_ok=True)
        (out_dir / 'index.html').write_text(html)
        print(f'  wrote {INDICATOR_SLUG["base_rate_spread"]}/{CATEGORY_SLUG[cat]}/index.html')

    for cat in CATEGORIES:
        out_dir = ROOT / INDICATOR_SLUG['quarterly_indicators'] / CATEGORY_SLUG[cat]
        out_dir.mkdir(parents=True, exist_ok=True)
        if ENABLE_QUARTERLY:
            html = render_page(template, 'quarterly_indicators', cat, base_data, spread_data, q_data)
            (out_dir / 'index.html').write_text(html)
            print(f'  wrote {INDICATOR_SLUG["quarterly_indicators"]}/{CATEGORY_SLUG[cat]}/index.html')
        else:
            (out_dir / 'index.html').write_text(render_quarterly_redirect_page(cat))
            print(f'  wrote redirect {INDICATOR_SLUG["quarterly_indicators"]}/{CATEGORY_SLUG[cat]}/index.html')
    if not ENABLE_QUARTERLY:
        q_root_dir = ROOT / INDICATOR_SLUG['quarterly_indicators']
        q_root_dir.mkdir(parents=True, exist_ok=True)
        (q_root_dir / 'index.html').write_text(render_quarterly_redirect_page('commercial_banks'))
        print(f'  wrote redirect {INDICATOR_SLUG["quarterly_indicators"]}/index.html')

    # Macro detail page
    macro_data = json.loads((ROOT / 'data' / 'macro.json').read_text()) if (ROOT / 'data' / 'macro.json').exists() else None
    macro_html = render_macro_page(template, macro_data)
    macro_dir = ROOT / 'macro'
    macro_dir.mkdir(parents=True, exist_ok=True)
    (macro_dir / 'index.html').write_text(macro_html)
    print('  wrote macro/index.html')

    # Circulars pages
    circulars_html = render_circulars_page(template, circulars_data)
    circulars_dir = ROOT / 'circulars'
    circulars_dir.mkdir(parents=True, exist_ok=True)
    (circulars_dir / 'index.html').write_text(circulars_html)
    print('  wrote circulars/index.html')

    for circ in circulars_data:
        circ_slug_dir = circulars_dir / circ['slug']
        circ_slug_dir.mkdir(parents=True, exist_ok=True)
        single_circ_html = render_single_circular_page(template, circ, circulars_data)
        (circ_slug_dir / 'index.html').write_text(single_circ_html)
        print(f'  wrote circulars/{circ["slug"]}/index.html')

    # Articles page
    articles_html = render_articles_page(template, articles_data)
    articles_dir = ROOT / 'articles'
    articles_dir.mkdir(parents=True, exist_ok=True)
    (articles_dir / 'index.html').write_text(articles_html)
    print('  wrote articles/index.html')

    # Sub-article pages (for SEO / direct URLs with full pre-rendered content)
    for art in articles_data:
        art_slug_dir = articles_dir / art['slug']
        art_slug_dir.mkdir(parents=True, exist_ok=True)
        single_art_html = render_single_article_page(template, art, articles_data)
        (art_slug_dir / 'index.html').write_text(single_art_html)
        print(f'  wrote articles/{art["slug"]}/index.html')

    (ROOT / '404.html').write_text(NOT_FOUND_HTML)
    build_sitemap(articles_data, circulars_data)

    nojekyll = ROOT / '.nojekyll'
    if not nojekyll.exists():
        nojekyll.write_text('')
        print('  wrote .nojekyll')

    not_found = ROOT / '404.html'
    if not not_found.exists():
        not_found.write_text(NOT_FOUND_HTML)
        print('  wrote 404.html')


if __name__ == '__main__':
    main()
