function esc(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const CATEGORY_LABELS = {
  commercial_banks: 'Commercial Bank',
  development_banks: 'Development Bank',
  finance_companies: 'Finance Company'
};

const CAT_COLORS = {
  commercial_banks: '#3B6FDB',
  development_banks: '#059669',
  finance_companies: '#D97706'
};

const DEV_CAT_MAP = {
  cb: 'commercial_banks',
  db: 'development_banks',
  fc: 'finance_companies'
};

/* ---- Feature flags for staged section rollout ---- */
const ENABLED_PAGES = {
  home: true,
  quarterly_indicators: false
};

/* ---- No-login Circular Discussion Forum backend config (optional Supabase) ---- */
const FORUM_CONFIG = {
  supabaseUrl: 'https://phviodvxdgmmtdjpcvfk.supabase.co',
  supabaseAnonKey: 'sb_publishable_MWytUz2uxcbtz_nK0e3YiA_J4XPP1vT'
};

/* ---- URL routing: /base-rate-spread/{category}/ (and legacy routes) ---- */
const CATEGORY_SLUG = {
  commercial_banks: 'commercial-banks',
  development_banks: 'development-banks',
  finance_companies: 'finance-companies'
};
const SLUG_CATEGORY = Object.fromEntries(Object.entries(CATEGORY_SLUG).map(([k, v]) => [v, k]));

const INDICATOR_SLUG = { 
  base_rate: 'base-rate', 
  interest_spread: 'interest-spread', 
  base_rate_spread: 'base-rate-spread',
  quarterly_indicators: 'quarterly-indicators',
  macro: 'macro',
  circulars: 'circulars',
  articles: 'articles'
};
const SLUG_INDICATOR = Object.fromEntries(Object.entries(INDICATOR_SLUG).map(([k, v]) => [v, k]));

function getBasePath() {
  const parts = location.pathname.split('/').filter(Boolean);
  const indIndex = parts.findIndex(p => SLUG_INDICATOR[p]);
  if (indIndex > 0) {
    return '/' + parts.slice(0, indIndex).join('/') + '/';
  }
  return '/';
}

function urlForPage(page, category, itemSlug) {
  const base = getBasePath();
  if (page === 'articles') {
    if (itemSlug) return `${base}articles/${itemSlug}/`;
    return `${base}articles/`;
  }
  if (page === 'circulars') {
    if (itemSlug) return `${base}circulars/${itemSlug}/`;
    return `${base}circulars/`;
  }
  if (page === 'macro') {
    return `${base}macro/`;
  }
  if (page === 'base_rate' || page === 'interest_spread' || page === 'base_rate_spread' || (page === 'quarterly_indicators' && ENABLED_PAGES.quarterly_indicators)) {
    const slug = INDICATOR_SLUG[page] || 'base-rate-spread';
    return `${base}${slug}/${CATEGORY_SLUG[category] || 'commercial-banks'}/`;
  }
  if (page === 'quarterly_indicators') {
    return `${base}base-rate-spread/${CATEGORY_SLUG[category] || 'commercial-banks'}/`;
  }
  if (!ENABLED_PAGES.home) {
    return `${base}base-rate-spread/${CATEGORY_SLUG[category] || 'commercial-banks'}/`;
  }
  return base;
}

function parseLocationPath() {
  const parts = location.pathname.split('/').filter(Boolean);
  const indIndex = parts.findIndex(p => SLUG_INDICATOR[p]);
  if (indIndex !== -1) {
    const p = SLUG_INDICATOR[parts[indIndex]];
    if (p === 'articles') {
      const articleSlug = parts[indIndex + 1] || null;
      return { page: 'articles', articleSlug };
    }
    if (p === 'circulars') {
      const circularSlug = parts[indIndex + 1] || null;
      return { page: 'circulars', circularSlug };
    }
    if (p === 'macro') {
      return { page: 'macro' };
    }
    const norm = (p === 'base_rate' || p === 'interest_spread' || p === 'base_rate_spread') ? 'base_rate_spread' : p;
    const catSlug = parts[indIndex + 1];
    const category = (catSlug && SLUG_CATEGORY[catSlug]) ? SLUG_CATEGORY[catSlug] : 'commercial_banks';
    if (norm === 'quarterly_indicators' && !ENABLED_PAGES.quarterly_indicators) {
      return { page: 'base_rate_spread', category };
    }
    return { page: norm, category };
  }
  return { page: ENABLED_PAGES.home ? 'dashboard' : 'base_rate_spread', category: 'commercial_banks' };
}

/* ========= THEME ENGINE (DARK / LIGHT MODE) ========= */
function getTheme() {
  const saved = localStorage.getItem('bsn_theme');
  if (saved) return saved;
  return (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) ? 'dark' : 'light';
}

function updateThemeToggleIcon(theme) {
  const btns = document.querySelectorAll('.theme-toggle-btn');
  const moonSVG = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path></svg>`;
  const sunSVG = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="5"></circle><line x1="12" y1="1" x2="12" y2="3"></line><line x1="12" y1="21" x2="12" y2="23"></line><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line><line x1="1" y1="12" x2="3" y2="12"></line><line x1="21" y1="12" x2="23" y2="12"></line><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"></line></svg>`;
  
  btns.forEach(btn => {
    btn.innerHTML = theme === 'dark' ? sunSVG : moonSVG;
    btn.setAttribute('title', theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode');
    btn.setAttribute('aria-label', theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode');
  });
}

function applyTheme(theme, isInit = false) {
  document.documentElement.setAttribute('data-theme', theme);
  localStorage.setItem('bsn_theme', theme);
  updateThemeToggleIcon(theme);

  if (!isInit && DATA) {
    if (currentPage === 'dashboard') {
      renderDashboard();
    } else if (currentPage === 'quarterly_indicators' && activeQView === 'chart') {
      const qData = (QUARTERLY_DATA && QUARTERLY_DATA[activeQCat]) || [];
      const cfg = Q_METRIC_CONFIG[activeQMetric] || Q_METRIC_CONFIG.npl;
      const latestQ = (qData[0] && qData[0].history && qData[0].history[0]?.quarter) || 'Q3 2082';
      renderQuarterlyChart(activeQCat, qData, cfg, latestQ);
    } else if (activeBRView === 'chart') {
      drawBRRobinhoodChart();
    }
  }
}

function toggleTheme() {
  const curr = document.documentElement.getAttribute('data-theme') || getTheme();
  const next = curr === 'dark' ? 'light' : 'dark';
  applyTheme(next);
}

function initTheme() {
  const theme = getTheme();
  applyTheme(theme, true);
  document.addEventListener('click', e => {
    const btn = e.target.closest('.theme-toggle-btn');
    if (btn) {
      e.preventDefault();
      toggleTheme();
    }
  });
}

initTheme();

let DATA = null;
let SPREAD_DATA = null;
let QUARTERLY_DATA = null;
let MACRO_DATA = null;
let MACRO_NOTES = {};
let NRB_DAILY_DATA = null;
let activeNrbMode = 'daily';
let GLOBAL_LATEST_DATE = null;
let activeMacroDigitalMode = 'amount';

/* Interest Rate Corridor data — loaded from data/reference.json */
let IRC_DATA = [];

const _initialLoc = parseLocationPath();
let currentPage = _initialLoc.page;
let currentIndicator = 'base_rate_spread';
let activeHistoryIndicator = 'base_rate';
let currentDevCat = 'cb';
let currentBRDevCat = ({ commercial_banks: 'cb', development_banks: 'db', finance_companies: 'fc' }[_initialLoc.category]) || 'cb';
let currentScatCat = 'cb';
let activeSubTab = _initialLoc.category;
let activeQCat = _initialLoc.category || 'commercial_banks';
let activeQMetric = 'npl';
let activeQView = 'data';
let activeBRView = 'data';
let activeBRChartInstId = null;
let activeBRChartIndicator = 'base_rate';
let activeBRChartRange = 'all';
let activeBeeswarmCats = ['commercial_banks', 'development_banks', 'finance_companies'];
let activeBRBeeswarmCats = [_initialLoc.category || 'commercial_banks'];
let brCompareInstIds = [];
let ARTICLES_DATA = [];
let activeArticleFilter = 'all';
let articleSearchQuery = '';
let activeArticleSlug = _initialLoc.articleSlug || null;
let CIRCULARS_DATA = [];
let circularSearchQuery = '';
let activeCircularSlug = _initialLoc.circularSlug || null;
let forumCommentsCache = {};
let forumSortMode = 'top';
let forumOpenReplyId = null;
let forumLastPostAt = 0;
function getCompareColors() {
  const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
  return isDark
    ? ['#F8FAFC', '#60A5FA', '#FBBF24', '#C084FC', '#34D399']
    : ['#1B2A4A', '#2563EB', '#D97706', '#7C3AED', '#059669'];
}
let sortState = { col: null, dir: null };
let qSortState = { col: null, dir: null };
let qChartSortDir = 'desc'; // 'desc', 'asc', 'name'

const BS_MONTHS = ['Baisakh','Jestha','Ashadh','Shrawan','Bhadra','Ashwin','Kartik','Mangsir','Poush','Magh','Falgun','Chaitra'];
const BS_MONTHS_SHORT = ['Bai','Jes','Asa','Shr','Bha','Asw','Kar','Man','Pou','Mag','Fal','Cha'];

function fmtDate(d) {
  if (!d) return '—';
  const parts = String(d).split('-');
  if (parts.length < 2) return d;
  const mIndex = parseInt(parts[1], 10) - 1;
  return `${BS_MONTHS[mIndex] || parts[1]} ${parts[0]}`;
}

function fmtDateShort(d) {
  if (!d) return '—';
  const parts = String(d).split('-');
  if (parts.length < 2) return d;
  const mIndex = parseInt(parts[1], 10) - 1;
  return `${BS_MONTHS_SHORT[mIndex] || parts[1]} ${parts[0].slice(2)}`;
}

function fmtRate(r) {
  if (r === null || r === undefined || isNaN(r)) return '—';
  return r.toFixed(2) + '%';
}

function getInitials(name) {
  if (!name) return 'BK';
  const words = name.replace(/^(the|bank)\s+/i, '').split(/\s+/).filter(w => !['bank', 'ltd', 'ltd.', 'limited'].includes(w.toLowerCase()));
  if (words.length >= 2) {
    return (words[0][0] + words[1][0]).toUpperCase();
  }
  return name.slice(0, 2).toUpperCase();
}

function renderLogoHTML(inst, extraClass = '') {
  if (!inst) return '';
  const initials = getInitials(inst.name);
  const logoSrc = `/img/logos/${inst.id}.png`;
  return `<div class="inst-logo-box ${extraClass}">` +
    `<img src="${logoSrc}" alt="${inst.name}" class="inst-logo" loading="lazy" onerror="if(!this.dataset.icoTry){this.dataset.icoTry='1';this.src='/img/logos/${inst.id}.ico';}else{this.style.display='none';if(this.nextElementSibling)this.nextElementSibling.style.display='inline-flex';}">` +
    `<span class="inst-logo-fallback" style="display:none;">${initials}</span>` +
    `</div>`;
}

/* ---- Shared chart helpers ---- */

// Usable chart width inside a .dash-card (28px padding each side)
function chartWidth(svg) {
  const parentW = svg.parentElement.clientWidth || svg.parentElement.offsetWidth || 500;
  return Math.max(parentW - 56, 300);
}

// Horizontal gridlines + y-axis tick labels
function yGrid(y, min, max, x0, x1, ticks = 4) {
  let out = '';
  for (let t = 0; t <= ticks; t++) {
    const v = min + (max - min) * t / ticks;
    const yy = y(v).toFixed(1);
    out += `<line x1="${x0}" x2="${x1}" y1="${yy}" y2="${yy}" stroke="var(--line)" stroke-width="1"/>`;
    out += `<text x="${x0 - 6}" y="${+yy + 3.5}" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="10" fill="var(--slate)">${v.toFixed(1)}</text>`;
  }
  return out;
}

// X-axis date labels, thinned so at most ~6 appear
function xDateLabels(dates, x, labelY) {
  let out = '';
  const step = Math.max(1, Math.ceil(dates.length / 5));
  dates.forEach((d, i) => {
    if (i % step === 0 || i === dates.length - 1) {
      out += `<text x="${x(i).toFixed(1)}" y="${labelY}" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="10" fill="var(--slate)">${fmtDateShort(d)}</text>`;
    }
  });
  return out;
}

// Wire hover tooltip onto svg elements; htmlFor(el) builds the tooltip content
function attachTip(svg, selector, tipId, htmlFor) {
  const tip = document.getElementById(tipId);
  svg.querySelectorAll(selector).forEach(el => {
    el.addEventListener('mouseenter', () => {
      tip.style.display = 'block';
      tip.innerHTML = htmlFor(el);
    });
    el.addEventListener('mousemove', e => {
      tip.style.left = (e.clientX + 12) + 'px';
      tip.style.top = (e.clientY - 10) + 'px';
    });
    el.addEventListener('mouseleave', () => tip.style.display = 'none');
  });
}

// Nudge right-edge value labels apart so they never overlap
function spreadEndLabels(ends, minGap = 13) {
  ends.sort((a, b) => a.ly - b.ly);
  for (let i = 1; i < ends.length; i++) {
    if (ends[i].ly - ends[i - 1].ly < minGap) ends[i].ly = ends[i - 1].ly + minGap;
  }
  return ends;
}

function avg3Month(history) {
  const s = history.slice(0,3);
  return s.reduce((a,h) => a+h.rate, 0) / s.length;
}

function avg3MonthTooltip(history) {
  return history.slice(0,3).map(h => `${fmtDate(h.date)}: ${fmtRate(h.rate)}`).join(' · ');
}

function avg3Change(history) {
  if (history.length < 4) return undefined;
  const curr = (history[0].rate+history[1].rate+history[2].rate)/3;
  const prev = (history[1].rate+history[2].rate+history[3].rate)/3;
  return +(curr-prev).toFixed(2);
}

function applicableRate(history, i) {
  const s = history.slice(i,i+3);
  if (s.length < 3) return null;
  return s.reduce((a,h) => a+h.rate, 0)/s.length;
}

function trendChip(curr, prev) {
  if (prev === undefined) return '';
  const diff = +(curr-prev).toFixed(2);
  if (diff > 0) return `<span class="trend-chip up">+${diff.toFixed(2)}</span>`;
  if (diff < 0) return `<span class="trend-chip down">-${Math.abs(diff).toFixed(2)}</span>`;
  return `<span class="trend-chip flat">— 0.00</span>`;
}

/* ---- Sort ---- */
function cycleSortDir(col) {
  if (sortState.col !== col) { sortState = { col, dir: 'desc' }; }
  else if (sortState.dir === 'desc') { sortState = { col, dir: 'asc' }; }
  else { sortState = { col: null, dir: null }; }
}

function sortItems(category) {
  const baseItems = (DATA[category] || []).filter(b => !b.inactive);
  const spreadItems = (SPREAD_DATA && SPREAD_DATA[category]) || [];

  const combined = baseItems.map(b => {
    const s = spreadItems.find(x => x.id === b.id) || spreadItems.find(x => x.name === b.name);
    return { base: b, spread: s, name: b.name, id: b.id };
  });

  if (!sortState.col) {
    return combined.sort((a, b) => {
      const da = (a.base.history && a.base.history[0] && a.base.history[0].date) || '';
      const db = (b.base.history && b.base.history[0] && b.base.history[0].date) || '';
      if (da !== db) return db.localeCompare(da);
      return a.name.localeCompare(b.name);
    });
  }

  if (sortState.col === 'name') {
    return combined.sort((a,b) => sortState.dir === 'desc' ? b.name.localeCompare(a.name) : a.name.localeCompare(b.name));
  }

  return combined.sort((a,b) => {
    let va, vb;
    if (sortState.col === 'rate') {
      va = (a.base.history && a.base.history[0]) ? a.base.history[0].rate : -999;
      vb = (b.base.history && b.base.history[0]) ? b.base.history[0].rate : -999;
    } else if (sortState.col === 'avg3') {
      va = avg3Month(a.base.history);
      vb = avg3Month(b.base.history);
    } else if (sortState.col === 'spread') {
      const aCurr = (a.base.history && a.base.history[0]) || {};
      const bCurr = (b.base.history && b.base.history[0]) || {};
      const aSMatch = a.spread && a.spread.history ? a.spread.history.find(h => h.date === aCurr.date) : null;
      const bSMatch = b.spread && b.spread.history ? b.spread.history.find(h => h.date === bCurr.date) : null;
      va = aSMatch ? aSMatch.rate : -999;
      vb = bSMatch ? bSMatch.rate : -999;
    }
    return sortState.dir === 'desc' ? vb - va : va - vb;
  });
}

function sortArrow(col) {
  if (sortState.col !== col) return '<span class="sort-arrow">↕</span>';
  return `<span class="sort-arrow">${sortState.dir === 'desc' ? '↓' : '↑'}</span>`;
}

function unifiedTheadHTML() {
  return `
    <th class="sortable-th${sortState.col==='name'?' sort-active':''}" data-sort="name">Institution ${sortArrow('name')}</th>
    <th class="num sortable-th applicable-col-th${sortState.col==='avg3'?' sort-active':''}" data-sort="avg3">Applicable Rate ${sortArrow('avg3')}</th>
    <th class="num sortable-th${sortState.col==='rate'?' sort-active':''}" data-sort="rate">Monthly Rate ${sortArrow('rate')}</th>
    <th class="num sortable-th${sortState.col==='spread'?' sort-active':''}" data-sort="spread">Spread ${sortArrow('spread')}</th>
    <th></th>`;
}

function attachSortHandlers(category) {
  const thead = document.getElementById('thead-' + category);
  if (!thead) return;
  thead.querySelectorAll('.sortable-th').forEach(th => {
    th.addEventListener('click', () => {
      cycleSortDir(th.dataset.sort);
      renderUnifiedList(category);
    });
  });
}

/* ---- Render unified rate list (Base Rate & Spread Rate) ---- */
function renderUnifiedList(category) {
  const items = sortItems(category);
  const tbody = document.getElementById('tbody-' + category);
  const cards = document.getElementById('cards-' + category);
  if (!tbody || !cards) return;
  tbody.innerHTML = '';
  cards.innerHTML = '';
  const theadRow = document.getElementById('thead-' + category);
  if (theadRow) theadRow.innerHTML = unifiedTheadHTML();
  attachSortHandlers(category);

  const catLatestDate = getLatestDateForCategory(category);
  const refLatestDate = GLOBAL_LATEST_DATE || catLatestDate;
  items.forEach(item => {
    const inst = item.base;
    if (!inst || !inst.history || !inst.history.length) return;
    const spreadInst = item.spread;
    const curr = inst.history[0];
    const prev = inst.history[1];
    const chip = trendChip(curr.rate, prev ? prev.rate : undefined);
    const avg3 = avg3Month(inst.history);
    const avgChg = avg3Change(inst.history);
    const avgChip = avgChg !== undefined ? trendChip(avg3, avg3 - avgChg) : '';
    const isPending = Boolean(catLatestDate && curr.date < catLatestDate);
    const isGlobalLatest = Boolean(refLatestDate && curr.date >= refLatestDate);
    const statusDot = isGlobalLatest
      ? `<span class="status-dot-indicator green" title="${fmtDate(curr.date)} disclosure up to date"></span><span class="stale-month-badge fresh-month-badge">${fmtDate(curr.date)}</span>`
      : `<span class="status-dot-indicator yellow" title="${fmtDate(refLatestDate)} pending — displaying ${fmtDate(curr.date)} disclosure"></span><span class="stale-month-badge">${fmtDate(curr.date)}</span>`;

    let spreadHTML = `<span style="color:var(--slate)">—</span>`;
    let cardSpreadHTML = `<span style="color:var(--slate)">—</span>`;
    if (spreadInst && spreadInst.history && spreadInst.history.length) {
      const sIndex = spreadInst.history.findIndex(h => h.date === curr.date);
      if (sIndex !== -1) {
        const sCurr = spreadInst.history[sIndex];
        const sPrev = spreadInst.history[sIndex + 1];
        const sChip = trendChip(sCurr.rate, sPrev ? sPrev.rate : undefined);
        spreadHTML = `<div><span class="rate-value" style="font-size:16px">${fmtRate(sCurr.rate)}</span>${sChip}</div>`;
        cardSpreadHTML = `<div><span class="rate-value" style="font-size:16px">${fmtRate(sCurr.rate)}</span>${sChip}</div>`;
      }
    }

    const noteHTML = inst.note ? `<div class="inst-note">${inst.note}</div>` : '';
    const tr = document.createElement('tr');
    tr.dataset.name = inst.name.toLowerCase();
    if (isPending) tr.className = 'stale-row';
    tr.innerHTML = `
      <td>
        <div class="inst-cell">
          ${renderLogoHTML(inst)}
          <div>
            <div class="inst-name">${inst.name}${statusDot}</div>
            ${noteHTML}
          </div>
        </div>
      </td>
      <td class="num applicable-col-td">
        <div><span class="rate-value">${fmtRate(avg3)}</span>${avgChip}</div>
      </td>
      <td class="num">
        <div><span class="rate-value" style="font-size:15px">${fmtRate(curr.rate)}</span>${chip}</div>
      </td>
      <td class="num">${spreadHTML}</td>
      <td style="text-align:right">
        <div class="inst-actions">
          ${inst.website ? `
          <a class="inst-site-btn" href="${inst.website}" target="_blank" rel="noopener" title="Visit Official Website of ${inst.name}">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
              <circle cx="12" cy="12" r="10"></circle>
              <line x1="2" y1="12" x2="22" y2="12"></line>
              <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"></path>
            </svg>
          </a>` : ''}
          <button class="history-btn" data-cat="${category}" data-id="${inst.id}" title="View History">
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" style="display:block;margin:auto;">
              <circle cx="12" cy="12" r="10"></circle>
              <polyline points="12 6 12 12 16 14"></polyline>
              <path d="M3.51 9a9 9 0 0 1 14.85-3.36L21 8M21 3v5h-5"></path>
            </svg>
          </button>
        </div>
      </td>
    `;
    tbody.appendChild(tr);

    const card = document.createElement('div');
    card.className = 'rate-card' + (isPending ? ' stale-card' : '');
    card.dataset.name = inst.name.toLowerCase();
    card.innerHTML = `
      <div class="rate-card-top">
        <div class="inst-cell">
          ${renderLogoHTML(inst)}
          <div>
            <div class="inst-name">${inst.name}${statusDot}</div>
            ${noteHTML}
          </div>
        </div>
        <div class="inst-actions">
          ${inst.website ? `
          <a class="inst-site-btn" href="${inst.website}" target="_blank" rel="noopener" title="Visit Official Website of ${inst.name}">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
              <circle cx="12" cy="12" r="10"></circle>
              <line x1="2" y1="12" x2="22" y2="12"></line>
              <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"></path>
            </svg>
          </a>` : ''}
          <button class="history-btn" data-cat="${category}" data-id="${inst.id}" title="View History">
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" style="display:block;margin:auto;">
              <circle cx="12" cy="12" r="10"></circle>
              <polyline points="12 6 12 12 16 14"></polyline>
              <path d="M3.51 9a9 9 0 0 1 14.85-3.36L21 8M21 3v5h-5"></path>
            </svg>
          </button>
        </div>
      </div>
      <div style="display:flex;gap:14px;margin-top:10px;flex-wrap:wrap;align-items:center">
        <div class="rate-card-applicable">
          <div class="rate-date" style="margin-bottom:4px">Applicable Rate</div>
          <div><span class="rate-value" style="font-size:16.5px">${fmtRate(avg3)}</span>${avgChip}</div>
        </div>
        <div>
          <div class="rate-date" style="margin-bottom:4px">Monthly Rate</div>
          <div><span class="rate-value" style="font-size:15.5px">${fmtRate(curr.rate)}</span>${chip}</div>
        </div>
        <div style="border-left:1px solid var(--line);padding-left:14px">
          <div class="rate-date" style="margin-bottom:4px">Spread</div>
          ${cardSpreadHTML}
        </div>
      </div>
    `;
    cards.appendChild(card);
  });

  const cntEl = document.getElementById('count-' + category);
  if (cntEl) cntEl.textContent = items.length;

  const brSearch = document.getElementById('brGlobalSearchInput');
  if (brSearch && brSearch.value.trim() && category === activeSubTab) {
    applySearch(category, brSearch.value);
  }
}

/* ---- Home (NRB Daily Pulse & Banking Hub) ---- */
function renderDashboard() {
  renderHomePage();
}

function buildSplitBarHtml(primaryVal, secondaryVal, primaryColor = '#3B6FDB', secondaryColor = '#C9A227') {
  const a = Math.max(0, Number(primaryVal) || 0);
  const b = Math.max(0, Number(secondaryVal) || 0);
  const total = a + b;
  if (total <= 0) return '';
  const aPct = (a / total) * 100;
  const bPct = 100 - aPct;
  return `<div class="home-split-bar-wrap" aria-hidden="true">
    <div class="home-split-bar-labels">
      <span style="color:${primaryColor}">${aPct.toFixed(1)}%</span>
      <span class="is-secondary">${bPct.toFixed(1)}%</span>
    </div>
    <div class="home-split-bar-track">
      <span style="width:${aPct.toFixed(2)}%;background:${primaryColor}"></span>
      <span style="width:${bPct.toFixed(2)}%;background:${secondaryColor}"></span>
    </div>
  </div>`;
}

function buildCdGaugeSvg(value, cap = 90, size = 78) {
  const v = Math.max(0, Math.min(cap, Number(value) || 0));
  const r = 30;
  const c = 2 * Math.PI * r;
  const arcSpan = c * 0.75; // 270 deg gauge
  const fillLen = (v / cap) * arcSpan;
  const strokeColor = v >= 85 ? '#C2590A' : (v >= 78 ? '#C9A227' : '#1B8A6B');
  return `<svg class="home-donut-svg" width="${size}" height="${size}" viewBox="0 0 80 80" aria-hidden="true">
    <circle cx="40" cy="40" r="${r}" fill="none" stroke="rgba(100,116,139,0.16)" stroke-width="10"
      stroke-linecap="round" stroke-dasharray="${arcSpan.toFixed(2)} ${c.toFixed(2)}" transform="rotate(135 40 40)"/>
    <circle cx="40" cy="40" r="${r}" fill="none" stroke="${strokeColor}" stroke-width="10"
      stroke-linecap="round" stroke-dasharray="${fillLen.toFixed(2)} ${c.toFixed(2)}" transform="rotate(135 40 40)"/>
  </svg>`;
}

function renderHomeNrbDaily() {
  const grid = document.getElementById('nrbDailyGrid');
  const asofEl = document.getElementById('nrbDailyAsOf');
  const noteEl = document.getElementById('nrbDailyNote');
  if (!grid) return;

  const fallbackIndicators = [
    { key: 'total_deposits', label: 'Total Deposits', value: null, unit: 'NPR Bn' },
    { key: 'total_lending', label: 'Total Lending', value: null, unit: 'NPR Bn' },
    { key: 'cd_ratio', label: 'CD Ratio', value: null, unit: '%' },
    { key: 'interbank_rate', label: 'Interbank Rate', value: null, unit: '%' },
    { key: 'tbill_91d', label: '91-Day T-Bill', value: null, unit: '%' },
    { key: 'bank_rate', label: 'Bank Rate (SLF)', value: null, unit: '%' },
    { key: 'policy_rate', label: 'Policy Rate', value: null, unit: '%' },
    { key: 'sdf_rate', label: 'SDF (Floor Rate)', value: null, unit: '%' }
  ];

  const payload = NRB_DAILY_DATA || { status: 'awaiting_sync', indicators: fallbackIndicators };
  const items = Array.isArray(payload.indicators) && payload.indicators.length ? payload.indicators : fallbackIndicators;
  const isLive = payload.status === 'live' && items.some(it => it.value !== null && it.value !== undefined);

  if (asofEl) {
    if (isLive) {
      const dateStr = payload.as_of || (payload.updated_at ? new Date(payload.updated_at).toLocaleDateString() : '');
      asofEl.textContent = dateStr ? `as on ${dateStr}` : '';
    } else {
      asofEl.textContent = '';
    }
  }

  const ytdLabel = payload.ytd_baseline_label || 'Ashar 2083 End';
  const modeRefEl = document.getElementById('nrbModeRef');
  if (modeRefEl) {
    modeRefEl.textContent = activeNrbMode === 'ytd' ? `vs ${ytdLabel}` : 'vs Previous Day';
  }
  const volumeKeys = new Set(['total_deposits', 'total_lending', 'cd_ratio']);

  const buildChangeHtml = (it, hasVal, valNum) => {
    if (activeNrbMode === 'ytd') {
      const hasBase = it.year_end_value !== null && it.year_end_value !== undefined && !isNaN(Number(it.year_end_value));
      if (hasVal && hasBase) {
        const baseNum = Number(it.year_end_value);
        const diff = valNum - baseNum;
        const absDiff = Math.abs(diff);
        const isUp = diff > 0.0001;
        const isDown = diff < -0.0001;
        const arrow = isUp ? '▲ ' : (isDown ? '▼ ' : '— ');
        const sign = isUp ? '+' : (isDown ? '-' : '');
        const cls = isUp ? ' is-up' : (isDown ? ' is-down' : ' is-flat');
        const deltaStr = it.unit === '%'
          ? `${arrow}${sign}${absDiff.toFixed(2)} pp`
          : `${arrow}${sign}${absDiff.toLocaleString('en-US', { maximumFractionDigits: 1 })}${baseNum ? ` (${sign}${((absDiff / baseNum) * 100).toFixed(1)}%)` : ''}`;
        return `<span class="home-nrb-pill${cls}">${deltaStr}</span>`;
      }
      return `<span class="home-nrb-pill is-empty">—</span>`;
    }
    const hasDaily = it.daily_change !== null && it.daily_change !== undefined && !isNaN(Number(it.daily_change));
    if (hasDaily) {
      const dNum = Number(it.daily_change);
      const absD = Math.abs(dNum);
      const isUp = dNum > 0.0001;
      const isDown = dNum < -0.0001;
      const arrow = isUp ? '▲ ' : (isDown ? '▼ ' : '— ');
      const sign = isUp ? '+' : (isDown ? '-' : '');
      const cls = isUp ? ' is-up' : (isDown ? ' is-down' : ' is-flat');
      const dStr = it.unit === '%'
        ? `${arrow}${sign}${absD.toFixed(2)} pp`
        : `${arrow}${sign}${absD.toLocaleString('en-US', { maximumFractionDigits: 1 })} ${esc(it.unit || '')}`;
      return `<span class="home-nrb-pill${cls}">${dStr}</span>`;
    }
    return it.group === 'corridor' ? '' : `<span class="home-nrb-pill is-empty">—</span>`;
  };

  const buildFeaturedCard = (it) => {
    const hasVal = it.value !== null && it.value !== undefined && !isNaN(Number(it.value));
    const valNum = hasVal ? Number(it.value) : null;
    const numStr = hasVal
      ? (it.unit === '%' ? valNum.toFixed(2) + '%' : valNum.toLocaleString('en-US', { maximumFractionDigits: 0 }))
      : '—';
    const unitInline = (hasVal && it.unit && it.unit !== '%') ? ` <span class="home-nrb-val-unit">${esc(it.unit)}</span>` : '';
    const changeHtml = buildChangeHtml(it, hasVal, valNum);

    if (it.key === 'cd_ratio' && hasVal) {
      const headroom = Math.max(0, 90 - valNum);
      const fillPct = Math.min(100, Math.max(0, (valNum / 90) * 100));
      const barColor = valNum >= 85 ? '#C2590A' : (valNum >= 78 ? '#C9A227' : '#1B8A6B');
      return `
        <div class="home-nrb-card is-featured is-stacked">
          <div class="home-nrb-top-line">
            <div class="home-nrb-card-label">${esc(it.label)}</div>
            ${changeHtml}
          </div>
          <div class="home-nrb-card-val">${numStr}</div>
          <div class="home-split-bar-wrap" aria-hidden="true">
            <div class="home-split-bar-labels">
              <span style="color:${barColor}">${valNum.toFixed(2)}%</span>
              <span class="is-secondary">90% cap</span>
            </div>
            <div class="home-split-bar-track">
              <span style="width:${fillPct.toFixed(2)}%;background:${barColor}"></span>
            </div>
          </div>
          <div class="home-split-legend">
            <div class="home-split-row"><span class="home-split-dot" style="background:${barColor}"></span><span>NRB Cap</span><strong>90.00%</strong></div>
            <div class="home-split-row"><span class="home-split-dot" style="background:rgba(100,116,139,0.28)"></span><span>Headroom</span><strong>${headroom.toFixed(2)} pp</strong></div>
          </div>
        </div>`;
    }

    const bd = it.breakdown;
    const hasSplit = bd && bd.commercial != null && bd.other_bfis != null;
    const isLoan = it.key === 'total_lending';
    const cColor = isLoan ? '#1B8A6B' : '#3B6FDB';
    const oColor = '#C9A227';

    if (hasSplit) {
      const comm = Number(bd.commercial);
      const other = Number(bd.other_bfis);
      const fmtDelta = (currVal, dailyVal, ytdBaseVal) => {
        if (activeNrbMode === 'ytd') {
          if (ytdBaseVal === null || ytdBaseVal === undefined || isNaN(Number(ytdBaseVal))) {
            return '<em class="is-flat">—</em>';
          }
          const diff = currVal - Number(ytdBaseVal);
          const sign = diff > 0.001 ? '+' : (diff < -0.001 ? '-' : '');
          const cls = diff > 0.001 ? 'is-up' : (diff < -0.001 ? 'is-down' : 'is-flat');
          return `<em class="${cls}">${sign}${Math.abs(diff).toLocaleString('en-US', { maximumFractionDigits: 0 })}</em>`;
        }
        if (dailyVal === null || dailyVal === undefined || isNaN(Number(dailyVal))) {
          return '<em class="is-flat">—</em>';
        }
        const d = Number(dailyVal);
        const sign = d > 0.001 ? '+' : (d < -0.001 ? '-' : '');
        const cls = d > 0.001 ? 'is-up' : (d < -0.001 ? 'is-down' : 'is-flat');
        return `<em class="${cls}">${sign}${Math.abs(d).toLocaleString('en-US', { maximumFractionDigits: 0 })}</em>`;
      };
      const commDelta = fmtDelta(comm, bd.commercial_daily, bd.commercial_year_end);
      const otherDelta = fmtDelta(other, bd.other_bfis_daily, bd.other_bfis_year_end);
      return `
        <div class="home-nrb-card is-featured is-stacked">
          <div class="home-nrb-top-line">
            <div class="home-nrb-card-label">${esc(it.label)}</div>
            ${changeHtml}
          </div>
          <div class="home-nrb-card-val">${numStr}${unitInline}</div>
          ${buildSplitBarHtml(comm, other, cColor, oColor)}
          <div class="home-split-legend">
            <div class="home-split-row"><span class="home-split-dot" style="background:${cColor}"></span><span>Commercial</span><strong>${comm.toLocaleString('en-US', { maximumFractionDigits: 0 })}</strong>${commDelta}</div>
            <div class="home-split-row"><span class="home-split-dot" style="background:${oColor}"></span><span>Other BFIs</span><strong>${other.toLocaleString('en-US', { maximumFractionDigits: 0 })}</strong>${otherDelta}</div>
          </div>
        </div>`;
    }

    return `
      <div class="home-nrb-card is-featured">
        <div class="home-nrb-card-label">${esc(it.label)}</div>
        <div class="home-nrb-card-val${hasVal ? '' : ' is-pending'}">${numStr}${unitInline}</div>
        ${changeHtml}
      </div>`;
  };

  const buildTableRow = (it, roleDot) => {
    const hasVal = it.value !== null && it.value !== undefined && !isNaN(Number(it.value));
    const valNum = hasVal ? Number(it.value) : null;
    const numStr = hasVal ? valNum.toFixed(2) + '%' : '—';
    const dotHtml = roleDot ? `<span class="home-rates-dot" style="background:${roleDot}"></span>` : '';
    const dateHtml = it.as_of ? `<span class="home-rates-tbl-date">${esc(it.as_of)}</span>` : '';
    return `
      <div class="home-rates-tbl-row${it.key === 'interbank_rate' ? ' is-highlight' : ''}">
        <div class="home-rates-tbl-name">
          ${dotHtml}
          <span class="home-rates-tbl-label-wrap">
            <span>${esc(it.label)}</span>
            ${dateHtml}
          </span>
        </div>
        <div class="home-rates-tbl-val${hasVal ? '' : ' is-pending'}">${numStr}</div>
        <div class="home-rates-tbl-chg">${buildChangeHtml(it, hasVal, valNum)}</div>
      </div>`;
  };

  const featuredItems = items.filter(it => volumeKeys.has(it.key));
  const corridorOrder = ['bank_rate', 'policy_rate', 'interbank_rate', 'sdf_rate'];
  const corridorDots = {
    bank_rate: '#C2590A',
    policy_rate: '#3B6FDB',
    interbank_rate: '#1B8A6B',
    sdf_rate: '#64748B',
  };
  const corridorItems = corridorOrder
    .map(k => items.find(it => it.key === k))
    .filter(Boolean);
  const tbillItems = items.filter(it => it.group === 'tbills' || it.key.startsWith('tbill_'));

  if (featuredItems.length && (corridorItems.length || tbillItems.length)) {
    grid.classList.add('is-split');
    grid.innerHTML = `
      <div class="home-nrb-featured-row">${featuredItems.map(buildFeaturedCard).join('')}</div>
      <div class="home-nrb-panels-row">
        <div class="home-nrb-table-panel">
          <div class="home-nrb-strip-label">Interest Rate Corridor</div>
          <div class="home-rates-tbl">
            ${corridorItems.map(it => buildTableRow(it, corridorDots[it.key])).join('')}
          </div>
        </div>
        <div class="home-nrb-table-panel">
          <div class="home-nrb-strip-label">Weighted Avg Treasury Bills Rate</div>
          <div class="home-rates-tbl">
            ${tbillItems.map(it => buildTableRow(it, null)).join('')}
          </div>
        </div>
      </div>`;
  } else {
    grid.classList.remove('is-split');
    grid.innerHTML = items.map(it => buildTableRow(it, null)).join('');
  }

  if (noteEl) {
    noteEl.textContent = '';
  }
}

function renderHomeRatesSnapshot() {
  const grid = document.getElementById('homeRatesGrid');
  if (!grid || !DATA) return;

  const cats = [
    { key: 'commercial_banks', label: 'Commercial Banks', slug: 'commercial-banks', color: CAT_COLORS.commercial_banks },
    { key: 'development_banks', label: 'Development Banks', slug: 'development-banks', color: CAT_COLORS.development_banks },
    { key: 'finance_companies', label: 'Finance Companies', slug: 'finance-companies', color: CAT_COLORS.finance_companies }
  ];

  const stats = cats.map(c => {
    const list = (DATA[c.key] || []).filter(i => !i.inactive && !i.problematic && !i.excludeFromAvg && i.history && i.history.length);
    const avgs = list.map(i => ({ name: i.name, val: avg3Month(i.history) })).filter(x => !isNaN(x.val) && x.val > 0);
    const mean = avgs.length ? avgs.reduce((s, x) => s + x.val, 0) / avgs.length : null;
    const lowest = avgs.length ? avgs.reduce((a, b) => (a.val < b.val ? a : b)) : null;
    const highest = avgs.length ? avgs.reduce((a, b) => (a.val > b.val ? a : b)) : null;
    const latestMonth = getLatestDateForCategory(c.key);
    return { ...c, list, mean, lowest, highest, latestMonth };
  });

  const allMins = stats.filter(s => s.lowest).map(s => s.lowest.val);
  const allMaxs = stats.filter(s => s.highest).map(s => s.highest.val);
  const gMin = allMins.length ? Math.floor(Math.min(...allMins) * 2) / 2 : 3;
  const gMax = allMaxs.length ? Math.ceil(Math.max(...allMaxs) * 2) / 2 : 10;
  const gSpan = Math.max(0.5, gMax - gMin);
  const pct = v => `${Math.max(0, Math.min(100, ((v - gMin) / gSpan) * 100)).toFixed(1)}%`;

  grid.innerHTML = stats.map(c => {
    const rangeHtml = (c.lowest && c.highest && c.mean !== null) ? `
      <div class="home-rate-range">
        <div class="home-rate-range-track">
          <div class="home-rate-range-span" style="left:${pct(c.lowest.val)};right:${(100 - parseFloat(pct(c.highest.val))).toFixed(1)}%;background:${c.color}"></div>
          <div class="home-rate-range-avg" style="left:${pct(c.mean)};border-color:${c.color}" title="Avg ${c.mean.toFixed(2)}%"></div>
        </div>
        <div class="home-rate-range-labels">
          <span>${c.lowest.val.toFixed(2)}%</span>
          <span>Range (${gMin.toFixed(1)}–${gMax.toFixed(1)}%)</span>
          <span>${c.highest.val.toFixed(2)}%</span>
        </div>
      </div>` : '';

    return `
      <a class="home-rate-card" href="/base-rate-spread/${c.slug}/" data-home-cat="${c.key}">
        <div class="home-rate-card-top">
          <div class="home-rate-cat"><span class="home-rate-dot" style="background:${c.color}"></span>${esc(c.label)}</div>
          <span class="home-rate-count">${c.list.length} BFIs</span>
        </div>
        <div class="home-rate-avg">${c.mean !== null ? c.mean.toFixed(2) + '%' : '—'}</div>
        ${rangeHtml}
        <div class="home-rate-meta">
          Avg Applicable Rate${c.latestMonth ? ` · ${esc(fmtDate(c.latestMonth))}` : ''}<br>
          ${c.lowest ? `Lowest: <strong>${c.lowest.val.toFixed(2)}%</strong> (${esc(c.lowest.name)})` : `${c.list.length} active institutions`}
        </div>
      </a>`;
  }).join('');

  grid.querySelectorAll('[data-home-cat]').forEach(card => {
    card.addEventListener('click', e => {
      if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
        e.preventDefault();
        activeSubTab = card.dataset.homeCat;
        navigateTo('base_rate_spread');
      }
    });
  });
}

function renderHomeFeeds() {
  const circList = document.getElementById('homeCircularsList');
  if (circList) {
    const topCircs = (CIRCULARS_DATA || []).slice(0, 3);
    circList.innerHTML = topCircs.length
      ? topCircs.map(c => `
        <a class="home-feed-item" href="/circulars/${esc(c.slug)}/" data-home-cslug="${esc(c.slug)}">
          <div class="home-feed-item-main">
            <div class="home-feed-item-title">${esc(c.title)}</div>
            <div class="home-feed-item-sub">${c.circular_no ? `<span class="home-feed-badge">${esc(c.circular_no)}</span>` : ''}${c.date_nepali ? `<span>${esc(c.date_nepali)}</span>` : ''}</div>
          </div>
          <span class="home-feed-arrow" aria-hidden="true">→</span>
        </a>`).join('')
      : `<div style="padding:20px;font-size:13px;color:var(--slate)">No circulars published yet.</div>`;

    circList.querySelectorAll('[data-home-cslug]').forEach(el => {
      el.addEventListener('click', e => {
        if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
          e.preventDefault();
          navigateTo('circulars', { circularSlug: el.dataset.homeCslug });
        }
      });
    });
  }

  const artList = document.getElementById('homeArticlesList');
  if (artList) {
    const topArts = (ARTICLES_DATA || []).slice(0, 4);
    artList.innerHTML = topArts.length
      ? topArts.map(a => `
        <a class="home-feed-item" href="/articles/${esc(a.slug)}/" data-home-aslug="${esc(a.slug)}">
          <div class="home-feed-item-main">
            <div class="home-feed-item-title">${esc(a.title)}</div>
          </div>
          <div class="home-feed-right">
            ${a.read_time ? `<span class="home-feed-time">${esc(a.read_time)}</span>` : ''}
            <span class="home-feed-arrow" aria-hidden="true">→</span>
          </div>
        </a>`).join('')
      : `<div style="padding:20px;font-size:13px;color:var(--slate)">No articles published yet.</div>`;

    artList.querySelectorAll('[data-home-aslug]').forEach(el => {
      el.addEventListener('click', e => {
        if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
          e.preventDefault();
          navigateTo('articles', { articleSlug: el.dataset.homeAslug });
        }
      });
    });
  }
}

function buildMiniSparkline(values, color = '#3B6FDB', height = 38) {
  const nums = (values || []).filter(v => typeof v === 'number' && !isNaN(v));
  if (nums.length < 2) return '';
  const w = 220;
  const h = height;
  const pad = 4;
  const min = Math.min(...nums);
  const max = Math.max(...nums);
  const span = Math.max(0.001, max - min);
  const pts = nums.map((v, i) => {
    const x = pad + (i / (nums.length - 1)) * (w - pad * 2);
    const y = pad + (1 - (v - min) / span) * (h - pad * 2);
    return [x, y];
  });
  const lineD = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ');
  const areaD = `${lineD} L${pts[pts.length - 1][0].toFixed(1)},${h} L${pts[0][0].toFixed(1)},${h} Z`;
  const last = pts[pts.length - 1];
  const gid = `sp_${Math.random().toString(36).slice(2, 8)}`;
  return `<svg class="home-macro-spark" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true">
    <defs><linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${color}" stop-opacity="0.22"/>
      <stop offset="100%" stop-color="${color}" stop-opacity="0.01"/>
    </linearGradient></defs>
    <path d="${areaD}" fill="url(#${gid})"/>
    <path d="${lineD}" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>
    <circle cx="${last[0].toFixed(1)}" cy="${last[1].toFixed(1)}" r="3.2" fill="${color}"/>
  </svg>`;
}

function buildMiniBars(values, color = '#1B8A6B', height = 34) {
  const nums = (values || []).filter(v => typeof v === 'number' && !isNaN(v));
  if (!nums.length) return '';
  const max = Math.max(...nums.map(Math.abs), 0.001);
  const bars = nums.map((v, idx) => {
    const pct = Math.max(8, Math.round((Math.abs(v) / max) * 100));
    const op = idx === nums.length - 1 ? 1 : 0.45 + (idx / nums.length) * 0.35;
    return `<span class="home-mini-bar" style="height:${pct}%;background:${color};opacity:${op.toFixed(2)}"></span>`;
  }).join('');
  return `<div class="home-mini-bars" style="height:${height}px" aria-hidden="true">${bars}</div>`;
}

function renderHomeMacroHighlights() {
  const grid = document.getElementById('homeMacroGrid');
  if (!grid || !MACRO_DATA || !MACRO_DATA.highlights) return;
  const h = MACRO_DATA.highlights;

  const cpiSeries = (MACRO_DATA.cpi || []).map(r => r.overall);
  const fxSeries = (MACRO_DATA.forex || []).map(r => r.npr_b);
  const ibSeries = (MACRO_DATA.interbank || []).slice(-10).map(r => r.turnover_b);
  const depShare = Math.max(0, Math.min(100, h.top_deposit_share || 0));
  const sdfPct = (h.mo_absorption_b && h.mo_sdf_b)
    ? Math.max(0, Math.min(100, (h.mo_sdf_b / h.mo_absorption_b) * 100))
    : 0;
  const maxCdFlow = Math.max(h.credit_4m_b || 0, h.deposit_4m_b || 0, 1);
  const maxGov = Math.max(h.gov_rev_4m_b || 0, h.gov_exp_4m_b || 0, 1);

  const cards = [
    {
      sec: 'sec-cpi',
      label: 'CPI Inflation',
      val: h.cpi_yoy != null ? `${h.cpi_yoy.toFixed(2)}%` : '—',
      accent: '#C2590A',
      visual: buildMiniSparkline(cpiSeries, '#C2590A', 36),
      desc: `Headline y-o-y inflation (${h.food_cpi_yoy != null ? `Food ${h.food_cpi_yoy.toFixed(2)}%` : 'Food —'} vs ${h.nonfood_cpi_yoy != null ? `Non-Food ${h.nonfood_cpi_yoy.toFixed(2)}%` : 'Non-Food —'}).`
    },
    {
      sec: 'sec-forex',
      label: 'Gross FX Reserves',
      val: h.fx_usd_b != null ? `$${h.fx_usd_b.toFixed(2)}B` : '—',
      accent: '#1B8A6B',
      visual: buildMiniSparkline(fxSeries, '#1B8A6B', 36),
      desc: `NPR ${h.fx_npr_b != null ? h.fx_npr_b.toLocaleString('en-US', { maximumFractionDigits: 0 }) : '—'}B · covers ${h.import_cover_merch != null ? h.import_cover_merch.toFixed(1) : '—'} mo merchandise imports.`
    },
    {
      sec: 'sec-deposits',
      label: 'Deposit Share by Type',
      val: h.top_deposit_share != null ? `${h.top_deposit_share.toFixed(1)}%` : '—',
      accent: '#3B6FDB',
      visual: `<div class="home-share-bar" aria-hidden="true"><span style="width:${depShare.toFixed(1)}%;background:#3B6FDB"></span></div><div class="home-share-legend"><span>${esc(h.top_deposit_label || 'Individuals')} ${depShare.toFixed(1)}%</span><span>Others ${(100 - depShare).toFixed(1)}%</span></div>`,
      desc: `Largest share of NPR ${h.total_deposits_b != null ? h.total_deposits_b.toLocaleString('en-US', { maximumFractionDigits: 0 }) : '—'}B total deposits.`
    },
    {
      sec: 'sec-liquidity',
      label: 'NRB Liquidity Ops',
      val: h.mo_absorption_b != null ? `NPR ${h.mo_absorption_b.toLocaleString('en-US', { maximumFractionDigits: 0 })}B` : '—',
      accent: '#2B5B84',
      visual: `<div class="home-share-bar" aria-hidden="true"><span style="width:${sdfPct.toFixed(1)}%;background:#2B5B84"></span></div><div class="home-share-legend"><span>SDF ${sdfPct.toFixed(0)}%</span><span>Other Instruments ${(100 - sdfPct).toFixed(0)}%</span></div>`,
      desc: `Absorbed in ${h.mo_period || 'latest period'} (${h.mo_sdf_b != null ? `SDF NPR ${h.mo_sdf_b.toLocaleString('en-US', { maximumFractionDigits: 0 })}B` : '—'}).`
    },
    {
      sec: 'sec-interbank',
      label: 'Interbank Turnover',
      val: h.ib_turnover_b != null ? `NPR ${h.ib_turnover_b.toFixed(1)}B` : '—',
      accent: '#7C5CBF',
      visual: buildMiniBars(ibSeries, '#7C5CBF', 34),
      desc: `${h.ib_month || 'Latest month'} volume at ${h.ib_rate != null ? `${h.ib_rate.toFixed(2)}%` : '—'} weighted average rate.`
    },
    {
      sec: 'sec-credit',
      label: 'Credit Growth (4M)',
      val: h.credit_4m_b != null ? `NPR ${h.credit_4m_b.toFixed(1)}B` : '—',
      accent: '#0E7490',
      visual: `<div class="home-compare-bars" aria-hidden="true">
        <div class="home-compare-row"><span>Credit</span><div class="home-compare-track"><span style="width:${((h.credit_4m_b || 0) / maxCdFlow * 100).toFixed(1)}%;background:#0E7490"></span></div></div>
        <div class="home-compare-row"><span>Deposits</span><div class="home-compare-track"><span style="width:${((h.deposit_4m_b || 0) / maxCdFlow * 100).toFixed(1)}%;background:#1B8A6B"></span></div></div>
      </div>`,
      desc: `Private sector credit flow vs NPR ${h.deposit_4m_b != null ? h.deposit_4m_b.toFixed(1) : '—'}B deposit mobilization.`
    },
    {
      sec: 'sec-fiscal',
      label: 'Government Finances (4M)',
      val: h.gov_rev_4m_b != null ? `NPR ${h.gov_rev_4m_b.toFixed(1)}B` : '—',
      accent: '#1B2A4A',
      visual: `<div class="home-compare-bars is-wide-bars" aria-hidden="true">
        <div class="home-compare-row"><span>Revenue</span><div class="home-compare-track"><span style="width:${((h.gov_rev_4m_b || 0) / maxGov * 100).toFixed(1)}%;background:#1B8A6B"></span></div><em>NPR ${(h.gov_rev_4m_b || 0).toFixed(1)}B</em></div>
        <div class="home-compare-row"><span>Expenditure</span><div class="home-compare-track"><span style="width:${((h.gov_exp_4m_b || 0) / maxGov * 100).toFixed(1)}%;background:#C2590A"></span></div><em>NPR ${(h.gov_exp_4m_b || 0).toFixed(1)}B</em></div>
      </div>`,
      desc: `Revenue (${h.gov_rev_yoy != null ? `${h.gov_rev_yoy > 0 ? '+' : ''}${h.gov_rev_yoy}%` : '—'} y-o-y) vs NPR ${h.gov_exp_4m_b != null ? h.gov_exp_4m_b.toFixed(1) : '—'}B expenditure (${h.gov_exp_yoy != null ? `${h.gov_exp_yoy > 0 ? '+' : ''}${h.gov_exp_yoy}%` : '—'} y-o-y).`,
      wide: true
    }
  ];

  grid.innerHTML = cards.map(c => `
    <a class="home-macro-card${c.wide ? ' is-wide' : ''}" href="/macro/#${c.sec}" data-macro-sec="${c.sec}" style="--macro-accent:${c.accent}">
      <div class="${c.wide ? 'home-macro-wide-head' : 'home-macro-card-top'}">
        <div class="home-macro-label-row">
          <span class="home-macro-label">${esc(c.label)}</span>
          <span class="home-macro-go" aria-hidden="true">↗</span>
        </div>
        <div class="home-macro-val">${esc(c.val)}</div>
      </div>
      ${c.visual ? `<div class="home-macro-visual">${c.visual}</div>` : ''}
    </a>`).join('');

  grid.querySelectorAll('[data-macro-sec]').forEach(el => {
    el.addEventListener('click', e => {
      if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
        e.preventDefault();
        navigateTo('macro', { hash: el.dataset.macroSec });
      }
    });
  });
}

function drawMacroLineChart(svgId, labels, seriesList, ySuffix = '') {
  const svg = document.getElementById(svgId);
  if (!svg || !labels.length) return;
  const W = chartWidth(svg);
  const H = 220;
  const padL = 42, padR = 14, padT = 14, padB = 30;
  const pW = Math.max(120, W - padL - padR);
  const pH = H - padT - padB;
  const allVals = seriesList.flatMap(s => s.values.filter(v => v != null));
  if (!allVals.length) return;
  const rawMin = Math.min(...allVals), rawMax = Math.max(...allVals);
  const span = (rawMax - rawMin) || 1;
  const yMin = rawMin < 0 ? rawMin - span * 0.12 : Math.max(0, rawMin - span * 0.12);
  const yMax = rawMax + span * 0.12;
  const x = i => padL + (i / Math.max(1, labels.length - 1)) * pW;
  const y = v => padT + pH - ((v - yMin) / (yMax - yMin)) * pH;

  let out = yGrid(y, yMin, yMax, padL, padL + pW, 4);
  const crossesZero = yMin < 0 && yMax > 0;
  let labelY = H - 8;
  if (crossesZero) {
    const zeroY = y(0);
    out += `<line x1="${padL}" y1="${zeroY.toFixed(1)}" x2="${(padL + pW).toFixed(1)}" y2="${zeroY.toFixed(1)}" stroke="var(--ink)" stroke-width="1.25" opacity="0.6"/>`;
    // Keep x-axis month labels directly along the 0 baseline inside the plot box
    labelY = Math.min(H - 8, zeroY + 13);
  }
  const step = Math.max(1, Math.ceil(labels.length / 6));
  labels.forEach((lbl, i) => {
    if (i % step === 0 || i === labels.length - 1) {
      out += `<text x="${x(i).toFixed(1)}" y="${labelY.toFixed(1)}" text-anchor="${i === 0 ? 'start' : (i === labels.length - 1 ? 'end' : 'middle')}" font-family="IBM Plex Mono, monospace" font-size="10" fill="var(--slate)">${esc(lbl)}</text>`;
    }
  });

  seriesList.forEach(s => {
    const pts = s.values.map((v, i) => (v != null ? [x(i), y(v)] : null)).filter(Boolean);
    if (!pts.length) return;
    if (s.area) {
      const areaD = `M ${pts[0][0].toFixed(1)} ${(padT + pH).toFixed(1)} ` + pts.map(p => `L ${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' ') + ` L ${pts[pts.length - 1][0].toFixed(1)} ${(padT + pH).toFixed(1)} Z`;
      out += `<path d="${areaD}" fill="${s.color}" opacity="0.12"/>`;
    }
    const d = pts.map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' ');
    out += `<path d="${d}" fill="none" stroke="${s.color}" stroke-width="${s.width || 2.2}" stroke-linejoin="round" stroke-linecap="round"/>`;
    const last = pts[pts.length - 1];
    out += `<circle cx="${last[0].toFixed(1)}" cy="${last[1].toFixed(1)}" r="3.5" fill="${s.color}"/>`;
  });

  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  svg.setAttribute('height', H);
  svg.innerHTML = out;
}

function drawMacroHorizontalBars(svgId, items) {
  const svg = document.getElementById(svgId);
  if (!svg || !items.length) return;
  const W = chartWidth(svg);
  const rowH = 26;
  const padL = Math.min(185, Math.max(120, Math.floor(W * 0.36)));
  const padR = 76;
  const padT = 6;
  const H = padT + items.length * rowH + 6;
  const maxPct = Math.max(...items.map(i => i.share_pct || 0), 1);
  const barMaxW = Math.max(80, W - padL - padR);
  let out = '';
  items.forEach((it, idx) => {
    const yy = padT + idx * rowH;
    const bw = Math.max(2, ((it.share_pct || 0) / maxPct) * barMaxW);
    const fill = idx === 0 ? 'var(--cb)' : (idx === 1 ? 'var(--db)' : 'var(--gold)');
    const shortLbl = it.label.length > 24 ? it.label.slice(0, 22) + '…' : it.label;
    out += `<text x="${padL - 8}" y="${yy + 16}" text-anchor="end" font-family="Plus Jakarta Sans, sans-serif" font-size="11.5" fill="var(--ink)">${esc(shortLbl)}</text>`;
    out += `<rect x="${padL}" y="${yy + 6}" width="${barMaxW}" height="13" rx="3" fill="var(--paper-dim)"/>`;
    out += `<rect x="${padL}" y="${yy + 6}" width="${bw.toFixed(1)}" height="13" rx="3" fill="${fill}" opacity="${idx === 0 ? '0.92' : '0.78'}"/>`;
    out += `<text x="${padL + barMaxW + 8}" y="${yy + 16}" font-family="IBM Plex Mono, monospace" font-size="11" font-weight="600" fill="var(--ink)">${(it.share_pct || 0).toFixed(1)}%</text>`;
  });
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  svg.setAttribute('height', H);
  svg.innerHTML = out;
}

function drawMacroGroupedBars(svgId, labels, valsA, valsB, colorA, colorB) {
  const svg = document.getElementById(svgId);
  if (!svg || !labels.length) return;
  const W = chartWidth(svg);
  const H = 220;
  const padL = 46, padR = 14, padT = 14, padB = 34;
  const pW = Math.max(120, W - padL - padR);
  const pH = H - padT - padB;
  const allVals = [...valsA, ...valsB].filter(v => v != null);
  if (!allVals.length) return;
  const yMin = Math.min(0, ...allVals);
  const yMax = Math.max(1, ...allVals) * 1.12;
  const y = v => padT + pH - ((v - yMin) / (yMax - yMin)) * pH;
  const zeroY = y(0);
  const groupW = pW / labels.length;
  const barW = Math.max(3, Math.min(18, groupW * 0.34));
  let out = yGrid(y, yMin, yMax, padL, padL + pW, 4);
  if (yMin < 0) out += `<line x1="${padL}" x2="${padL + pW}" y1="${zeroY.toFixed(1)}" y2="${zeroY.toFixed(1)}" stroke="var(--slate)" stroke-width="1"/>`;

  const step = Math.max(1, Math.ceil(labels.length / 8));
  labels.forEach((lbl, i) => {
    const cx = padL + i * groupW + groupW / 2;
    const va = valsA[i];
    const vb = valsB[i];
    if (va != null) {
      const top = Math.min(y(va), zeroY);
      const h = Math.max(1.5, Math.abs(zeroY - y(va)));
      out += `<rect x="${(cx - barW - 1).toFixed(1)}" y="${top.toFixed(1)}" width="${barW.toFixed(1)}" height="${h.toFixed(1)}" rx="2" fill="${colorA}"/>`;
    }
    if (vb != null) {
      const top = Math.min(y(vb), zeroY);
      const h = Math.max(1.5, Math.abs(zeroY - y(vb)));
      out += `<rect x="${(cx + 1).toFixed(1)}" y="${top.toFixed(1)}" width="${barW.toFixed(1)}" height="${h.toFixed(1)}" rx="2" fill="${colorB}"/>`;
    }
    if (i % step === 0 || i === labels.length - 1) {
      out += `<text x="${cx.toFixed(1)}" y="${H - 10}" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="9.5" fill="var(--slate)">${esc(lbl)}</text>`;
    }
  });
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  svg.setAttribute('height', H);
  svg.innerHTML = out;
}

function setMacroNote(elId, key, fallbackText) {
  const el = document.getElementById(elId);
  if (!el) return;
  const custom = MACRO_NOTES && typeof MACRO_NOTES[key] === 'string' ? MACRO_NOTES[key].trim() : '';
  if (custom) {
    el.innerHTML = custom;
  } else {
    el.textContent = fallbackText || '';
  }
}

function renderMacroDetailPage() {
  if (!MACRO_DATA) return;
  const m = MACRO_DATA;
  const h = m.highlights || {};
  const dateEl = document.getElementById('macroPageDate');
  if (dateEl && m.meta && m.meta.as_of) dateEl.textContent = `as on ${m.meta.as_of}`;

  // 1. CPI Inflation
  if (m.cpi && m.cpi.length) {
    drawMacroLineChart('macroCpiSvg', m.cpi.map(d => d.label), [
      { values: m.cpi.map(d => d.overall), color: 'var(--ink)', width: 2.5 },
      { values: m.cpi.map(d => d.food), color: '#D97706', width: 1.8 },
      { values: m.cpi.map(d => d.nonfood), color: 'var(--cb)', width: 1.8 }
    ]);
    setMacroNote('macroCpiNote', 'cpi', `Headline CPI inflation stands at ${h.cpi_yoy}% y-o-y (Food & Beverage: ${h.food_cpi_yoy}%, Non-Food & Services: ${h.nonfood_cpi_yoy}%).`);
  }

  // 2. Gross FX Reserves
  if (m.forex && m.forex.length) {
    drawMacroLineChart('macroForexDetailSvg', m.forex.map(d => d.label), [
      { values: m.forex.map(d => d.usd_b), color: 'var(--db)', width: 2.5, area: true }
    ]);
    setMacroNote('macroForexNote', 'forex', `Gross foreign exchange reserves reached $${h.fx_usd_b}B (NPR ${h.fx_npr_b != null ? h.fx_npr_b.toLocaleString('en-US') : '—'}B), sufficient for ${h.import_cover_merch} months of merchandise imports (${h.import_cover_ms} months including services).`);
  }

  // 3. Deposit Share by Type
  if (m.deposits_share && m.deposits_share.items) {
    drawMacroHorizontalBars('macroDepositsSvg', m.deposits_share.items.slice(0, 8));
    setMacroNote('macroDepositsNote', 'deposits', `Total deposits reached NPR ${m.deposits_share.total_b.toLocaleString('en-US')}B (${m.deposits_share.period}). ${h.top_deposit_label} represent ${h.top_deposit_share}% of total deposits.`);
  }

  // 4. NRB Liquidity Operations
  if (m.liquidity_ops && m.liquidity_ops.length) {
    drawMacroGroupedBars(
      'macroLiquidityOpsSvg',
      m.liquidity_ops.map(d => d.label),
      m.liquidity_ops.map(d => d.absorption_b),
      m.liquidity_ops.map(d => d.injection_b),
      'var(--cb)', '#D97706'
    );
    setMacroNote('macroLiquidityOpsNote', 'liquidity', `In ${h.mo_period}, NRB absorbed NPR ${h.mo_absorption_b != null ? h.mo_absorption_b.toLocaleString('en-US') : '—'}B in excess liquidity (primarily via Standing Deposit Facility: NPR ${h.mo_sdf_b != null ? h.mo_sdf_b.toLocaleString('en-US') : '—'}B).`);
  }

  // 5. Interbank Turnover
  if (m.interbank && m.interbank.length) {
    const ibShow = m.interbank.slice(0, 6);
    drawMacroGroupedBars(
      'macroInterbankSvg',
      ibShow.map(d => d.label),
      ibShow.map(d => d.amt_prev_b),
      ibShow.map(d => d.amt_curr_b),
      'var(--line)', 'var(--db)'
    );
    setMacroNote('macroInterbankNote', 'interbank', `Latest reported (${h.ib_month}) overall interbank turnover was NPR ${h.ib_turnover_b}B at a weighted average rate of ${h.ib_rate}%.`);
  }

  // 6. Monthly Credit & Deposit Flows
  if (m.credit_flows && m.credit_flows.length) {
    drawMacroGroupedBars(
      'macroCreditSvg',
      m.credit_flows.map(d => d.label),
      m.credit_flows.map(d => d.deposit_flow_b),
      m.credit_flows.map(d => d.credit_flow_b),
      'var(--db)', 'var(--cb)'
    );
    setMacroNote('macroCreditNote', 'credit', `Over the first 4 months of FY 2083/84, cumulative private sector credit increased by NPR ${h.credit_4m_b}B against NPR ${h.deposit_4m_b}B in deposit mobilization.`);
  }

  // 7. Government Finances
  if (m.gov_finances && m.gov_finances.summary) {
    const s = m.gov_finances.summary;
    const sumEl = document.getElementById('macroGovSummary');
    if (sumEl) {
      const bal = ((s.rev_curr_4m_b || 0) - (s.exp_curr_4m_b || 0)).toFixed(2);
      sumEl.innerHTML = `
        <div class="macro-gov-kpi"><div class="macro-gov-kpi-label">4M Revenue</div><div class="macro-gov-kpi-val">NPR ${s.rev_curr_4m_b.toFixed(1)}B</div><div class="macro-gov-kpi-sub">vs ${s.rev_prev_4m_b.toFixed(1)}B last yr (${h.gov_rev_yoy > 0 ? '+' : ''}${h.gov_rev_yoy}%)</div></div>
        <div class="macro-gov-kpi"><div class="macro-gov-kpi-label">4M Expenditure</div><div class="macro-gov-kpi-val">NPR ${s.exp_curr_4m_b.toFixed(1)}B</div><div class="macro-gov-kpi-sub">vs ${s.exp_prev_4m_b.toFixed(1)}B last yr (${h.gov_exp_yoy > 0 ? '+' : ''}${h.gov_exp_yoy}%)</div></div>
        <div class="macro-gov-kpi"><div class="macro-gov-kpi-label">4M Revenue − Exp.</div><div class="macro-gov-kpi-val">NPR ${bal}B</div><div class="macro-gov-kpi-sub">Banking transaction basis</div></div>`;
    }
    const fm = m.gov_finances.monthly || [];
    if (fm.length) {
      drawMacroGroupedBars('macroGovSvg', fm.map(d => d.label), fm.map(d => d.revenue_b), fm.map(d => d.expenditure_b), 'var(--db)', 'var(--up)');
    }
    setMacroNote('macroGovNote', 'fiscal', `Source: ${m.meta.period_note} (${m.meta.source_file}). Monthly figures reflect FCGO / NRB cash basis flows.`);
  }
}

let _homeRevealObserver = null;
function initHomeScrollReveal() {
  const targets = document.querySelectorAll('#pageDashboard .home-block, #pageDashboard .home-feed-split');
  if (!targets.length) return;
  if (_homeRevealObserver) {
    _homeRevealObserver.disconnect();
  }
  if (typeof IntersectionObserver === 'undefined' || (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches)) {
    targets.forEach(el => {
      el.classList.remove('home-reveal');
      el.classList.add('is-visible');
    });
    return;
  }
  targets.forEach(el => el.classList.add('home-reveal'));
  _homeRevealObserver = new IntersectionObserver((entries, obs) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        obs.unobserve(entry.target);
      }
    });
  }, { threshold: 0.08, rootMargin: '0px 0px -24px 0px' });
  targets.forEach(el => _homeRevealObserver.observe(el));
}

function renderHomePage() {
  renderHomeNrbDaily();
  renderHomeMacroHighlights();
  renderHomeRatesSnapshot();
  renderHomeFeeds();
  initHomeScrollReveal();
}

/* ---- Base rate analytics on Base Rate page ---- */
function syncBRDevPills(devCat) {
  document.querySelectorAll('[data-brdevcat]').forEach(b => {
    b.className = 'dash-cat-pill' + (b.dataset.brdevcat === devCat ? ' active-' + devCat : '');
  });
}

function renderBaseRateAnalytics() {
  if (!DATA) return;
  renderBeeswarm('brBeeswarmChart', null, ['commercial_banks', 'development_banks', 'finance_companies'], { compact: true });
  syncBRDevPills(currentBRDevCat);
  renderBRIconDeviationChart(currentBRDevCat);
  renderTrend('brTrendChart', 'brTrendSub');
}

/* ---- Base rate trend: category averages over time ---- */
function renderTrend(svgId = 'trendChart', subId = 'trendSub') {
  const svg = document.getElementById(svgId);
  if (!svg) return;
  const cats = ['commercial_banks', 'development_banks', 'finance_companies'];
  const DASHES = { commercial_banks: '', development_banks: '', finance_companies: '' };

  const byCat = {}, dateSet = new Set();
  cats.forEach(cat => {
    const m = {};
    (DATA[cat] || []).filter(inst => !inst.excludeFromAvg && !inst.problematic).forEach(inst => (inst.history || []).forEach(h => { (m[h.date] = m[h.date] || []).push(h.rate); }));
    byCat[cat] = m;
    Object.keys(m).forEach(d => dateSet.add(d));
  });
  const dates = [...dateSet].sort().slice(-12);
  if (!dates.length) return;

  const series = cats.map(cat => ({
    cat,
    total: (DATA[cat] || []).filter(i => !i.inactive).length,
    cnt: dates.map(d => (byCat[cat][d] || []).length),
    vals: dates.map(d => {
      const arr = byCat[cat][d];
      return arr && arr.length ? arr.reduce((s, v) => s + v, 0) / arr.length : null;
    })
  }));

  const lastIdx = dates.length - 1;
  const anyPartial = series.some(s => s.vals[lastIdx] != null && s.cnt[lastIdx] < s.total);
  const subEl = subId ? document.getElementById(subId) : null;
  if (subEl) {
    subEl.textContent =
      `Category averages · ${fmtDateShort(dates[0])} – ${fmtDateShort(dates[lastIdx])}` +
      (anyPartial ? ' · latest month provisional' : '');
  }

  const W = chartWidth(svg);
  const H = 300, padL = 40, padR = 44, padT = 14, padB = 34;
  const plotW = W - padL - padR, plotH = H - padT - padB;

  const allVals = series.flatMap(s => s.vals.filter(v => v != null));
  let min = Math.min(...allVals), max = Math.max(...allVals);
  const span = (max - min) || 1;
  min -= span * 0.1; max += span * 0.1;

  const x = i => padL + (dates.length === 1 ? plotW / 2 : (i / (dates.length - 1)) * plotW);
  const y = v => padT + (1 - (v - min) / (max - min)) * plotH;

  const grid = yGrid(y, min, max, padL, W - padR);
  const xLabels = xDateLabels(dates, x, H - 8);

  let lines = '';
  series.forEach(s => {
    const provisional = s.vals[lastIdx] != null && s.cnt[lastIdx] < s.total;
    const stopAt = provisional ? lastIdx - 1 : lastIdx;
    let d = '', pen = false;
    for (let i = 0; i <= stopAt; i++) {
      const v = s.vals[i];
      if (v == null) { pen = false; continue; }
      d += `${pen ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`;
      pen = true;
    }
    lines += `<path d="${d}" fill="none" stroke="${CAT_COLORS[s.cat]}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"${DASHES[s.cat] ? ` stroke-dasharray="${DASHES[s.cat]}"` : ''}/>`;

    if (provisional) {
      let pi = lastIdx - 1;
      while (pi >= 0 && s.vals[pi] == null) pi--;
      if (pi >= 0) {
        lines += `<path d="M${x(pi).toFixed(1)},${y(s.vals[pi]).toFixed(1)} L${x(lastIdx).toFixed(1)},${y(s.vals[lastIdx]).toFixed(1)}" fill="none" stroke="${CAT_COLORS[s.cat]}" stroke-width="2" stroke-opacity="0.45" stroke-dasharray="3,4" stroke-linecap="round"/>`;
      }
      lines += `<circle cx="${x(lastIdx).toFixed(1)}" cy="${y(s.vals[lastIdx]).toFixed(1)}" r="3.5" fill="#fff" stroke="${CAT_COLORS[s.cat]}" stroke-width="2"/>`;
    }
  });

  // Latest value label at the right end of each line
  const ends = series.map(s => {
    for (let i = s.vals.length - 1; i >= 0; i--) if (s.vals[i] != null) return { v: s.vals[i], i, color: CAT_COLORS[s.cat] };
    return null;
  }).filter(Boolean);
  ends.forEach(e => e.ly = y(e.v));
  spreadEndLabels(ends);
  const endLabels = ends.map(e =>
    `<text x="${(x(e.i) + 6).toFixed(1)}" y="${(e.ly + 3.5).toFixed(1)}" font-family="IBM Plex Mono, monospace" font-size="10.5" font-weight="700" fill="${e.color}">${e.v.toFixed(2)}</text>`
  ).join('');

  // Hover strips: one per date, tooltip shows all category averages
  let hovers = '';
  const halfW = dates.length === 1 ? plotW / 2 : plotW / (dates.length - 1) / 2;
  dates.forEach((d, i) => {
    const x0 = Math.max(padL, x(i) - halfW);
    const x1 = Math.min(padL + plotW, x(i) + halfW);
    hovers += `<rect class="tr-hover" data-idx="${i}" x="${x0.toFixed(1)}" y="${padT}" width="${(x1 - x0).toFixed(1)}" height="${plotH}" fill="transparent"/>`;
  });

  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  svg.setAttribute('height', H);
  svg.innerHTML = grid + lines + xLabels + endLabels + hovers;

  const SHORT = { commercial_banks: 'CB', development_banks: 'DB', finance_companies: 'FC' };
  attachTip(svg, '.tr-hover', 'trendTip', el => {
    const i = parseInt(el.dataset.idx);
    const rows = series.map(s => s.vals[i] == null ? '' :
      `<span style="color:${CAT_COLORS[s.cat]}">●</span> ${SHORT[s.cat]} ${s.vals[i].toFixed(2)}%` +
      (s.cnt[i] < s.total ? ` <span style="opacity:0.65">(${s.cnt[i]}/${s.total} reported)</span>` : '')).filter(Boolean).join('<br>');
    return `<b>${fmtDate(dates[i])}</b><br>${rows}`;
  });
}

/* ---- Home Scrollytelling: KPIs, 5 Macro Charts & Scroll Observer ---- */
function macroPillHTML(k, v) {
  return `<div class="macro-stat-pill"><span class="msp-k">${k}</span><span class="msp-v">${v}</span></div>`;
}

function animateSvgLines(svg) {
  if (!svg) return;
  svg.querySelectorAll('path.macro-anim-line').forEach(p => {
    try {
      const len = Math.ceil(p.getTotalLength() || 400);
      p.style.strokeDasharray = `${len}`;
      p.style.strokeDashoffset = `${len}`;
    } catch (e) { /* ignore */ }
  });
}

function renderHomeKPIs(macro) {
  const h = macro.hero || {};
  const meta = macro.meta || {};
  const asofEl = document.getElementById('macroAsOf');
  if (asofEl && meta.as_of) {
    asofEl.innerHTML = `<span class="asof-dot"></span>NRB ${meta.as_of} · ${meta.period_note || 'Macro Data'}`;
  }

  const setText = (id, html) => {
    const el = document.getElementById(id);
    if (el) el.innerHTML = html;
  };

  setText('hkpiPolicy', h.policy_rate != null ? `${h.policy_rate.toFixed(2)}%` : '—');
  setText('hkpiPolicyMeta', `Floor ${h.floor_rate?.toFixed(2) ?? '—'}% · Ceiling ${h.bank_rate?.toFixed(2) ?? '—'}% · Interbank ${h.interbank_rate?.toFixed(2) ?? '—'}%`);

  setText('hkpiCpi', h.cpi_yoy != null ? `${h.cpi_yoy.toFixed(2)}%` : '—');
  setText('hkpiCpiMeta', `Food ${h.food_cpi_yoy?.toFixed(2) ?? '—'}% · Non-Food ${h.nonfood_cpi_yoy?.toFixed(2) ?? '—'}%`);

  setText('hkpiRetail', `${h.cb_deposit_rate?.toFixed(2) ?? '—'}% / ${h.cb_lending_rate?.toFixed(2) ?? '—'}%`);
  const realClr = (h.real_deposit_rate || 0) < 0 ? 'var(--up)' : 'var(--down)';
  setText('hkpiRetailMeta', `Real deposit return: <strong style="color:${realClr}">${h.real_deposit_rate != null ? h.real_deposit_rate.toFixed(2) + '%' : '—'}</strong> vs CPI`);

  setText('hkpiForex', h.forex_usd_b != null ? `$${h.forex_usd_b.toFixed(2)}B` : '—');
  setText('hkpiForexMeta', `${h.import_cover_months?.toFixed(1) ?? '—'} mo import cover · Remit +${h.remit_yoy_pct?.toFixed(1) ?? '—'}%`);

  // Segment callout pills
  setText('macroStatsCorridor',
    macroPillHTML('Policy Rate', `${h.policy_rate?.toFixed(2) ?? '—'}%`) +
    macroPillHTML('Interbank', `${h.interbank_rate?.toFixed(2) ?? '—'}%`) +
    macroPillHTML('91d T-Bill', `${h.tbill_91d?.toFixed(2) ?? '—'}%`));

  setText('macroStatsInflation',
    macroPillHTML('Headline CPI', `${h.cpi_yoy?.toFixed(2) ?? '—'}%`) +
    macroPillHTML('Food CPI', `${h.food_cpi_yoy?.toFixed(2) ?? '—'}%`) +
    macroPillHTML('Real Return', `${h.real_deposit_rate?.toFixed(2) ?? '—'}%`));

  const absT = h.mo_absorption_q1_b != null ? (h.mo_absorption_q1_b / 1000).toFixed(2) : '—';
  setText('macroStatsLiquidity',
    macroPillHTML('Deposit Flow', `+Rs ${h.deposit_latest_flow_b?.toFixed(1) ?? '—'}B`) +
    macroPillHTML('Credit Flow', `+Rs ${h.credit_latest_flow_b?.toFixed(1) ?? '—'}B`) +
    macroPillHTML('Q1 Absorbed', `Rs ${absT}T`));

  setText('macroStatsForex',
    macroPillHTML('Reserves (NPR)', `Rs ${h.forex_npr_b?.toFixed(0) ?? '—'}B`) +
    macroPillHTML('Q1 Remittance', `Rs ${h.remit_q1_b?.toFixed(1) ?? '—'}B`) +
    macroPillHTML('Import Cover', `${h.import_cover_months?.toFixed(1) ?? '—'} mo`));

  const digital = macro.digital_payments || [];
  const qr = digital.find(d => d.label === 'QR Payments');
  const mob = digital.find(d => d.label === 'Mobile Banking');
  const rtgs = digital.find(d => d.label === 'RTGS (Wholesale)');
  setText('macroStatsDigital',
    macroPillHTML('QR Volume', `${qr ? qr.tx_millions.toFixed(1) : '—'}M tx`) +
    macroPillHTML('Mobile Banking', `Rs ${mob ? mob.amount_b.toFixed(1) : '—'}B`) +
    macroPillHTML('Wholesale RTGS', `Rs ${rtgs ? (rtgs.amount_b / 1000).toFixed(2) : '—'}T`));
}

function renderMacroMultiLine(svgId, rows, seriesSpecs, opts = {}) {
  const svg = document.getElementById(svgId);
  if (!svg || !rows || !rows.length) return;

  const W = chartWidth(svg);
  const H = 290, padL = 38, padR = 46, padT = 16, padB = 30;
  const plotW = Math.max(120, W - padL - padR);
  const plotH = H - padT - padB;

  const allVals = [];
  rows.forEach(r => seriesSpecs.forEach(s => {
    if (r[s.key] != null && !isNaN(r[s.key])) allVals.push(r[s.key]);
  }));
  if (!allVals.length) return;

  let min = Math.min(...allVals), max = Math.max(...allVals);
  const span = (max - min) || 1;
  min -= span * 0.12;
  max += span * 0.12;

  const x = i => padL + (rows.length === 1 ? plotW / 2 : (i / (rows.length - 1)) * plotW);
  const y = v => padT + (1 - (v - min) / (max - min)) * plotH;

  let content = yGrid(y, min, max, padL, padL + plotW);

  // Shaded corridor band if requested
  if (opts.bandKeys && opts.bandKeys.length === 2) {
    const [uKey, lKey] = opts.bandKeys;
    const upperPts = rows.map((r, i) => [x(i), y(r[uKey])]);
    const lowerPts = rows.map((r, i) => [x(i), y(r[lKey])]).reverse();
    const bandPath = upperPts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ') +
      ' ' + lowerPts.map(p => `L${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ') + ' Z';
    content += `<path d="${bandPath}" fill="#C9A961" fill-opacity="0.10"/>`;
  }

  // Lines
  seriesSpecs.forEach(s => {
    let d = '', pen = false;
    rows.forEach((r, i) => {
      const v = r[s.key];
      if (v == null || isNaN(v)) { pen = false; return; }
      d += `${pen ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`;
      pen = true;
    });
    if (!d) return;
    if (s.dashed) {
      content += `<path d="${d}" fill="none" stroke="${s.color}" stroke-width="${s.width || 2}" stroke-dasharray="5,4" stroke-linecap="round"/>`;
    } else {
      content += `<path class="macro-anim-line" d="${d}" fill="none" stroke="${s.color}" stroke-width="${s.width || 2.1}" stroke-linejoin="round" stroke-linecap="round"/>`;
    }
  });

  // Thinned X-axis labels
  const step = Math.max(1, Math.ceil(rows.length / 5));
  rows.forEach((r, i) => {
    if (i % step === 0 || i === rows.length - 1) {
      content += `<text x="${x(i).toFixed(1)}" y="${H - 8}" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="10" fill="var(--slate)">${r.label}</text>`;
    }
  });

  // Right-edge labels
  const ends = seriesSpecs.map(s => {
    for (let i = rows.length - 1; i >= 0; i--) {
      if (rows[i][s.key] != null) return { v: rows[i][s.key], i, color: s.color };
    }
    return null;
  }).filter(Boolean);
  ends.forEach(e => { e.ly = y(e.v); });
  spreadEndLabels(ends);
  ends.forEach(e => {
    content += `<text x="${(x(e.i) + 6).toFixed(1)}" y="${(e.ly + 3.5).toFixed(1)}" font-family="IBM Plex Mono, monospace" font-size="10.5" font-weight="700" fill="${e.color}">${e.v.toFixed(2)}</text>`;
  });

  // Hover crosshair line + invisible slice strips
  content += `<line class="m-ch" x1="0" y1="${padT}" x2="0" y2="${padT + plotH}" stroke="var(--slate)" stroke-width="1" stroke-dasharray="3,3" style="display:none"/>`;
  const halfW = rows.length === 1 ? plotW / 2 : plotW / (rows.length - 1) / 2;
  rows.forEach((r, i) => {
    const x0 = Math.max(padL, x(i) - halfW);
    const x1 = Math.min(padL + plotW, x(i) + halfW);
    content += `<rect class="m-hover" data-idx="${i}" x="${x0.toFixed(1)}" y="${padT}" width="${(x1 - x0).toFixed(1)}" height="${plotH}" fill="transparent" style="cursor:crosshair"/>`;
  });

  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  svg.setAttribute('height', H);
  svg.innerHTML = content;
  animateSvgLines(svg);

  const chLine = svg.querySelector('.m-ch');
  svg.querySelectorAll('.m-hover').forEach(el => {
    el.addEventListener('mouseenter', () => {
      if (!chLine) return;
      const idx = parseInt(el.dataset.idx, 10);
      chLine.setAttribute('x1', x(idx).toFixed(1));
      chLine.setAttribute('x2', x(idx).toFixed(1));
      chLine.style.display = 'block';
    });
  });
  svg.addEventListener('mouseleave', () => { if (chLine) chLine.style.display = 'none'; });

  attachTip(svg, '.m-hover', 'macroTip', el => {
    const r = rows[parseInt(el.dataset.idx, 10)];
    const linesHtml = seriesSpecs.map(s => r[s.key] == null ? '' :
      `<span style="color:${s.color}">●</span> ${s.label}: <b>${r[s.key].toFixed(2)}%</b>`).filter(Boolean).join('<br>');
    return `<b>${r.full_label}</b><br>${linesHtml}`;
  });
}

function renderMacroCorridor(macro) {
  const rows = macro.corridor || [];
  if (!rows.length) return;
  const sub = document.getElementById('macroCorridorSub');
  if (sub) sub.textContent = `${rows[0].full_label} – ${rows[rows.length - 1].full_label} (%)`;
  renderMacroMultiLine('macroCorridorSvg', rows, [
    { key: 'upper', label: 'Bank Rate', color: '#B8533E', width: 2 },
    { key: 'policy', label: 'Policy Rate', color: '#C9A961', dashed: true, width: 2.2 },
    { key: 'lower', label: 'Floor (SDF)', color: '#4A7C59', width: 2 },
    { key: 'interbank', label: 'CB Interbank', color: '#3B6FDB', width: 2.2 },
    { key: 'tbill91', label: '91d T-Bill', color: '#7C3AED', width: 2 },
  ], { bandKeys: ['upper', 'lower'] });
}

function renderMacroInflation(macro) {
  const rows = macro.inflation_rates || [];
  if (!rows.length) return;
  const sub = document.getElementById('macroInflationSub');
  if (sub) sub.textContent = `${rows[0].full_label} – ${rows[rows.length - 1].full_label} (%)`;
  renderMacroMultiLine('macroInflationSvg', rows, [
    { key: 'cpi_yoy', label: 'Headline CPI', color: '#B8533E', width: 2.3 },
    { key: 'food_yoy', label: 'Food CPI', color: '#D97706', dashed: true, width: 1.8 },
    { key: 'cb_lending', label: 'CB Lending', color: '#3B6FDB', width: 2 },
    { key: 'cb_deposit', label: 'CB Deposit', color: '#4A7C59', width: 2.2 },
  ]);
}

function renderMacroLiquidity(macro) {
  const svg = document.getElementById('macroLiquiditySvg');
  const rows = macro.liquidity_credit || [];
  if (!svg || !rows.length) return;

  const sub = document.getElementById('macroLiquiditySub');
  if (sub) sub.textContent = `${rows[0].full_label} – ${rows[rows.length - 1].full_label} (Rs. Billion)`;

  const W = chartWidth(svg);
  const H = 290, padL = 44, padR = 14, padT = 16, padB = 30;
  const plotW = Math.max(120, W - padL - padR);
  const plotH = H - padT - padB;

  const allVals = rows.flatMap(r => [r.deposit_flow_b, r.credit_flow_b, 0]);
  let min = Math.min(...allVals), max = Math.max(...allVals);
  const span = (max - min) || 10;
  min = Math.min(0, min - span * 0.08);
  max += span * 0.1;

  const y = v => padT + (1 - (v - min) / (max - min)) * plotH;
  const yZero = y(0);

  let content = yGrid(y, min, max, padL, padL + plotW);
  content += `<line x1="${padL}" y1="${yZero.toFixed(1)}" x2="${padL + plotW}" y2="${yZero.toFixed(1)}" stroke="var(--ink)" stroke-width="1.2" opacity="0.35"/>`;

  const groupW = plotW / rows.length;
  const barW = Math.max(4, Math.min(14, groupW * 0.34));
  const gap = Math.max(1.5, barW * 0.22);

  rows.forEach((r, i) => {
    const cx = padL + (i + 0.5) * groupW;
    const drawBar = (val, bx, color, delay) => {
      const yV = y(val);
      const topY = Math.min(yV, yZero);
      const h = Math.max(2, Math.abs(yZero - yV));
      return `<rect class="macro-anim-bar bar-v" x="${bx.toFixed(1)}" y="${topY.toFixed(1)}" width="${barW.toFixed(1)}" height="${h.toFixed(1)}" rx="2" fill="${color}" style="transform-origin: center ${yZero.toFixed(1)}px; transition-delay: ${delay}ms"/>`;
    };
    content += drawBar(r.deposit_flow_b, cx - barW - gap / 2, '#3B6FDB', i * 30);
    content += drawBar(r.credit_flow_b, cx + gap / 2, '#C9A961', i * 30 + 35);
  });

  const step = Math.max(1, Math.ceil(rows.length / 5));
  rows.forEach((r, i) => {
    if (i % step === 0 || i === rows.length - 1) {
      const cx = padL + (i + 0.5) * groupW;
      content += `<text x="${cx.toFixed(1)}" y="${H - 8}" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="10" fill="var(--slate)">${r.label}</text>`;
    }
  });

  rows.forEach((r, i) => {
    const x0 = padL + i * groupW;
    content += `<rect class="mliq-hover" data-idx="${i}" x="${x0.toFixed(1)}" y="${padT}" width="${groupW.toFixed(1)}" height="${plotH}" fill="transparent" style="cursor:pointer"/>`;
  });

  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  svg.setAttribute('height', H);
  svg.innerHTML = content;

  attachTip(svg, '.mliq-hover', 'macroTip', el => {
    const r = rows[parseInt(el.dataset.idx, 10)];
    return `<b>${r.full_label}</b><br>` +
      `<span style="color:#3B6FDB">●</span> Deposits: <b>${r.deposit_flow_b >= 0 ? '+' : ''}Rs ${r.deposit_flow_b.toFixed(1)}B</b><br>` +
      `<span style="color:#C9A961">●</span> Private Credit: <b>${r.credit_flow_b >= 0 ? '+' : ''}Rs ${r.credit_flow_b.toFixed(1)}B</b><br>` +
      `<span style="opacity:0.75">Remittances: Rs ${r.remittance_b.toFixed(1)}B</span>`;
  });
}

function renderMacroForex(macro) {
  const svg = document.getElementById('macroForexSvg');
  const rows = macro.forex_remit || [];
  if (!svg || !rows.length) return;

  const sub = document.getElementById('macroForexSub');
  if (sub) sub.textContent = `${rows[0].full_label} – ${rows[rows.length - 1].full_label}`;

  const W = chartWidth(svg);
  const H = 290, padL = 42, padR = 52, padT = 18, padB = 30;
  const plotW = Math.max(120, W - padL - padR);
  const plotH = H - padT - padB;

  const fxVals = rows.map(r => r.forex_usd_b);
  let min = Math.min(...fxVals), max = Math.max(...fxVals);
  const span = (max - min) || 2;
  min = Math.max(0, min - span * 0.2);
  max += span * 0.15;

  const covVals = rows.map(r => r.import_cover_gs);
  let cMin = Math.min(...covVals) - 2, cMax = Math.max(...covVals) + 2;

  const x = i => padL + (rows.length === 1 ? plotW / 2 : (i / (rows.length - 1)) * plotW);
  const y = v => padT + (1 - (v - min) / (max - min)) * plotH;
  const yCov = v => padT + (1 - (v - cMin) / (cMax - cMin)) * plotH;

  let content = `
    <defs>
      <linearGradient id="fxAreaGrad" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#4A7C59" stop-opacity="0.24"/>
        <stop offset="100%" stop-color="#4A7C59" stop-opacity="0.01"/>
      </linearGradient>
    </defs>`;
  content += yGrid(y, min, max, padL, padL + plotW);

  const linePts = rows.map((r, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(r.forex_usd_b).toFixed(1)}`).join(' ');
  const areaPath = `${linePts} L${x(rows.length - 1).toFixed(1)},${(padT + plotH).toFixed(1)} L${x(0).toFixed(1)},${(padT + plotH).toFixed(1)} Z`;
  const covPts = rows.map((r, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${yCov(r.import_cover_gs).toFixed(1)}`).join(' ');

  content += `<path d="${areaPath}" fill="url(#fxAreaGrad)"/>`;
  content += `<path class="macro-anim-line" d="${linePts}" fill="none" stroke="#4A7C59" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/>`;
  content += `<path d="${covPts}" fill="none" stroke="#C9A961" stroke-width="2" stroke-dasharray="5,4" stroke-linecap="round"/>`;

  const last = rows[rows.length - 1];
  const ends = [
    { v: last.forex_usd_b, txt: `$${last.forex_usd_b.toFixed(1)}B`, color: '#4A7C59', ly: y(last.forex_usd_b) },
    { v: last.import_cover_gs, txt: `${last.import_cover_gs.toFixed(1)}m`, color: '#C9A961', ly: yCov(last.import_cover_gs) },
  ];
  spreadEndLabels(ends);
  ends.forEach(e => {
    content += `<text x="${(x(rows.length - 1) + 6).toFixed(1)}" y="${(e.ly + 3.5).toFixed(1)}" font-family="IBM Plex Mono, monospace" font-size="10.5" font-weight="700" fill="${e.color}">${e.txt}</text>`;
  });

  const step = Math.max(1, Math.ceil(rows.length / 5));
  rows.forEach((r, i) => {
    if (i % step === 0 || i === rows.length - 1) {
      content += `<text x="${x(i).toFixed(1)}" y="${H - 8}" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="10" fill="var(--slate)">${r.label}</text>`;
    }
  });

  const halfW = rows.length === 1 ? plotW / 2 : plotW / (rows.length - 1) / 2;
  rows.forEach((r, i) => {
    const x0 = Math.max(padL, x(i) - halfW);
    const x1 = Math.min(padL + plotW, x(i) + halfW);
    content += `<rect class="mfx-hover" data-idx="${i}" x="${x0.toFixed(1)}" y="${padT}" width="${(x1 - x0).toFixed(1)}" height="${plotH}" fill="transparent" style="cursor:crosshair"/>`;
  });

  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  svg.setAttribute('height', H);
  svg.innerHTML = content;
  animateSvgLines(svg);

  attachTip(svg, '.mfx-hover', 'macroTip', el => {
    const r = rows[parseInt(el.dataset.idx, 10)];
    return `<b>${r.full_label}</b><br>` +
      `<span style="color:#4A7C59">●</span> Reserves: <b>$${r.forex_usd_b.toFixed(2)}B</b> (Rs ${r.forex_npr_b.toFixed(0)}B)<br>` +
      `<span style="color:#C9A961">●</span> Import Cover: <b>${r.import_cover_gs.toFixed(1)} months</b><br>` +
      (r.remit_yoy_pct != null ? `Remittance YoY: <b>+${r.remit_yoy_pct.toFixed(1)}%</b>` : '');
  });
}

function renderMacroDigital(macro) {
  const svg = document.getElementById('macroDigitalSvg');
  const allChannels = (macro.digital_payments || []).filter(c => !c.label.includes('RTGS'));
  if (!svg || !allChannels.length) return;

  const isTx = activeMacroDigitalMode === 'tx';
  const rows = [...allChannels].sort((a, b) => (isTx ? b.tx_millions - a.tx_millions : b.amount_b - a.amount_b));
  const sub = document.getElementById('macroDigitalSub');
  if (sub) sub.textContent = `${macro.meta?.as_of || 'Latest month'} retail channels · ${isTx ? 'Transactions (Millions)' : 'Value (Rs. Billion)'} vs 1Y ago`;

  const W = chartWidth(svg);
  const isMobile = W < 440;
  const padL = isMobile ? 115 : 145;
  const padR = isMobile ? 86 : 108;
  const padT = 8, padB = 8;
  const rowH = 33, barH = 16;
  const plotW = Math.max(80, W - padL - padR);
  const H = padT + rows.length * rowH + padB;

  const maxV = Math.max(...rows.map(r => isTx ? r.tx_millions : r.amount_b), 1);
  let content = '';

  rows.forEach((r, i) => {
    const val = isTx ? r.tx_millions : r.amount_b;
    const yoy = isTx ? r.tx_yoy_pct : r.amount_yoy_pct;
    const w = Math.max(4, (val / maxV) * plotW);
    const yTop = padT + i * rowH + (rowH - barH) / 2;
    const yText = yTop + barH / 2 + 4;
    const isCash = r.label.includes('ATM') || r.label.includes('Cheque');
    const barClr = isCash ? '#64748B' : '#3B6FDB';
    const valTxt = isTx ? `${val.toFixed(1)}M` : `Rs ${val.toFixed(1)}B`;
    const yoyTxt = yoy != null ? `${yoy >= 0 ? '+' : ''}${yoy.toFixed(0)}%` : '';
    const yoyClr = yoy == null ? 'var(--slate)' : (yoy >= 0 ? '#4A7C59' : '#B8533E');

    content += `<text x="${padL - 10}" y="${yText}" text-anchor="end" font-size="${isMobile ? '10.5' : '11.5'}" font-weight="600" fill="var(--ink)">${r.label}</text>`;
    content += `<rect x="${padL}" y="${yTop.toFixed(1)}" width="${plotW}" height="${barH}" rx="4" fill="var(--line)" fill-opacity="0.28"/>`;
    content += `<rect class="macro-anim-bar bar-h mdig-bar" data-idx="${i}" x="${padL}" y="${yTop.toFixed(1)}" width="${w.toFixed(1)}" height="${barH}" rx="4" fill="${barClr}" style="transform-origin: ${padL}px center; transition-delay: ${i * 45}ms; cursor:pointer"/>`;
    content += `<text x="${(padL + w + 7).toFixed(1)}" y="${yText}" font-family="IBM Plex Mono, monospace" font-size="10.5" font-weight="700" fill="var(--ink)">${valTxt}</text>`;
    if (yoyTxt) {
      content += `<text x="${(W - 4).toFixed(1)}" y="${yText}" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="10" font-weight="700" fill="${yoyClr}">${yoyTxt}</text>`;
    }
  });

  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  svg.setAttribute('height', H);
  svg.innerHTML = content;

  attachTip(svg, '.mdig-bar', 'macroTip', el => {
    const r = rows[parseInt(el.dataset.idx, 10)];
    return `<b>${r.label}</b><br>` +
      `Value: <b>Rs ${r.amount_b.toFixed(1)}B</b> (1Y ago: Rs ${r.amount_prev_b.toFixed(1)}B)<br>` +
      `Transactions: <b>${r.tx_millions.toFixed(2)}M</b> (1Y ago: ${r.tx_prev_millions.toFixed(2)}M)`;
  });
}

let _homeScrollObserver = null;
function initHomeScrollObserver() {
  const sections = Array.from(document.querySelectorAll('#pageDashboard .reveal-section'));
  if (!sections.length) return;

  const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduced || !('IntersectionObserver' in window)) {
    sections.forEach(s => s.classList.add('is-visible'));
    return;
  }

  if (_homeScrollObserver) _homeScrollObserver.disconnect();
  _homeScrollObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        _homeScrollObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.14, rootMargin: '0px 0px -30px 0px' });

  sections.forEach(s => {
    const rect = s.getBoundingClientRect();
    if (rect.top < window.innerHeight * 0.92) {
      s.classList.add('is-visible');
    } else {
      _homeScrollObserver.observe(s);
    }
  });
}

function syncBeeswarmPills(selector = '[data-bscat]', catsList = activeBeeswarmCats) {
  const isAll = catsList.length === 3;
  document.querySelectorAll(selector).forEach(btn => {
    const cat = btn.dataset.bscat || btn.dataset.brbscat;
    if (cat === 'all') {
      btn.classList.toggle('active-all', isAll);
    } else {
      const isActive = catsList.includes(cat);
      btn.classList.toggle('active-cb', isActive && cat === 'commercial_banks');
      btn.classList.toggle('active-db', isActive && cat === 'development_banks');
      btn.classList.toggle('active-fc', isActive && cat === 'finance_companies');
    }
  });
}

function handleBeeswarmPillClick(cat, catsList) {
  const allCats = ['commercial_banks', 'development_banks', 'finance_companies'];
  if (cat === 'all') {
    return [...allCats];
  }
  const next = [...catsList];
  if (next.length === 3) {
    return [cat];
  }
  const idx = next.indexOf(cat);
  if (idx >= 0) {
    if (next.length === 1) return [...allCats];
    next.splice(idx, 1);
    return next;
  }
  next.push(cat);
  return allCats.filter(c => next.includes(c));
}

function renderBeeswarm(svgId = 'beeswarmChart', subId = 'beeswarmSub', catsList = activeBeeswarmCats, opts = {}) {
  const svg = document.getElementById(svgId);
  if (!svg) return;
  const W = chartWidth(svg);
  const isMobile = W < 520;
  const compact = Boolean(opts.compact);
  const padL = isMobile ? 100 : 160;
  const padR = 20;
  const padT = compact ? 8 : 16;
  const padB = compact ? 22 : 32;
  const plotW = Math.max(100, W - padL - padR);

  const allCats = ['commercial_banks', 'development_banks', 'finance_companies'];
  const cats = catsList.length ? catsList : allCats;
  const numCats = cats.length;

  // Dynamic tier height and logo sizing:
  // When only 1 category is selected, logos are significantly bigger and tier is spacious
  let tierH, r;
  if (compact && numCats === 3) {
    tierH = isMobile ? 54 : 58;
    r = isMobile ? 6.0 : 7.5;
  } else if (numCats === 1) {
    tierH = isMobile ? 96 : 130;
    r = isMobile ? 8.5 : 12.0; // 24px diameter badges on desktop, 17px on mobile
  } else if (numCats === 2) {
    tierH = isMobile ? 84 : 102;
    r = isMobile ? 7.5 : 10.0; // 20px diameter badges on desktop, 15px on mobile
  } else {
    tierH = isMobile ? 76 : 86;
    r = isMobile ? 6.5 : 8.5;  // 17px diameter badges on desktop, 13px on mobile
  }

  const SHORT_NAME = { commercial_banks: 'Commercial Banks', development_banks: 'Development Banks', finance_companies: 'Finance Companies' };
  const SHORT_CODE = { commercial_banks: 'Commercial', development_banks: 'Development', finance_companies: 'Finance' };
  const plotH = cats.length * tierH;

  const allInsts = [];
  cats.forEach(cat => {
    (DATA[cat] || []).forEach(inst => {
      if (inst.history && inst.history.length > 0 && !inst.problematic && !inst.excludeFromAvg && !inst.inactive) {
        const appRate = avg3Month(inst.history);
        allInsts.push({
          id: inst.id,
          name: inst.name,
          rate: isNaN(appRate) ? inst.history[0].rate : appRate,
          monthlyRate: inst.history[0].rate,
          date: inst.history[0].date,
          cat,
          color: CAT_COLORS[cat]
        });
      }
    });
  });

  const rates = allInsts.map(i => i.rate);
  const minRate = rates.length ? Math.min(...rates) : 0;
  const maxRate = rates.length ? Math.max(...rates) : 10;
  const rateSpan = (maxRate - minRate) || 1;

  const xPos = rate => padL + ((Math.min(Math.max(rate, minRate), maxRate) - minRate) / rateSpan) * plotW;

  let svgContent = '';

  // Render Tier Backgrounds, Gridlines, and Row Labels
  const labelX = isMobile ? 10 : 16;
  cats.forEach((cat, tierIdx) => {
    const tierY = padT + tierIdx * tierH;
    const tierCenterY = tierY + tierH / 2;

    if (tierIdx % 2 === 0) {
      svgContent += `<rect x="0" y="${tierY}" width="${W}" height="${tierH}" fill="rgba(27,42,74,0.02)"/>`;
    }

    svgContent += `<line x1="${padL}" y1="${tierCenterY}" x2="${padL + plotW}" y2="${tierCenterY}" stroke="${CAT_COLORS[cat]}" stroke-opacity="0.18" stroke-dasharray="3,3"/>`;

    const labelText = isMobile ? SHORT_CODE[cat] : SHORT_NAME[cat];
    svgContent += `<text x="${labelX}" y="${tierCenterY + 4}" text-anchor="start" font-size="${isMobile ? '10' : '11'}" font-weight="600" fill="var(--ink)">${labelText}</text>`;
  });

  // Vertical gridlines across tiers
  const labelCount = Math.min(7, Math.floor(plotW / 70));
  const axisY = padT + plotH + 4;

  for (let i = 0; i < labelCount; i++) {
    const rate = minRate + (i / (labelCount - 1 || 1)) * rateSpan;
    const x = xPos(rate);
    const anchor = i === 0 ? 'start' : (i === labelCount - 1 ? 'end' : 'middle');

    svgContent += `<line x1="${x.toFixed(1)}" y1="${padT}" x2="${x.toFixed(1)}" y2="${padT + plotH}" stroke="var(--ink)" stroke-opacity="0.08" stroke-dasharray="2,2"/>`;
    svgContent += `<text x="${x.toFixed(1)}" y="${axisY + 16}" text-anchor="${anchor}" font-family="IBM Plex Mono, monospace" font-size="10" fill="var(--slate)">${rate.toFixed(2)}%</text>`;
  }

  // X axis base line
  svgContent += `<line x1="${padL}" y1="${axisY}" x2="${padL + plotW}" y2="${axisY}" stroke="var(--line)" stroke-width="1"/>`;

  // Plot dots by tier with zero-overlap 2D placement
  const dots = [];
  cats.forEach((cat, tierIdx) => {
    const tierCenterY = padT + tierIdx * tierH + tierH / 2;
    const insts = allInsts.filter(i => i.cat === cat).sort((a, b) => a.rate - b.rate);
    const placed = [];
    const stepY = r * 2.15;
    const maxYOffset = Math.floor((tierH / 2) - r - 4);

    insts.forEach(inst => {
      const baseX = xPos(inst.rate);
      let bestX = baseX, bestY = tierCenterY;
      let placedOk = false;

      for (let xOff = 0; xOff <= r * 6; xOff += r * 0.9) {
        const xCandidates = xOff === 0 ? [0] : [xOff, -xOff];
        for (const dx of xCandidates) {
          const tryX = baseX + dx;
          for (let yOff = 0; yOff <= maxYOffset; yOff += stepY) {
            const yCandidates = yOff === 0 ? [0] : [-yOff, yOff];
            for (const dy of yCandidates) {
              const tryY = tierCenterY + dy;
              const hasCollision = placed.some(p => {
                const pdx = p.x - tryX, pdy = p.y - tryY;
                return (pdx * pdx + pdy * pdy) < (r * 2.05) * (r * 2.05);
              });
              if (!hasCollision) {
                bestX = tryX;
                bestY = tryY;
                placedOk = true;
                break;
              }
            }
            if (placedOk) break;
          }
          if (placedOk) break;
        }
        if (placedOk) break;
      }
      placed.push({ x: bestX, y: bestY });
      dots.push({ ...inst, x: bestX, y: bestY });
    });
  });

  // Render logo badges
  dots.forEach((d, idx) => {
    const clipId = `${svgId}-clip-${d.cat}-${idx}`;
    const imgRadius = r - 0.4;
    const imgSize = imgRadius * 2;
    const imgOffset = -imgRadius;
    const isStaleGlobal = Boolean(GLOBAL_LATEST_DATE && d.date && d.date < GLOBAL_LATEST_DATE);
    const staleCls = isStaleGlobal ? ' is-stale-node' : '';
    svgContent += `
      <g class="chart-logo-node bs-hover${staleCls}" data-idx="${idx}" style="cursor:pointer;--glow:${d.color};" transform="translate(${d.x.toFixed(1)}, ${d.y.toFixed(1)})">
        <circle cx="0" cy="0" r="${r + 4}" fill="transparent" style="pointer-events:all"/>
        <circle class="badge-disc" cx="0" cy="0" r="${r}" fill="#FFFFFF"/>
        <clipPath id="${clipId}">
          <circle cx="0" cy="0" r="${imgRadius}"/>
        </clipPath>
        <image href="/img/logos/${d.id}.png" x="${imgOffset.toFixed(1)}" y="${imgOffset.toFixed(1)}" width="${imgSize.toFixed(1)}" height="${imgSize.toFixed(1)}" clip-path="url(#${clipId})" preserveAspectRatio="xMidYMid meet" onerror="if(!this.dataset.icoTry){this.dataset.icoTry='1';this.setAttribute('href','/img/logos/${d.id}.ico');}else{this.style.display='none';}"/>
        <circle class="badge-border" cx="0" cy="0" r="${r}" fill="none"/>
      </g>`;
  });

  const totalH = axisY + padB;
  svg.setAttribute('viewBox', `0 0 ${W} ${totalH}`);
  svg.setAttribute('height', totalH);
  svg.innerHTML = svgContent;

  const subEl = subId ? document.getElementById(subId) : null;
  if (subEl) {
    const tierText = cats.length === 1 ? '1 Tier' : `${cats.length} Tiers`;
    subEl.textContent = `${tierText} · ${allInsts.length} BFIs · ${fmtDate(GLOBAL_LATEST_DATE)}`;
  }

  attachTip(svg, '.bs-hover', 'bsTip', el => {
    const d = dots[parseInt(el.dataset.idx)];
    const note = d.problematic ? ' (Outlier)' : '';
    const monthTxt = d.date ? ` · ${fmtDate(d.date)}` : '';
    const monthlyTxt = (d.monthlyRate !== undefined && d.monthlyRate !== null)
      ? `<br><span style="opacity:0.78">Monthly: ${d.monthlyRate.toFixed(2)}%${monthTxt}</span>`
      : monthTxt;
    return `<b>${d.name}</b>${note}<br>Applicable: <b>${d.rate.toFixed(2)}%</b>${monthlyTxt}`;
  });
}

function renderDeviationChart(devCat, svgId = 'deviationChart', labelId = 'dashAvgLabel') {
  if (svgId === 'deviationChart') currentDevCat = devCat;
  else if (svgId === 'brDeviationChart') currentBRDevCat = devCat;
  const catKey = DEV_CAT_MAP[devCat];
  const group = (DATA[catKey] || []).filter(i => i.history && i.history.length > 0 && !i.problematic && !i.excludeFromAvg && !i.inactive);
  if (!group.length) return;
  const avg = group.reduce((s, i) => s + i.history[0].rate, 0) / group.length;
  const catLatest = getLatestDateForCategory(catKey) || GLOBAL_LATEST_DATE;

  const lblEl = document.getElementById(labelId);
  if (lblEl) lblEl.textContent = `${CATEGORY_LABELS[catKey]}s · avg ${avg.toFixed(2)}% · ${fmtDate(catLatest)}`;

  const svg = document.getElementById(svgId);
  if (!svg) return;
  const W = chartWidth(svg);

  const sorted = [...group].sort((a, b) => a.history[0].rate - b.history[0].rate);
  const scaleGroup = sorted.filter(i => !i.excludeFromAvg && !i.problematic && !i.inactive);
  const maxDev = Math.max(...scaleGroup.map(i => Math.abs(i.history[0].rate - avg)), 1);

  // Measure actual text widths to avoid overlap
  const _canvas = document.createElement('canvas');
  const _ctx = _canvas.getContext('2d');
  _ctx.font = '10px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  const displayNames = sorted.map(i => i.name.length > 24 ? i.name.slice(0, 23) + '…' : i.name);
  const maxTextW = Math.max(...displayNames.map(n => _ctx.measureText(n).width));

  // Measure max label width so GAP always fits the widest outside label
  _ctx.font = '9.5px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  const maxLabelW = Math.ceil(Math.max(...sorted.map(i => {
    const d = i.history[0].rate - avg;
    return _ctx.measureText((d >= 0 ? '+' : '') + d.toFixed(2)).width;
  })));

  // Layout: [names | GAP | bar-left | center | bar-right | GAP]
  // GAP = label width + buffer so outside labels never crowd the name column
  const GAP = maxLabelW + 10;
  const nameW = Math.ceil(maxTextW) + 4;
  const halfBarMax = Math.max(40, Math.floor((W - nameW - GAP * 2) / 2));
  const centerX = nameW + GAP + halfBarMax;
  const svgW = nameW + GAP + halfBarMax * 2 + GAP;

  const BAR_H = 13, ROW_H = 21;
  const topPad = 34;

  let rowsHtml = '';
  let curY = topPad;

  sorted.forEach((inst, idx) => {
    const rate = inst.history[0].rate;
    const dev = rate - avg;
    const isOutlier = Boolean(inst.excludeFromAvg || inst.problematic || Math.abs(dev) > maxDev * 2.5);
    const barW = maxDev > 0 ? Math.min((Math.abs(dev) / maxDev) * halfBarMax, halfBarMax) : 0;
    const color = dev >= 0 ? '#B8533E' : '#4A7C59';
    const barX = dev >= 0 ? centerX : centerX - barW;
    const sign = dev >= 0 ? '+' : '';
    const devLabel = isOutlier ? `${sign}${dev.toFixed(2)} ↗` : `${sign}${dev.toFixed(2)}`;
    let labelX = dev >= 0 ? centerX + barW + 4 : centerX - barW - 4;
    if (dev >= 0 && labelX > svgW - 25) labelX = svgW - 25;
    const anchor = dev >= 0 ? 'start' : 'end';

    rowsHtml += `<text x="${nameW}" y="${curY + BAR_H / 2 + 4}" text-anchor="end" font-size="10" fill="var(--ink)">${displayNames[idx]}</text>`;
    rowsHtml += `<rect class="dev-bar" x="${barX.toFixed(1)}" y="${curY}" width="${Math.max(barW, 1.5).toFixed(1)}" height="${BAR_H}" rx="2" fill="${color}" fill-opacity="${isOutlier ? '0.5' : '0.8'}" style="cursor:pointer" data-name="${inst.name}" data-rate="${rate.toFixed(2)}" data-dev="${sign}${dev.toFixed(2)}" data-avg="${avg.toFixed(2)}"/>`;
    rowsHtml += `<text x="${labelX.toFixed(1)}" y="${curY + BAR_H / 2 + 4}" text-anchor="${anchor}" font-size="9.5" fill="${color}" font-weight="600">${devLabel}</text>`;

    curY += ROW_H;
  });

  // Centre dashed line (behind rows, drawn first)
  const centreLine = `<line x1="${centerX}" y1="0" x2="${centerX}" y2="${curY}" stroke="var(--ink)" stroke-width="1.2" stroke-dasharray="4,3" opacity="0.25"/>`;

  // Avg badge at top of centre line (drawn last so it sits on top)
  const badgeLabel = avg.toFixed(2) + '%';
  const badgeW = badgeLabel.length * 7.2 + 18;
  const avgBadge = `
    <rect x="${(centerX - badgeW / 2).toFixed(1)}" y="3" width="${badgeW.toFixed(1)}" height="24" rx="6" fill="var(--ink)"/>
    <text x="${centerX}" y="19" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="11" fill="#C9A961" font-weight="700">${badgeLabel}</text>`;

  svg.setAttribute('viewBox', `0 0 ${svgW} ${curY + 4}`);
  svg.setAttribute('height', curY + 4);
  svg.innerHTML = centreLine + rowsHtml + avgBadge;

  attachTip(svg, '.dev-bar', 'devTip', bar =>
    `<b>${bar.dataset.name}</b><br>${bar.dataset.rate}% &nbsp;·&nbsp; ${bar.dataset.dev} pp vs avg (${bar.dataset.avg}%)`);
}

/* ---- Icon-based Upper/Lower Deviation chart (exclusive to Base Rate page) ---- */
function renderBRIconDeviationChart(devCat) {
  currentBRDevCat = devCat;
  const svg = document.getElementById('brDeviationChart');
  if (!svg) return;

  const catKey = DEV_CAT_MAP[devCat];
  const group = (DATA[catKey] || []).filter(i => i.history && i.history.length > 0 && !i.problematic && !i.excludeFromAvg && !i.inactive);
  if (!group.length) return;

  const avg = group.reduce((s, i) => s + i.history[0].rate, 0) / group.length;
  const sorted = [...group].sort((a, b) => a.history[0].rate - b.history[0].rate);
  const belowCnt = sorted.filter(i => i.history[0].rate < avg - 0.0001).length;
  const aboveCnt = sorted.length - belowCnt;

  const lblEl = document.getElementById('brDashAvgLabel');
  if (lblEl) {
    lblEl.textContent = `${CATEGORY_LABELS[catKey]}s · avg ${avg.toFixed(2)}% · ${belowCnt} below / ${aboveCnt} above · ${fmtDate(getLatestDateForCategory(catKey))}`;
  }

  const W = chartWidth(svg);
  const H = 310;
  const padL = 16, padR = 16, padT = 30, padB = 28;
  const plotW = Math.max(160, W - padL - padR);
  const plotH = H - padT - padB;
  const midX = padL + plotW / 2;

  const n = sorted.length;
  const r = W < 400 ? 7.5 : (n <= 18 ? 10.5 : 9.5);
  const maxHalfW = Math.max(40, (plotW / 2) - r - 8);
  const maxDev = Math.max(...sorted.map(i => Math.abs(i.history[0].rate - avg)), 0.25);

  let svgContent = '';

  // Left (below avg / green) and Right (above avg / red) zones
  svgContent += `<rect x="${padL}" y="${padT}" width="${(plotW / 2).toFixed(1)}" height="${plotH.toFixed(1)}" fill="rgba(74, 124, 89, 0.045)" rx="4"/>`;
  svgContent += `<rect x="${midX.toFixed(1)}" y="${padT}" width="${(plotW / 2).toFixed(1)}" height="${plotH.toFixed(1)}" fill="rgba(184, 83, 62, 0.045)" rx="4"/>`;

  // Vertical guide lines
  const guideDev = maxDev * 0.6;
  const leftX = midX - (guideDev / maxDev) * maxHalfW;
  const rightX = midX + (guideDev / maxDev) * maxHalfW;
  svgContent += `<line x1="${leftX.toFixed(1)}" y1="${padT}" x2="${leftX.toFixed(1)}" y2="${padT + plotH}" stroke="var(--line)" stroke-width="1" stroke-dasharray="2,3"/>`;
  svgContent += `<line x1="${rightX.toFixed(1)}" y1="${padT}" x2="${rightX.toFixed(1)}" y2="${padT + plotH}" stroke="var(--line)" stroke-width="1" stroke-dasharray="2,3"/>`;
  svgContent += `<text x="${leftX.toFixed(1)}" y="${(H - 10).toFixed(1)}" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="9.5" fill="#4A7C59">-${guideDev.toFixed(2)} pp</text>`;
  svgContent += `<text x="${rightX.toFixed(1)}" y="${(H - 10).toFixed(1)}" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="9.5" fill="#B8533E">+${guideDev.toFixed(2)} pp</text>`;

  // Zone headers
  svgContent += `<text x="${padL + 8}" y="${padT + 14}" text-anchor="start" font-size="9.5" font-weight="700" letter-spacing="0.05em" fill="#4A7C59" opacity="0.9">◄ BELOW AVG · LOWER</text>`;
  svgContent += `<text x="${(padL + plotW - 8).toFixed(1)}" y="${padT + 14}" text-anchor="end" font-size="9.5" font-weight="700" letter-spacing="0.05em" fill="#B8533E" opacity="0.9">ABOVE AVG · HIGHER ►</text>`;

  // Vertical average dividing line
  svgContent += `<line x1="${midX.toFixed(1)}" y1="${padT}" x2="${midX.toFixed(1)}" y2="${padT + plotH}" stroke="var(--ink)" stroke-width="1.4" stroke-dasharray="5,4" opacity="0.42"/>`;
  svgContent += `<text x="${midX.toFixed(1)}" y="${(H - 10).toFixed(1)}" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="9.5" font-weight="700" fill="var(--ink)">avg</text>`;

  const minY = padT + r + 20;
  const maxY = padT + plotH - r - 6;
  const spanY = Math.max(40, maxY - minY);
  const placed = [];
  const dots = [];

  sorted.forEach((inst, idx) => {
    const rate = inst.history[0].rate;
    const dev = rate - avg;
    const color = dev <= 0 ? '#4A7C59' : '#B8533E';

    const baseY = n === 1 ? padT + plotH / 2 : minY + (idx / (n - 1)) * spanY;
    let baseX = midX + (dev / maxDev) * maxHalfW;

    if (dev < -0.005) baseX = Math.min(baseX, midX - r - 4);
    else if (dev > 0.005) baseX = Math.max(baseX, midX + r + 4);

    const xMinBound = dev < -0.005 ? padL + r + 6 : (dev > 0.005 ? midX + r + 4 : padL + r + 6);
    const xMaxBound = dev < -0.005 ? midX - r - 4 : (dev > 0.005 ? padL + plotW - r - 6 : padL + plotW - r - 6);

    let bestX = Math.min(Math.max(baseX, xMinBound), xMaxBound);
    let bestY = Math.min(Math.max(baseY, minY), maxY);
    let placedOk = false;

    for (let xOff = 0; xOff <= maxHalfW; xOff += r * 0.75) {
      const xCandidates = xOff === 0 ? [0] : (dev <= 0 ? [-xOff, xOff] : [xOff, -xOff]);
      for (const dx of xCandidates) {
        const tryX = bestX + dx;
        if (tryX < xMinBound || tryX > xMaxBound) continue;
        for (let yOff = 0; yOff <= r * 3.5; yOff += r * 0.7) {
          const yCandidates = yOff === 0 ? [0] : [yOff, -yOff];
          for (const dy of yCandidates) {
            const tryY = baseY + dy;
            if (tryY < minY - 4 || tryY > maxY + 4) continue;
            const hit = placed.some(p => {
              const pdx = p.x - tryX, pdy = p.y - tryY;
              return (pdx * pdx + pdy * pdy) < (r * 2.1) * (r * 2.1);
            });
            if (!hit) {
              bestX = tryX;
              bestY = tryY;
              placedOk = true;
              break;
            }
          }
          if (placedOk) break;
        }
        if (placedOk) break;
      }
      if (placedOk) break;
    }

    placed.push({ x: bestX, y: bestY });
    dots.push({ id: inst.id, name: inst.name, rate, dev, color, x: bestX, y: bestY });
  });

  // Horizontal stems from vertical average line to each icon
  dots.forEach(d => {
    svgContent += `<line x1="${midX.toFixed(1)}" y1="${d.y.toFixed(1)}" x2="${d.x.toFixed(1)}" y2="${d.y.toFixed(1)}" stroke="${d.color}" stroke-width="1.2" stroke-opacity="0.28"/>`;
  });

  // Logo icons
  dots.forEach((d, idx) => {
    const clipId = `br-dev-clip-${catKey}-${idx}`;
    const imgR = r - 0.5;
    const imgSize = imgR * 2;
    svgContent += `
      <g class="chart-logo-node brdev-hover" data-idx="${idx}" style="cursor:pointer;--glow:${d.color};" transform="translate(${d.x.toFixed(1)}, ${d.y.toFixed(1)})">
        <circle cx="0" cy="0" r="${r + 4}" fill="transparent" style="pointer-events:all"/>
        <circle class="badge-disc" cx="0" cy="0" r="${r}" fill="#FFFFFF"/>
        <clipPath id="${clipId}">
          <circle cx="0" cy="0" r="${imgR}"/>
        </clipPath>
        <image href="/img/logos/${d.id}.png" x="${(-imgR).toFixed(1)}" y="${(-imgR).toFixed(1)}" width="${imgSize.toFixed(1)}" height="${imgSize.toFixed(1)}" clip-path="url(#${clipId})" preserveAspectRatio="xMidYMid meet" onerror="if(!this.dataset.icoTry){this.dataset.icoTry='1';this.setAttribute('href','/img/logos/${d.id}.ico');}else{this.style.display='none';}"/>
        <circle class="badge-border" cx="0" cy="0" r="${r}" fill="none" style="stroke:${d.color};stroke-width:1.6px;stroke-opacity:0.85;"/>
      </g>`;
  });

  // Avg pill badge centered at the top of the vertical average line
  const badgeText = `avg ${avg.toFixed(2)}%`;
  const badgeW = badgeText.length * 6.4 + 14;
  svgContent += `
    <rect x="${(midX - badgeW / 2).toFixed(1)}" y="4" width="${badgeW.toFixed(1)}" height="21" rx="6" fill="var(--ink)"/>
    <text x="${midX.toFixed(1)}" y="18" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="10.5" fill="#C9A961" font-weight="700">${badgeText}</text>`;

  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  svg.setAttribute('height', H);
  svg.innerHTML = svgContent;

  attachTip(svg, '.brdev-hover', 'devTip', el => {
    const d = dots[parseInt(el.dataset.idx)];
    const sign = d.dev >= 0 ? '+' : '';
    const zone = d.dev <= 0 ? 'Below avg' : 'Above avg';
    return `<b>${d.name}</b><br>${d.rate.toFixed(2)}% &nbsp;·&nbsp; ${sign}${d.dev.toFixed(2)} pp (${zone})`;
  });
}

/* ---- Spread chart ---- */
function drawSpreadChart(history, range) {
  const data = getRangeData(history, range);
  const container = document.getElementById('robinhoodChart');
  const W = 640, H = 280, padL = 8, padR = 8, padT = 16, padB = 30;

  const rates = data.map(d => d.rate);
  const minRate = Math.min(...rates), maxRate = Math.max(...rates);
  const meanRate = rates.reduce((a,b) => a+b, 0) / rates.length;
  const span = (maxRate - minRate) || 0.5;
  const yMin = minRate - span * 0.5;
  const yMax = maxRate + span * 0.5;

  const xPos = i => padL + (data.length === 1 ? (W-padL-padR)/2 : (i/(data.length-1))*(W-padL-padR));
  const yPos = v => padT + (1-(v-yMin)/(yMax-yMin))*(H-padT-padB);

  const bandTop = yPos(maxRate);
  const bandBot = yPos(minRate);
  const bandH = Math.max(bandBot - bandTop, 2);
  const meanY = yPos(meanRate);

  let path = '';
  data.forEach((d,i) => { path += (i===0?'M':'L') + xPos(i).toFixed(2) + ' ' + yPos(d.rate).toFixed(2) + ' '; });

  let dots = '';
  data.forEach((d,i) => { dots += `<circle class="spread-dot" cx="${xPos(i).toFixed(2)}" cy="${yPos(d.rate).toFixed(2)}" r="4" fill="var(--ink)" stroke="var(--card-bg)" stroke-width="1.5"/>`; });

  let hoverDots = '';
  data.forEach((d,i) => { hoverDots += `<circle class="hover-dot" data-idx="${i}" cx="${xPos(i).toFixed(2)}" cy="${yPos(d.rate).toFixed(2)}" r="10" fill="transparent"/>`; });

  let xLabels = '';
  const labelCount = Math.min(6, data.length);
  for (let i = 0; i < labelCount; i++) {
    const idx = Math.round((i/(labelCount-1||1))*(data.length-1));
    const d = data[idx];
    const anchor = i===0?'start':(i===labelCount-1?'end':'middle');
    xLabels += `<text x="${xPos(idx).toFixed(2)}" y="${H-8}" text-anchor="${anchor}" font-family="IBM Plex Mono, monospace" font-size="11" fill="var(--slate)">${fmtDateShort(d.date)}</text>`;
  }

  const meanLabel = `<text x="${(W-padR).toFixed(2)}" y="${(meanY-5).toFixed(2)}" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="10" fill="var(--slate)">avg ${meanRate.toFixed(2)}%</text>`;

  container.innerHTML = `
  <svg id="rhSvg" viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;display:block;cursor:crosshair" preserveAspectRatio="xMidYMid meet">
    <rect x="${padL}" y="${bandTop.toFixed(2)}" width="${W-padL-padR}" height="${bandH.toFixed(2)}" fill="rgba(79,110,247,0.07)" rx="2"/>
    <line x1="${padL}" y1="${meanY.toFixed(2)}" x2="${W-padR}" y2="${meanY.toFixed(2)}" stroke="var(--slate)" stroke-width="1" stroke-dasharray="4,3"/>
    ${meanLabel}
    <path d="${path}" fill="none" stroke="var(--ink)" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round" opacity="0.2"/>
    ${dots}
    ${xLabels}
    <g id="crosshair" style="display:none">
      <line id="chLine" x1="0" y1="${padT}" x2="0" y2="${H-padB}" stroke="var(--slate)" stroke-width="1" stroke-dasharray="3,3"/>
      <circle id="chDot" r="5" fill="var(--ink)" stroke="var(--card-bg)" stroke-width="2"/>
    </g>
    ${hoverDots}
  </svg>`;

  const svg = document.getElementById('rhSvg');
  const crosshair = document.getElementById('crosshair');
  const chLine = document.getElementById('chLine');
  const chDot = document.getElementById('chDot');
  const priceEl = document.getElementById('chartPrice');
  const changeEl = document.getElementById('chartPriceChange');
  const hoverDateEl = document.getElementById('chartHoverDate');
  const latest = data[data.length-1];

  function setSpreadHeaderTo(point, isLive) {
    priceEl.textContent = fmtRate(point.rate);
    if (isLive) {
      changeEl.className = 'chart-price-change flat';
      changeEl.textContent = `Mean: ${meanRate.toFixed(2)}% · Range: ${minRate.toFixed(2)}–${maxRate.toFixed(2)}%`;
      hoverDateEl.textContent = '';
    } else {
      const diff = +(point.rate - latest.rate).toFixed(2);
      changeEl.className = 'chart-price-change ' + (diff>0?'pos':diff<0?'neg':'flat');
      changeEl.textContent = `${diff>=0?'+':''}${diff.toFixed(2)} pp vs latest`;
      hoverDateEl.textContent = fmtDate(point.date);
    }
  }
  setSpreadHeaderTo(latest, true);

  svg.querySelectorAll('.hover-dot').forEach(dot => {
    dot.addEventListener('mouseenter', () => {
      const idx = parseInt(dot.dataset.idx, 10);
      const point = data[idx];
      const px = xPos(idx), py = yPos(point.rate);
      chLine.setAttribute('x1',px); chLine.setAttribute('x2',px);
      chDot.setAttribute('cx',px); chDot.setAttribute('cy',py);
      crosshair.style.display = 'block';
      setSpreadHeaderTo(point, false);
    });
  });
  svg.addEventListener('mouseleave', () => { crosshair.style.display='none'; setSpreadHeaderTo(latest,true); });
}

/* ---- Robinhood-style line chart ---- */
let currentHistory = null;
let currentRange = 'all';

function getRangeData(history, range) {
  const chronological = [...history].reverse();
  if (range === 'all') return chronological;
  return chronological.slice(-parseInt(range, 10));
}

function drawRobinhoodChart(history, range) {
  const data = getRangeData(history, range);
  const container = document.getElementById('robinhoodChart');
  const W = 640, H = 280, padL = 8, padR = 8, padT = 16, padB = 30;

  const rates = data.map(d => d.rate);
  const min = Math.min(...rates), max = Math.max(...rates);
  const span = (max - min) || 0.5;
  const yMin = min - span * 0.18;
  const yMax = max + span * 0.18;

  const x = i => padL + (data.length===1?(W-padL-padR)/2:(i/(data.length-1))*(W-padL-padR));
  const y = v => padT + (1-(v-yMin)/(yMax-yMin))*(H-padT-padB);

  let path = '', area = '';
  data.forEach((d,i) => {
    const px = x(i), py = y(d.rate);
    path += (i===0?'M':'L') + px.toFixed(2) + ' ' + py.toFixed(2) + ' ';
    area += (i===0?'M'+px.toFixed(2)+' '+(H-padB)+' L':'L') + px.toFixed(2) + ' ' + py.toFixed(2) + ' ';
  });
  area += `L${x(data.length-1).toFixed(2)} ${H-padB} Z`;

  const gradColor = data[data.length-1].rate >= data[0].rate ? '#4A7C59' : '#B8533E';

  let xLabels = '';
  const labelCount = Math.min(6, data.length);
  for (let i = 0; i < labelCount; i++) {
    const idx = Math.round((i/(labelCount-1||1))*(data.length-1));
    const anchor = i===0?'start':(i===labelCount-1?'end':'middle');
    xLabels += `<text x="${x(idx).toFixed(2)}" y="${H-8}" text-anchor="${anchor}" font-family="IBM Plex Mono, monospace" font-size="11" fill="var(--slate)">${fmtDateShort(data[idx].date)}</text>`;
  }

  let hoverDots = '';
  data.forEach((d,i) => { hoverDots += `<circle class="hover-dot" data-idx="${i}" cx="${x(i).toFixed(2)}" cy="${y(d.rate).toFixed(2)}" r="10" fill="transparent"/>`; });

  container.innerHTML = `
  <svg id="rhSvg" viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;display:block;cursor:crosshair" preserveAspectRatio="xMidYMid meet">
    <defs>
      <linearGradient id="rhGrad" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${gradColor}" stop-opacity="0.22"/>
        <stop offset="100%" stop-color="${gradColor}" stop-opacity="0"/>
      </linearGradient>
    </defs>
    <path d="${area}" fill="url(#rhGrad)"/>
    <path d="${path}" fill="none" stroke="var(--ink)" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>
    ${xLabels}
    <g id="crosshair" style="display:none">
      <line id="chLine" x1="0" y1="${padT}" x2="0" y2="${H-padB}" stroke="var(--slate)" stroke-width="1" stroke-dasharray="3,3"/>
      <circle id="chDot" r="5" fill="var(--ink)" stroke="var(--card-bg)" stroke-width="2"/>
    </g>
    ${hoverDots}
  </svg>`;

  const svg = document.getElementById('rhSvg');
  const crosshair = document.getElementById('crosshair');
  const chLine = document.getElementById('chLine');
  const chDot = document.getElementById('chDot');
  const priceEl = document.getElementById('chartPrice');
  const changeEl = document.getElementById('chartPriceChange');
  const hoverDateEl = document.getElementById('chartHoverDate');

  const latest = data[data.length-1];
  const earliest = data[0];

  function setHeaderTo(point, isLive) {
    priceEl.textContent = fmtRate(point.rate);
    const diff = +(point.rate - earliest.rate).toFixed(2);
    changeEl.className = 'chart-price-change ' + (diff>0?'pos':diff<0?'neg':'flat');
    changeEl.textContent = `${diff>0?'+':''}${diff.toFixed(2)} pp since ${fmtDate(earliest.date)}`;
    hoverDateEl.textContent = isLive ? '' : fmtDate(point.date);
  }
  setHeaderTo(latest, true);

  svg.querySelectorAll('.hover-dot').forEach(dot => {
    dot.addEventListener('mouseenter', () => {
      const idx = parseInt(dot.dataset.idx, 10);
      const point = data[idx];
      const px = x(idx), py = y(point.rate);
      chLine.setAttribute('x1',px); chLine.setAttribute('x2',px);
      chDot.setAttribute('cx',px); chDot.setAttribute('cy',py);
      crosshair.style.display = 'block';
      setHeaderTo(point, false);
    });
  });
  svg.addEventListener('mouseleave', () => { crosshair.style.display='none'; setHeaderTo(latest,true); });
}

function renderRangePills(history) {
  document.querySelectorAll('.range-pill').forEach(pill => {
    pill.classList.toggle('active', pill.dataset.range === currentRange);
    pill.onclick = () => {
      currentRange = pill.dataset.range;
      renderRangePills(history);
      if (currentIndicator === 'interest_spread') drawSpreadChart(history, currentRange);
      else drawRobinhoodChart(history, currentRange);
    };
  });
}

/* ---- Base Rate & Spread Rate Top-Level Chart View ---- */
function renderBRChart(category = activeCategory) {
  if (activeCategory !== category) {
    brCompareInstIds = [];
  }
  activeCategory = category;
  const insts = (DATA[category] || []).filter(i => !i.inactive && !i.excludeFromAvg && !i.problematic && i.history && i.history.length > 0).sort((a, b) => a.name.localeCompare(b.name));
  const headingEl = document.getElementById('brChartHeading');
  const subEl = document.getElementById('brChartSub');
  if (headingEl) headingEl.textContent = `${CATEGORY_LABELS[category]}`;
  if (subEl) subEl.textContent = `Historical interest rate trend analysis · ${insts.length} BFIs`;
  const catSelect = document.getElementById('brChartCatSelect');
  if (catSelect) catSelect.value = category;

  const select = document.getElementById('brChartInstSelect');
  if (select) {
    select.innerHTML = insts.map(i => `<option value="${i.id}">${i.name}</option>`).join('');
    if (activeBRChartInstId && insts.some(i => i.id === activeBRChartInstId)) {
      select.value = activeBRChartInstId;
    } else {
      activeBRChartInstId = insts[0]?.id || null;
      select.value = activeBRChartInstId || '';
    }
  }

  // Filter out any compareInstIds that are invalid or match activeBRChartInstId
  brCompareInstIds = brCompareInstIds.filter(id => id !== activeBRChartInstId && insts.some(i => i.id === id));

  updateBRCompareSelect();

  // Sync indicator pills
  document.querySelectorAll('#brChartIndicatorPills .hist-indicator-pill').forEach(b => {
    b.classList.toggle('active', b.dataset.brchartInd === activeBRChartIndicator);
  });

  // Sync range pills
  document.querySelectorAll('#brRangePills .range-pill').forEach(b => {
    b.classList.toggle('active', b.dataset.brrange === activeBRChartRange);
  });

  drawBRRobinhoodChart();
}

function updateBRCompareSelect() {
  const sel = document.getElementById('brCompareSelect');
  if (!sel) return;
  const insts = (DATA[activeCategory] || []).filter(i => !i.inactive && !i.excludeFromAvg && !i.problematic && i.history && i.history.length > 0).sort((a, b) => a.name.localeCompare(b.name));
  
  if (brCompareInstIds.length >= 3) {
    sel.innerHTML = '<option value="" disabled>Max 4 banks compared</option>';
    sel.disabled = true;
    return;
  }
  sel.disabled = false;

  const available = insts.filter(i => i.id !== activeBRChartInstId && !brCompareInstIds.includes(i.id));
  const countText = brCompareInstIds.length > 0 ? ` (${brCompareInstIds.length + 1}/4)` : '';
  sel.innerHTML = `<option value="">+ Add Bank to Compare${countText}</option>` + 
    available.map(i => `<option value="${i.id}">${i.name}</option>`).join('');
  sel.value = '';
}

function renderBRCompareList(seriesList = [], activeDateIdx = null, allDates = []) {
  const listContainer = document.getElementById('brCompareList');
  const countEl = document.getElementById('brCompareCount');
  if (!listContainer) return;

  const insts = (DATA[activeCategory] || []);
  const primary = insts.find(x => x.id === activeBRChartInstId);
  if (!primary) {
    listContainer.innerHTML = '';
    if (countEl) countEl.textContent = '0/4';
    return;
  }

  const allItems = [
    { inst: primary, isPrimary: true },
    ...brCompareInstIds.map(id => ({ inst: insts.find(x => x.id === id), isPrimary: false })).filter(x => x.inst)
  ];

  if (countEl) countEl.textContent = `${allItems.length}/4`;

  const colors = getCompareColors();
  const date = (allDates && activeDateIdx !== null && activeDateIdx >= 0)
    ? allDates[activeDateIdx]
    : (allDates && allDates.length ? allDates[allDates.length - 1] : null);

  let html = '';
  allItems.forEach((item, idx) => {
    const inst = item.inst;
    const color = colors[idx % colors.length];
    const s = seriesList.find(x => x.id === inst.id);
    const rate = (s && date) ? s.dateToRate.get(date) : (inst.history?.[0]?.rate);
    const rateStr = rate !== undefined && rate !== null ? `${rate.toFixed(2)}%` : '—';
    const removeBtn = !item.isPrimary ? `
      <button class="br-compare-remove-btn" data-remove-compare="${inst.id}" title="Remove ${inst.name}">✕</button>
    ` : '';

    html += `
      <div class="br-compare-item${item.isPrimary ? ' is-primary' : ''}" data-compare-inst="${inst.id}">
        <div class="br-compare-item-left">
          <span class="br-compare-color-bar" style="background:${color};"></span>
          <span class="br-compare-name" title="${inst.name}">${inst.name}</span>
        </div>
        <div class="br-compare-item-right">
          <span class="br-compare-rate">${rateStr}</span>
          ${removeBtn}
        </div>
      </div>
    `;
  });

  listContainer.innerHTML = html;

  // Hover item to highlight line on SVG chart
  listContainer.querySelectorAll('.br-compare-item').forEach(itemEl => {
    const instId = itemEl.dataset.compareInst;
    itemEl.addEventListener('mouseenter', () => {
      const svg = document.getElementById('brRhSvg');
      if (svg) {
        svg.querySelectorAll('.br-chart-line').forEach(line => {
          if (line.dataset.instId === instId) {
            line.classList.add('is-highlighted');
            line.setAttribute('stroke-width', '3.5');
            line.style.opacity = '1';
          } else {
            line.classList.remove('is-highlighted');
            line.style.opacity = '0.22';
          }
        });
      }
    });
    itemEl.addEventListener('mouseleave', () => {
      const svg = document.getElementById('brRhSvg');
      if (svg) {
        svg.querySelectorAll('.br-chart-line').forEach(line => {
          line.classList.remove('is-highlighted');
          line.setAttribute('stroke-width', line.dataset.isPrimary === 'true' ? '2.6' : '2.2');
          line.style.opacity = '1';
        });
      }
    });
  });

  // Remove comparison button
  listContainer.querySelectorAll('[data-remove-compare]').forEach(btn => {
    btn.addEventListener('click', e => {
      e.stopPropagation();
      const removeId = btn.dataset.removeCompare;
      brCompareInstIds = brCompareInstIds.filter(id => id !== removeId);
      updateBRCompareSelect();
      drawBRRobinhoodChart();
    });
  });
}

function drawBRRobinhoodChart() {
  const container = document.getElementById('brRobinhoodChart');
  if (!container) return;

  const allInstIds = [activeBRChartInstId, ...brCompareInstIds].filter(Boolean);
  
  function getInstSeries(instId) {
    const baseInst = DATA[activeCategory]?.find(x => x.id === instId);
    if (!baseInst || !baseInst.history || !baseInst.history.length) return null;
    const spreadInst = SPREAD_DATA[activeCategory]?.find(x => x.id === instId || x.name === baseInst.name);

    let fullSeries = [];
    if (activeBRChartIndicator === 'interest_spread') {
      if (spreadInst && spreadInst.history && spreadInst.history.length) {
        fullSeries = spreadInst.history.filter(s => s.rate !== null && s.rate !== undefined).map(s => ({ date: s.date, rate: s.rate }));
      }
    } else if (activeBRChartIndicator === 'avg3') {
      fullSeries = baseInst.history.map((h, i) => {
        const avg = applicableRate(baseInst.history, i);
        return avg !== null ? { date: h.date, rate: avg } : null;
      }).filter(Boolean);
    } else {
      fullSeries = baseInst.history.map(h => ({ date: h.date, rate: h.rate }));
    }

    if (!fullSeries.length) return null;
    const rangeData = getRangeData(fullSeries, activeBRChartRange);
    if (!rangeData.length) return null;
    return {
      id: instId,
      name: baseInst.name,
      series: rangeData,
      dateToRate: new Map(rangeData.map(d => [d.date, d.rate]))
    };
  }

  const bankSeriesList = allInstIds.map(getInstSeries).filter(Boolean);
  const colors = getCompareColors();

  if (!bankSeriesList.length) {
    container.innerHTML = '<div style="text-align:center;padding:50px 20px;color:var(--slate)">No historical rate data available for the selected institution(s).</div>';
    renderBRCompareList([], null, []);
    return;
  }

  bankSeriesList.forEach((b, idx) => {
    b.color = colors[idx % colors.length];
  });

  const allDates = Array.from(new Set(bankSeriesList.flatMap(b => b.series.map(d => d.date)))).sort();
  if (!allDates.length) {
    container.innerHTML = '<div style="text-align:center;padding:50px 20px;color:var(--slate)">No historical data reported for this indicator.</div>';
    renderBRCompareList(bankSeriesList, null, []);
    return;
  }

  const allRates = bankSeriesList.flatMap(b => b.series.map(d => d.rate));
  let min = Math.min(...allRates), max = Math.max(...allRates);
  const span = (max - min) || 0.5;
  const yMin = min - span * 0.12;
  const yMax = max + span * 0.12;

  const W = 680, H = 290, padL = 44, padR = 16, padT = 24, padB = 26;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const x = dateIdx => padL + (allDates.length === 1 ? plotW / 2 : (dateIdx / (allDates.length - 1)) * plotW);
  const y = v => padT + (1 - (v - yMin) / (yMax - yMin)) * plotH;

  // Horizontal Y Gridlines (4 levels)
  let gridHTML = '';
  for (let g = 0; g <= 4; g++) {
    const rateVal = yMin + (g / 4) * (yMax - yMin);
    const gy = y(rateVal);
    gridHTML += `
      <line x1="${padL}" y1="${gy.toFixed(1)}" x2="${(padL + plotW).toFixed(1)}" y2="${gy.toFixed(1)}" stroke="var(--ink)" stroke-opacity="0.08" stroke-dasharray="3,3"/>
      <text x="${(padL - 6).toFixed(1)}" y="${(gy + 3.5).toFixed(1)}" text-anchor="end" font-family="'IBM Plex Mono', monospace" font-size="9.5" fill="var(--slate)">${rateVal.toFixed(2)}%</text>
    `;
  }

  const isMulti = bankSeriesList.length > 1;
  let pathsHTML = '';

  if (!isMulti) {
    const singleData = bankSeriesList[0].series;
    let path = '', area = '';
    singleData.forEach((d, i) => {
      const dateIdx = allDates.indexOf(d.date);
      const px = x(dateIdx), py = y(d.rate);
      path += (i === 0 ? 'M' : 'L') + px.toFixed(2) + ' ' + py.toFixed(2) + ' ';
      area += (i === 0 ? 'M' + px.toFixed(2) + ' ' + (H - padB) + ' L' : 'L') + px.toFixed(2) + ' ' + py.toFixed(2) + ' ';
    });
    area += `L${x(allDates.length - 1).toFixed(2)} ${H - padB} Z`;
    const isUp = singleData[singleData.length - 1].rate >= singleData[0].rate;
    const gradColor = isUp ? '#4A7C59' : '#B8533E';

    pathsHTML = `
      <defs>
        <linearGradient id="brRhGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="${gradColor}" stop-opacity="0.2"/>
          <stop offset="100%" stop-color="${gradColor}" stop-opacity="0"/>
        </linearGradient>
      </defs>
      <path d="${area}" fill="url(#brRhGrad)"/>
      <path class="br-chart-line" data-inst-id="${bankSeriesList[0].id}" data-is-primary="true" d="${path}" fill="none" stroke="${bankSeriesList[0].color}" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"/>
    `;
  } else {
    pathsHTML = bankSeriesList.map((b, bIdx) => {
      let p = '';
      let first = true;
      allDates.forEach((date, dateIdx) => {
        if (b.dateToRate.has(date)) {
          const px = x(dateIdx), py = y(b.dateToRate.get(date));
          p += (first ? 'M' : 'L') + px.toFixed(2) + ' ' + py.toFixed(2) + ' ';
          first = false;
        }
      });
      return `<path class="br-chart-line" data-inst-id="${b.id}" data-is-primary="${bIdx === 0}" d="${p}" fill="none" stroke="${b.color}" stroke-width="${bIdx === 0 ? '2.6' : '2.2'}" stroke-linejoin="round" stroke-linecap="round"/>`;
    }).join('');
  }

  let xLabels = '';
  const labelCount = Math.min(6, allDates.length);
  for (let i = 0; i < labelCount; i++) {
    const idx = Math.round((i / (labelCount - 1 || 1)) * (allDates.length - 1));
    const anchor = i === 0 ? 'start' : (i === labelCount - 1 ? 'end' : 'middle');
    xLabels += `<text x="${x(idx).toFixed(2)}" y="${H - 8}" text-anchor="${anchor}" font-family="'IBM Plex Mono', monospace" font-size="10" fill="var(--slate)">${fmtDateShort(allDates[idx])}</text>`;
  }

  let hoverSlices = '';
  const sliceW = allDates.length > 1 ? plotW / (allDates.length - 1) : plotW;
  allDates.forEach((date, i) => {
    const sliceX = Math.max(0, x(i) - sliceW / 2);
    hoverSlices += `<rect class="hover-slice" data-idx="${i}" x="${sliceX.toFixed(2)}" y="0" width="${sliceW.toFixed(2)}" height="${H}" fill="transparent" style="cursor:crosshair;"/>`;
  });

  const crosshairDots = bankSeriesList.map((b, idx) => `<circle id="brChDot${idx}" r="5" fill="${b.color}" stroke="var(--card-bg)" stroke-width="2.5" style="display:none"/>`).join('');

  container.innerHTML = `
  <svg id="brRhSvg" viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;display:block;cursor:crosshair" preserveAspectRatio="xMidYMid meet">
    ${gridHTML}
    ${pathsHTML}
    ${xLabels}
    <g id="brCrosshair" style="display:none" pointer-events="none">
      <line id="brChLine" x1="0" y1="${padT}" x2="0" y2="${H - padB}" stroke="var(--ink)" stroke-opacity="0.32" stroke-width="1.2" stroke-dasharray="3,3"/>
      ${crosshairDots}
      <g id="brChDateBadge" transform="translate(0, 0)">
        <rect id="brChDateBadgeBg" x="-42" y="2" width="84" height="18" rx="4" fill="var(--paper-dim)" stroke="var(--line)" stroke-width="1"/>
        <text id="brChDateBadgeText" x="0" y="14.5" text-anchor="middle" font-family="'IBM Plex Mono', monospace" font-size="9.5" font-weight="600" fill="var(--ink)">—</text>
      </g>
    </g>
    ${hoverSlices}
  </svg>`;

  const svg = document.getElementById('brRhSvg');
  const crosshair = document.getElementById('brCrosshair');
  const chLine = document.getElementById('brChLine');
  const dateBadge = document.getElementById('brChDateBadge');
  const dateBadgeBg = document.getElementById('brChDateBadgeBg');
  const dateBadgeText = document.getElementById('brChDateBadgeText');

  renderBRCompareList(bankSeriesList, allDates.length - 1, allDates);

  svg.querySelectorAll('.hover-slice').forEach(slice => {
    slice.addEventListener('mouseenter', () => {
      const idx = parseInt(slice.dataset.idx, 10);
      const date = allDates[idx];
      const px = x(idx);
      if (chLine) { chLine.setAttribute('x1', px); chLine.setAttribute('x2', px); }
      bankSeriesList.forEach((b, bIdx) => {
        const dot = document.getElementById('brChDot' + bIdx);
        if (dot) {
          if (b.dateToRate.has(date)) {
            dot.style.display = 'block';
            dot.setAttribute('cx', px);
            dot.setAttribute('cy', y(b.dateToRate.get(date)));
          } else {
            dot.style.display = 'none';
          }
        }
      });
      if (dateBadge && dateBadgeBg && dateBadgeText) {
        const dateStr = fmtDate(date);
        dateBadgeText.textContent = dateStr;
        const badgeW = Math.max(78, dateStr.length * 7.2 + 14);
        dateBadgeBg.setAttribute('width', badgeW.toFixed(1));
        dateBadgeBg.setAttribute('x', (-badgeW / 2).toFixed(1));
        const badgeX = Math.max(padL + badgeW / 2, Math.min(W - padR - badgeW / 2, px));
        dateBadge.setAttribute('transform', `translate(${badgeX.toFixed(1)}, 0)`);
      }
      if (crosshair) crosshair.style.display = 'block';
      renderBRCompareList(bankSeriesList, idx, allDates);
    });
  });

  svg.addEventListener('mouseleave', () => {
    if (crosshair) crosshair.style.display = 'none';
    renderBRCompareList(bankSeriesList, allDates.length - 1, allDates);
  });
}

/* ---- Detail panel (Unified 4-column history table) ---- */
function renderDetailPanel(category, inst) {
  document.getElementById('histCategory').textContent = `${CATEGORY_LABELS[category]} — Monthly Disclosures`;
  const curr = inst.history[0] || {};
  const isPending = GLOBAL_LATEST_DATE && curr.date < GLOBAL_LATEST_DATE;
  const noteHTML = inst.note ? `<div class="inst-note" style="margin-top:4px">${inst.note}</div>` : '';
  const logoHTML = renderLogoHTML(inst, 'hist-logo-large');
  document.getElementById('histName').innerHTML = `<div class="inst-cell" style="gap:14px">${logoHTML}<div><span style="font-family:'Fraunces',serif;font-size:24px">${inst.name}</span>${noteHTML}</div></div>` + (isPending ? `<span class="pending-badge" title="No rate reported for ${fmtDate(GLOBAL_LATEST_DATE)}">Pending update</span>` : '');

  const avg3 = avg3Month(inst.history);
  const avg3Tip = avg3MonthTooltip(inst.history);
  const spreadInst = SPREAD_DATA[category]?.find(x => x.id === inst.id || x.name === inst.name);
  const latestSpread = spreadInst?.history?.[0]?.rate;
  const spreadText = latestSpread !== undefined && latestSpread !== null ? ` &nbsp;·&nbsp; Latest Spread: <b>${fmtRate(latestSpread)}</b>` : '';

  const extraStatsEl = document.getElementById('chartExtraStats');
  if (extraStatsEl) {
    extraStatsEl.innerHTML = `Applicable Rate (3M Avg): <b title="${avg3Tip}" style="cursor:help">${fmtRate(avg3)}</b> &nbsp;·&nbsp; Monthly Rate: <b>${fmtRate(curr.rate)}</b>${spreadText}`;
  }

  const tbody = document.getElementById('histEntries');
  if (!tbody) return;

  let rowsHTML = '';
  inst.history.forEach((h, i) => {
    const prev = inst.history[i + 1];
    const chip = trendChip(h.rate, prev ? prev.rate : undefined);
    const appRate = applicableRate(inst.history, i);
    const spRecord = spreadInst?.history?.find(s => s.date === h.date);
    const spVal = spRecord && spRecord.rate !== null && spRecord.rate !== undefined ? fmtRate(spRecord.rate) : '—';

    rowsHTML += `
      <tr>
        <td><strong style="font-family:'IBM Plex Mono',monospace;font-size:13.5px">${fmtDate(h.date)}</strong></td>
        <td class="num applicable-col-td"><span class="rate-value" style="font-size:15.5px">${appRate !== null ? fmtRate(appRate) : '—'}</span></td>
        <td class="num"><div><span class="rate-value">${fmtRate(h.rate)}</span>${chip}</div></td>
        <td class="num"><span class="rate-value" style="font-size:15px">${spVal}</span></td>
      </tr>`;
  });

  tbody.innerHTML = rowsHTML || '<tr><td colspan="4" style="text-align:center;padding:36px;color:var(--slate)">No historical records found.</td></tr>';
}

/* ---- Institution selection & History View ---- */
let activeCategory = 'commercial_banks';
let activeInstId = null;

function populateInstSelect(category, preserveSelection) {
  const select = document.getElementById('instSelect');
  if (!select) return;
  const items = [...(DATA[category] || [])].filter(b => !b.inactive).sort((a,b) => a.name.localeCompare(b.name));
  select.innerHTML = items.map(inst => `<option value="${inst.id}">${inst.name}</option>`).join('');
  if (preserveSelection && items.some(i => i.id === activeInstId)) {
    select.value = activeInstId;
  } else {
    select.value = items[0]?.id || '';
  }
}

function selectInstitutionHistory(category, id) {
  const baseInst = DATA[category]?.find(x => x.id === id);
  if (!baseInst) return;

  activeCategory = category;
  activeInstId = id;

  const catSel = document.getElementById('categorySelect');
  if (catSel) catSel.value = category;
  populateInstSelect(category, true);
  const instSel = document.getElementById('instSelect');
  if (instSel) instSel.value = id;

  renderDetailPanel(category, baseInst);

  const brDataContainer = document.getElementById('brDataContainer');
  if (brDataContainer) brDataContainer.style.display = 'none';
  const brControlsHeader = document.getElementById('brControlsHeader');
  if (brControlsHeader) brControlsHeader.style.display = 'none';
  const subNavEl = document.getElementById('subNav');
  if (subNavEl) subNavEl.style.display = 'none';
  const histViewEl = document.getElementById('historyView');
  if (histViewEl) {
    histViewEl.classList.add('active');
    histViewEl.style.display = 'block';
  }
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function applyBRViewVisibility(cat = activeSubTab || activeCategory || 'commercial_banks') {
  const overviewEl = document.getElementById('brOverviewSection');
  const listViews = document.getElementById('listViews');
  const chartView = document.getElementById('brChartView');
  if (activeBRView === 'data') {
    if (overviewEl) overviewEl.style.display = 'block';
    if (listViews) listViews.style.display = 'block';
    if (chartView) chartView.style.display = 'none';
    renderBaseRateAnalytics();
  } else {
    if (overviewEl) overviewEl.style.display = 'none';
    if (listViews) listViews.style.display = 'none';
    if (chartView) chartView.style.display = 'block';
    renderBRChart(cat);
  }
}

function showListViews() {
  const histViewEl = document.getElementById('historyView');
  if (histViewEl) {
    histViewEl.classList.remove('active');
    histViewEl.style.display = 'none';
  }
  const brDataContainer = document.getElementById('brDataContainer');
  if (brDataContainer) brDataContainer.style.display = 'block';
  const brControlsHeader = document.getElementById('brControlsHeader');
  if (brControlsHeader) brControlsHeader.style.display = 'flex';
  const subNavEl = document.getElementById('subNav');
  if (subNavEl) subNavEl.style.display = '';

  applyBRViewVisibility(activeCategory);
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

const CAT_LABELS = {
  commercial_banks: 'Commercial Banks',
  development_banks: 'Development Banks',
  finance_companies: 'Finance Companies'
};

function updateAsofStatus(cat) {
  if (!GLOBAL_LATEST_DATE) return;
  let totalBFIs = 0, updatedBFIs = 0;
  ['commercial_banks','development_banks','finance_companies'].forEach(c => {
    (DATA[c] || []).filter(i => !i.inactive).forEach(inst => {
      totalBFIs++;
      if (inst.history && inst.history[0] && inst.history[0].date >= GLOBAL_LATEST_DATE) updatedBFIs++;
    });
  });
  const overallPending = totalBFIs - updatedBFIs;
  const overallDot = overallPending > 0 ? '<span class="asof-dot blinking"></span>' : '<span class="asof-dot"></span>';
  const overallText = `${fmtDate(GLOBAL_LATEST_DATE)} Rates · ${updatedBFIs} Updated, ${overallPending} Pending`;

  const dashEl = document.getElementById('dataAsOf');
  if (dashEl) dashEl.innerHTML = `${overallDot}${overallText}`;

  const dataEl = document.getElementById('dataAsOfData');
  if (dataEl) {
    dataEl.innerHTML = `${overallDot}${overallText}`;
    dataEl.title = `${fmtDate(GLOBAL_LATEST_DATE)} (${updatedBFIs}/${totalBFIs} BFIs updated)`;
  }
}

/* ---- Sub-nav category pills (inside Base Rate table panel) ---- */
function setActiveSubTab(tab, opts = {}) {
  sortState = { col: null, dir: null };
  activeSubTab = tab;
  activeCategory = tab;
  document.querySelectorAll('#brTableCatNav .cat-pill-btn[data-cat], #subNav .cat-pill-btn[data-cat]').forEach(b => b.classList.toggle('active', b.dataset.cat === tab));
  document.querySelectorAll('.tab-view').forEach(v => {
    const isMatch = v.dataset.tabView === tab;
    v.classList.toggle('active', isMatch);
    v.style.display = isMatch ? '' : 'none';
  });

  const headEl = document.getElementById('brOverviewHeading');
  if (headEl) headEl.textContent = `Base Rate & Interest Spread of ${CAT_LABELS[tab] || 'Commercial Banks'} in Nepal`;
  const brChartCatSel = document.getElementById('brChartCatSelect');
  if (brChartCatSel) brChartCatSel.value = tab;

  const brSearch = document.getElementById('brGlobalSearchInput');
  if (brSearch) {
    brSearch.value = '';
    brSearch.placeholder = tab === 'finance_companies' ? 'Search company…' : 'Search bank…';
    applySearch(tab, '');
  }

  const DEV_BY_CAT = { commercial_banks: 'cb', development_banks: 'db', finance_companies: 'fc' };
  currentBRDevCat = DEV_BY_CAT[tab] || 'cb';

  updateAsofStatus(tab);

  if (activeBRView === 'chart') {
    renderBRChart(tab);
  } else {
    const pageDataEl = document.getElementById('pageData');
    if (pageDataEl && pageDataEl.classList.contains('active')) {
      syncBRDevPills(currentBRDevCat);
      renderBRIconDeviationChart(currentBRDevCat);
    }
  }

  if (opts.pushState !== false && (currentPage === 'base_rate_spread' || currentPage === 'base_rate' || currentPage === 'interest_spread')) {
    const url = urlForPage(currentPage, tab);
    if (location.pathname !== url) history.pushState(null, '', url);
  }
}

/* ---- Indicator-specific chrome: category descriptions, list render ---- */
function applyIndicatorUI(page) {
  const catSel = document.getElementById('categorySelect');
  if (catSel) {
    catSel.innerHTML = `
      <option value="commercial_banks">Commercial Banks</option>
      <option value="development_banks">Development Banks</option>
      <option value="finance_companies">Finance Companies</option>`;
  }
  const subCB = document.getElementById('sub-commercial_banks');
  if (subCB) subCB.textContent = "Base rates & interest spreads of commercial banks in Nepal, updated monthly";
  const subDB = document.getElementById('sub-development_banks');
  if (subDB) subDB.textContent = "Base rates & interest spreads of development banks in Nepal, updated monthly";
  const subFC = document.getElementById('sub-finance_companies');
  if (subFC) subFC.textContent = "Base rates & interest spreads of finance companies in Nepal, updated monthly";
  ['commercial_banks','development_banks','finance_companies'].forEach(renderUnifiedList);
}

/* ---- Quarterly Indicators Rendering ---- */
const Q_METRIC_CONFIG = {
  npl: {
    label: 'NPL %',
    fullName: 'Non-Performing Loans (NPL %)',
    threshold: 5.00,
    thresholdLabel: '5.00%',
    isHigherBad: true,
    description: 'NPL ratios & asset quality statistics of Nepali BFIs, updated quarterly'
  },
  car: {
    label: 'Capital Adequacy',
    fullName: 'Capital Adequacy Ratios (CAR, Tier 1, CET 1)',
    threshold: null,
    thresholdLabel: null,
    isHigherBad: false,
    multiColumn: true,
    description: 'Capital Fund to RWA (CAR), Tier 1 Capital, and CET 1 Capital ratios of Nepali BFIs'
  },
  cd_ratio: {
    label: 'CD Ratio %',
    fullName: 'Credit-to-Deposit Ratio (CD %)',
    threshold: 90.00,
    thresholdLabel: '90.00%',
    isHigherBad: true,
    description: 'Credit-to-deposit ratios & liquidity statistics of Nepali BFIs, updated quarterly'
  },
  cost_of_fund: {
    label: 'Cost of Funds %',
    fullName: 'Cost of Funds (%)',
    threshold: null,
    thresholdLabel: null,
    isHigherBad: true,
    description: 'Cost of funds statistics of Nepali BFIs, updated quarterly'
  },
  llp_npl: {
    label: 'LLP to NPL %',
    fullName: 'Total LLP to Total NPL Ratio (%)',
    threshold: null,
    thresholdLabel: null,
    isHigherBad: false,
    description: 'Total loan loss provision (LLP) to NPL coverage ratios of Nepali BFIs'
  },
  roe: {
    label: 'ROE %',
    fullName: 'Return on Equity (ROE Annualized %)',
    threshold: null,
    thresholdLabel: null,
    isHigherBad: false,
    description: 'Annualized Return on Equity (ROE) statistics of Nepali BFIs'
  },
  roa: {
    label: 'ROA %',
    fullName: 'Return on Assets (ROA Annualized %)',
    threshold: null,
    thresholdLabel: null,
    isHigherBad: false,
    description: 'Annualized Return on Assets (ROA) statistics of Nepali BFIs'
  }
};

function parseQuarterKey(qStr) {
  if (!qStr) return 0;
  const match = qStr.match(/(Q[1-4])\s*(\d{4})/i) || qStr.match(/(\d{4})\s*(Q[1-4])/i);
  if (match) {
    let qNum = parseInt(match[1].replace(/Q/i, ''));
    let year = parseInt(match[2]);
    if (/^\d{4}$/.test(match[1])) {
      year = parseInt(match[1]);
      qNum = parseInt(match[2].replace(/Q/i, ''));
    }
    return year * 10 + qNum;
  }
  return 0;
}

function fmtQuarterLabel(q) {
  if (!q) return '—';
  const match = q.match(/(Q[1-4])\s*(\d{4})/i) || q.match(/(\d{4})\s*(Q[1-4])/i);
  if (match) {
    let qNum = match[1].toUpperCase();
    let year = match[2];
    if (/^\d{4}$/.test(match[1])) {
      year = match[1];
      qNum = match[2].toUpperCase();
    }
    const qMonths = {
      'Q1': 'Ashwin',
      'Q2': 'Poush',
      'Q3': 'Chaitra',
      'Q4': 'Ashadh'
    };
    return `${year} ${qMonths[qNum] || ''} (${qNum})`;
  }
  return q;
}

function calcQuarterDeltaBadge(diff, metric) {
  if (Math.abs(diff) < 0.005) {
    return `<span class="trend-chip flat">0.00%</span>`;
  }
  const isUp = diff > 0;
  const formatted = (isUp ? '+' : '') + diff.toFixed(2) + '%';
  const goodWhenUp = ['car', 'capital_adequacy', 'cd_ratio', 'llp_npl', 'roe', 'roa'].includes(metric);
  const isGood = goodWhenUp ? isUp : !isUp;
  const cls = isGood ? 'down' : 'up';
  return `<span class="trend-chip ${cls}">${formatted}</span>`;
}

function renderQuarterlyView(category = activeQCat) {
  activeQCat = category;
  hideQuarterlyHistory();

  const qData = (QUARTERLY_DATA && QUARTERLY_DATA[category]) || [];
  const activeQData = qData.filter(i => !i.inactive);
  const cfg = Q_METRIC_CONFIG[activeQMetric] || Q_METRIC_CONFIG.npl;

  // Update counts
  ['commercial_banks','development_banks','finance_companies'].forEach(c => {
    const el = document.getElementById('qcount-' + c);
    if (el && QUARTERLY_DATA && QUARTERLY_DATA[c]) el.textContent = QUARTERLY_DATA[c].filter(i => !i.inactive).length;
  });

  // Update category buttons & view buttons
  document.querySelectorAll('#subNavQuarterly .cat-pill-btn').forEach(b => b.classList.toggle('active', b.dataset.qcat === category));
  document.querySelectorAll('.q-metric-pill').forEach(b => b.classList.toggle('active', b.dataset.qmetric === activeQMetric));
  document.querySelectorAll('.q-view-btn').forEach(b => b.classList.toggle('active', b.dataset.qview === activeQView));

  // Compute status pill (chronologically resolve absolute latest quarter)
  const allLatestQuarters = activeQData.map(i => i.history[0]?.quarter).filter(Boolean);
  allLatestQuarters.sort((a, b) => parseQuarterKey(b) - parseQuarterKey(a));
  const latestQ = allLatestQuarters[0] || 'Q3 2082';
  const updatedCount = activeQData.filter(i => i.history[0]?.quarter === latestQ).length;
  const pendingCount = activeQData.length - updatedCount;

  const dot = pendingCount > 0 ? '<span class="asof-dot blinking"></span>' : '<span class="asof-dot"></span>';
  const statusEl = document.getElementById('dataAsOfQuarterly');
  if (statusEl) statusEl.innerHTML = `${dot}${fmtQuarterLabel(latestQ)} Disclosures · ${updatedCount} Updated, ${pendingCount} Pending`;

  // Toggle Data View vs Chart View
  const tableContainer = document.getElementById('qTableView');
  const chartContainer = document.getElementById('qChartView');

  if (activeQView === 'data') {
    if (tableContainer) tableContainer.style.display = 'block';
    if (chartContainer) chartContainer.style.display = 'none';
    renderQuarterlyTable(category, activeQData, cfg, latestQ);
  } else {
    if (tableContainer) tableContainer.style.display = 'none';
    if (chartContainer) chartContainer.style.display = 'block';
    renderQuarterlyChart(category, activeQData, cfg, latestQ);
  }
}

function cycleQSortDir(col) {
  if (qSortState.col !== col) {
    qSortState.col = col;
    qSortState.dir = 'desc';
  } else if (qSortState.dir === 'desc') {
    qSortState.dir = 'asc';
  } else {
    qSortState.col = null;
    qSortState.dir = null;
  }
}

function qSortArrow(col) {
  if (qSortState.col !== col) return '<span class="sort-arrow">↕</span>';
  return `<span class="sort-arrow">${qSortState.dir === 'desc' ? '↓' : '↑'}</span>`;
}

function renderQuarterlyTable(category, qData, cfg, latestQ) {
  const container = document.getElementById('qTableView');
  if (!container) return;

  let items = qData.filter(i => !i.inactive);

  if (qSortState.col) {
    items.sort((a, b) => {
      const aCurr = a.history[0] || {};
      const bCurr = b.history[0] || {};
      let va = 0, vb = 0;

      if (qSortState.col === 'name') {
        va = a.name.toLowerCase();
        vb = b.name.toLowerCase();
        if (va < vb) return qSortState.dir === 'asc' ? -1 : 1;
        if (va > vb) return qSortState.dir === 'asc' ? 1 : -1;
        return 0;
      } else if (qSortState.col === 'quarter') {
        va = parseQuarterKey(aCurr.quarter);
        vb = parseQuarterKey(bCurr.quarter);
        return qSortState.dir === 'desc' ? vb - va : va - vb;
      } else {
        va = aCurr[qSortState.col] !== undefined ? aCurr[qSortState.col] : -9999;
        vb = bCurr[qSortState.col] !== undefined ? bCurr[qSortState.col] : -9999;
        return qSortState.dir === 'desc' ? vb - va : va - vb;
      }
    });
  } else {
    items.sort((a,b) => a.name.localeCompare(b.name));
  }

  const isMultiCap = (activeQMetric === 'car');

  let rowsHTML = '';
  items.forEach(inst => {
    const curr = inst.history[0] || {};
    const prev = inst.history[1] || {};

    const isStale = curr.quarter && curr.quarter !== latestQ;
    const statusDot = isStale 
      ? `<span class="status-dot-indicator yellow" title="${fmtQuarterLabel(latestQ)} pending — displaying ${fmtQuarterLabel(curr.quarter)}"></span>` 
      : `<span class="status-dot-indicator green" title="${fmtQuarterLabel(latestQ)} disclosure up to date"></span>`;
    const rowClass = isStale ? ' class="stale-row"' : '';
    const dateClass = isStale ? 'rate-date stale-date' : 'rate-date latest-date';

    let auditBadge = '';
    if (curr.audited === true) {
      auditBadge = ` <span class="stale-month-badge" style="background:#E8F5E9;color:#2E7D32;border-color:rgba(46,125,50,0.3)">Audited</span>`;
    }

    if (isMultiCap) {
      const carCls = curr.car !== undefined && curr.car !== null && curr.car < 0 ? 'rate-value neg-rate' : 'rate-value';
      const tier1Cls = curr.tier1 !== undefined && curr.tier1 !== null && curr.tier1 < 0 ? 'rate-value neg-rate' : 'rate-value';
      const cet1Cls = curr.cet1 !== undefined && curr.cet1 !== null && curr.cet1 < 0 ? 'rate-value neg-rate' : 'rate-value';
      const carVal = curr.car !== undefined && curr.car !== null ? fmtRate(curr.car) : '—';
      const tier1Val = curr.tier1 !== undefined && curr.tier1 !== null ? fmtRate(curr.tier1) : '—';
      const cet1Val = curr.cet1 !== undefined && curr.cet1 !== null ? fmtRate(curr.cet1) : '—';

      rowsHTML += `
        <tr${rowClass}>
          <td>
            <div class="inst-cell">
              ${renderLogoHTML(inst)}
              <div class="inst-name">${inst.name}${statusDot}</div>
            </div>
          </td>
          <td class="num"><span class="${carCls}">${carVal}</span></td>
          <td class="num"><span class="${tier1Cls}">${tier1Val}</span></td>
          <td class="num"><span class="${cet1Cls}">${cet1Val}</span></td>
          <td class="num"><span class="${dateClass}">${fmtQuarterLabel(curr.quarter)}${auditBadge}</span></td>
          <td style="text-align:right">
            <div class="inst-actions">
              ${inst.website ? `
              <a class="inst-site-btn" href="${inst.website}" target="_blank" rel="noopener" title="Visit Official Website of ${inst.name}">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                  <circle cx="12" cy="12" r="10"></circle>
                  <line x1="2" y1="12" x2="22" y2="12"></line>
                  <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"></path>
                </svg>
              </a>` : ''}
              <button class="history-btn" data-qhist-cat="${category}" data-qhist-id="${inst.id}" title="View Quarterly History">
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" style="display:block;margin:auto;">
                  <circle cx="12" cy="12" r="10"></circle>
                  <polyline points="12 6 12 12 16 14"></polyline>
                  <path d="M3.51 9a9 9 0 0 1 14.85-3.36L21 8M21 3v5h-5"></path>
                </svg>
              </button>
            </div>
          </td>
        </tr>`;
    } else {
      const val = curr[activeQMetric] !== undefined ? curr[activeQMetric] : null;
      const valCls = val !== null && val < 0 ? 'rate-value neg-rate' : 'rate-value';

      // QoQ calculation
      let qoqHTML = '<span style="color:var(--slate)">—</span>';
      if (val !== null && prev && prev[activeQMetric] !== undefined && prev[activeQMetric] !== null) {
        const diff = val - prev[activeQMetric];
        qoqHTML = calcQuarterDeltaBadge(diff, activeQMetric);
      }

      // YoY calculation
      let yoyHTML = '<span style="color:var(--slate)">—</span>';
      const qMatch = (curr.quarter || '').match(/(Q[1-4])\s*(\d{4})/i) || (curr.quarter || '').match(/(\d{4})\s*(Q[1-4])/i);
      if (val !== null && qMatch) {
        let qNum = qMatch[1].toUpperCase();
        let year = parseInt(qMatch[2]);
        if (/^\d{4}$/.test(qMatch[1])) {
          year = parseInt(qMatch[1]);
          qNum = qMatch[2].toUpperCase();
        }
        const yoyRecord = inst.history.find(h => {
          if (!h.quarter) return false;
          const hm = h.quarter.match(/(Q[1-4])\s*(\d{4})/i) || h.quarter.match(/(\d{4})\s*(Q[1-4])/i);
          if (!hm) return false;
          let hQNum = hm[1].toUpperCase();
          let hYear = parseInt(hm[2]);
          if (/^\d{4}$/.test(hm[1])) {
            hYear = parseInt(hm[1]);
            hQNum = hm[2].toUpperCase();
          }
          return hQNum === qNum && hYear === year - 1;
        });

        if (yoyRecord && yoyRecord[activeQMetric] !== undefined && yoyRecord[activeQMetric] !== null) {
          const diff = val - yoyRecord[activeQMetric];
          yoyHTML = calcQuarterDeltaBadge(diff, activeQMetric);
        }
      }

      rowsHTML += `
        <tr${rowClass}>
          <td>
            <div class="inst-cell">
              ${renderLogoHTML(inst)}
              <div class="inst-name">${inst.name}${statusDot}</div>
            </div>
          </td>
          <td class="num"><span class="${valCls}">${val !== null ? fmtRate(val) : '—'}</span></td>
          <td class="num">${qoqHTML}</td>
          <td class="num">${yoyHTML}</td>
          <td class="num"><span class="${dateClass}">${fmtQuarterLabel(curr.quarter)}${auditBadge}</span></td>
          <td style="text-align:right">
            <div class="inst-actions">
              ${inst.website ? `
              <a class="inst-site-btn" href="${inst.website}" target="_blank" rel="noopener" title="Visit Official Website of ${inst.name}">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                  <circle cx="12" cy="12" r="10"></circle>
                  <line x1="2" y1="12" x2="22" y2="12"></line>
                  <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"></path>
                </svg>
              </a>` : ''}
              <button class="history-btn" data-qhist-cat="${category}" data-qhist-id="${inst.id}" title="View Quarterly History">
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" style="display:block;margin:auto;">
                  <circle cx="12" cy="12" r="10"></circle>
                  <polyline points="12 6 12 12 16 14"></polyline>
                  <path d="M3.51 9a9 9 0 0 1 14.85-3.36L21 8M21 3v5h-5"></path>
                </svg>
              </button>
            </div>
          </td>
        </tr>`;
    }
  });

  const theadHTML = isMultiCap ? `
    <tr>
      <th class="sortable-th${qSortState.col==='name'?' sort-active':''}" data-qsort="name">Institution ${qSortArrow('name')}</th>
      <th class="num sortable-th${qSortState.col==='car'?' sort-active':''}" data-qsort="car">Capital Fund (CAR) ${qSortArrow('car')}</th>
      <th class="num sortable-th${qSortState.col==='tier1'?' sort-active':''}" data-qsort="tier1">Tier 1 Capital ${qSortArrow('tier1')}</th>
      <th class="num sortable-th${qSortState.col==='cet1'?' sort-active':''}" data-qsort="cet1">CET 1 Capital ${qSortArrow('cet1')}</th>
      <th class="num sortable-th${qSortState.col==='quarter'?' sort-active':''}" data-qsort="quarter">Reporting Quarter ${qSortArrow('quarter')}</th>
      <th></th>
    </tr>` : `
    <tr>
      <th class="sortable-th${qSortState.col==='name'?' sort-active':''}" data-qsort="name">Institution ${qSortArrow('name')}</th>
      <th class="num sortable-th${qSortState.col===activeQMetric?' sort-active':''}" data-qsort="${activeQMetric}">${cfg.label} ${qSortArrow(activeQMetric)}</th>
      <th class="num">QoQ Change</th>
      <th class="num">YoY Change</th>
      <th class="num sortable-th${qSortState.col==='quarter'?' sort-active':''}" data-qsort="quarter">Reporting Quarter ${qSortArrow('quarter')}</th>
      <th></th>
    </tr>`;

  container.innerHTML = `
    <div class="section-head">
      <div>
        <h1>${CATEGORY_LABELS[category]}s — ${cfg.fullName}</h1>
        <div class="section-sub">${cfg.description}</div>
      </div>
      <div class="search-box"><input type="text" placeholder="Search bank…" data-search-q="${category}"></div>
    </div>
    <div class="rate-table-wrap">
      <table class="rate-table">
        <thead>${theadHTML}</thead>
        <tbody>${rowsHTML || '<tr><td colspan="6" style="text-align:center;padding:36px;color:var(--slate)">No quarterly data reported yet for this category.</td></tr>'}</tbody>
      </table>
    </div>`;

  const searchInput = container.querySelector('[data-search-q]');
  if (searchInput) {
    searchInput.addEventListener('input', e => {
      const q = e.target.value.trim().toLowerCase();
      container.querySelectorAll('tbody tr').forEach(r => {
        const name = r.querySelector('.inst-name').textContent.toLowerCase();
        r.style.display = name.includes(q) ? '' : 'none';
      });
    });
  }

  // Attach column sort handlers
  container.querySelectorAll('[data-qsort]').forEach(th => {
    th.addEventListener('click', () => {
      cycleQSortDir(th.dataset.qsort);
      renderQuarterlyTable(category, qData, cfg, latestQ);
    });
  });

  // Attach History button click handlers
  container.querySelectorAll('[data-qhist-id]').forEach(btn => {
    btn.addEventListener('click', () => {
      showQuarterlyHistory(btn.dataset.qhistCat, btn.dataset.qhistId);
    });
  });
}

function showQuarterlyHistory(category, instId) {
  const qData = (QUARTERLY_DATA && QUARTERLY_DATA[category]) || [];
  const inst = qData.find(i => i.id === instId);
  if (!inst) return;

  const dataContainer = document.getElementById('qDataContainer');
  const controlsHeader = document.getElementById('qControlsHeader');
  const historyView = document.getElementById('qHistoryView');

  if (dataContainer) dataContainer.style.display = 'none';
  if (controlsHeader) controlsHeader.style.display = 'none';
  if (historyView) historyView.style.display = 'block';

  const logoHTML = renderLogoHTML(inst, 'hist-logo-large');
  document.getElementById('qHistBankName').innerHTML = `<div class="inst-cell" style="gap:14px">${logoHTML}<div><span style="font-family:'Fraunces',serif;font-size:24px">${inst.name}</span></div></div>`;
  document.getElementById('qHistBankCat').textContent = `${CATEGORY_LABELS[category]} — Quarterly Financial History across Key Indicators`;

  const latestQ = inst.history[0]?.quarter || 'Q3 2082';
  document.getElementById('qHistLatestQuarter').textContent = `${fmtQuarterLabel(latestQ)} Disclosures`;

  const tbody = document.getElementById('qHistTbody');
  if (!tbody) return;

  const fmtHistCell = v => {
    if (v === undefined || v === null) return '—';
    const cls = v < 0 ? 'rate-value neg-rate' : 'rate-value';
    return `<span class="${cls}">${fmtRate(v)}</span>`;
  };

  let rowsHTML = '';
  inst.history.forEach(curr => {
    let auditBadge = '';
    if (curr.audited === true) {
      auditBadge = ` <span class="stale-month-badge" style="background:#E8F5E9;color:#2E7D32;border-color:rgba(46,125,50,0.3)">Audited</span>`;
    }

    rowsHTML += `
      <tr>
        <td><strong style="font-family:'IBM Plex Mono',monospace;font-size:13.5px">${fmtQuarterLabel(curr.quarter)}</strong>${auditBadge}</td>
        <td class="num">${fmtHistCell(curr.npl)}</td>
        <td class="num">${fmtHistCell(curr.car)}</td>
        <td class="num">${fmtHistCell(curr.tier1)}</td>
        <td class="num">${fmtHistCell(curr.cet1)}</td>
        <td class="num">${fmtHistCell(curr.cd_ratio)}</td>
        <td class="num">${fmtHistCell(curr.cost_of_fund)}</td>
        <td class="num">${fmtHistCell(curr.llp_npl)}</td>
        <td class="num">${fmtHistCell(curr.roe)}</td>
        <td class="num">${fmtHistCell(curr.roa)}</td>
      </tr>`;
  });

  tbody.innerHTML = rowsHTML;
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function hideQuarterlyHistory() {
  const dataContainer = document.getElementById('qDataContainer');
  const controlsHeader = document.getElementById('qControlsHeader');
  const historyView = document.getElementById('qHistoryView');

  if (historyView) historyView.style.display = 'none';
  if (dataContainer) dataContainer.style.display = 'block';
  if (controlsHeader) controlsHeader.style.display = 'flex';
}

function renderQuarterlyChart(category, qData, cfg, latestQ) {
  const titleEl = document.getElementById('qChartTitle');
  const subEl = document.getElementById('qChartSub');
  if (titleEl) titleEl.textContent = `${CATEGORY_LABELS[category]}s — ${cfg.fullName}`;
  if (subEl) subEl.textContent = `Institutional ${cfg.label} comparison`;

  // Sync active chart sort button
  document.querySelectorAll('[data-qchart-sort]').forEach(b => b.classList.toggle('active', b.dataset.qchartSort === qChartSortDir));

  const svg = document.getElementById('qChartSvg');
  if (!svg) return;

  const validItems = qData.filter(i => !i.inactive && !i.excludeFromAvg && !i.problematic && i.history[0] && i.history[0][activeQMetric] !== undefined && i.history[0][activeQMetric] !== null);

  if (qChartSortDir === 'asc') {
    validItems.sort((a,b) => (a.history[0][activeQMetric] || 0) - (b.history[0][activeQMetric] || 0));
  } else if (qChartSortDir === 'name') {
    validItems.sort((a,b) => a.name.localeCompare(b.name));
  } else {
    validItems.sort((a,b) => (b.history[0][activeQMetric] || 0) - (a.history[0][activeQMetric] || 0));
  }

  const chartW = chartWidth(svg);
  const isMobile = chartW < 640;
  const leftPad = isMobile ? 180 : 300;
  const rightPad = 90;
  const topPad = 35;
  const bottomPad = 30;
  const padding = { top: topPad, right: rightPad, bottom: bottomPad, left: leftPad };
  const innerW = Math.max(chartW - padding.left - padding.right, 140);
  const rowHeight = 36;
  const chartH = Math.max(validItems.length * rowHeight + padding.top + padding.bottom, 200);

  svg.setAttribute('width', chartW);
  svg.setAttribute('height', chartH);
  svg.style.height = chartH + 'px';

  const values = validItems.map(i => i.history[0][activeQMetric]);
  const avgVal = values.length ? values.reduce((s, v) => s + v, 0) / values.length : 0;
  const rawMin = values.length ? Math.min(...values) : 0;
  const rawMax = values.length ? Math.max(...values) : 10;
  const hasNegative = rawMin < 0;

  // Dedicated gutter for negative labels so they never collide with the institution names column
  const negGutter = hasNegative ? (isMobile ? 56 : 70) : 0;
  const plotStartX = padding.left + negGutter;
  const plotW = Math.max(innerW - negGutter, 80);

  let xScale, zeroX;
  if (hasNegative) {
    const minVal = rawMin;
    const maxVal = Math.max(rawMax, 10);
    const valSpan = (maxVal - minVal) || 1;
    xScale = val => plotStartX + ((val - minVal) / valSpan) * plotW;
    zeroX = xScale(0);
  } else {
    const maxVal = Math.max(rawMax, avgVal * 1.15, 10);
    xScale = val => padding.left + (val / maxVal) * innerW;
    zeroX = padding.left;
  }

  let elements = '';

  // Zero axis baseline when there are negative values
  if (hasNegative) {
    elements += `<line x1="${zeroX.toFixed(1)}" y1="${padding.top - 12}" x2="${zeroX.toFixed(1)}" y2="${chartH - padding.bottom + 4}" stroke="var(--ink)" stroke-width="1.5" stroke-opacity="0.3"/>`;
    elements += `<text x="${zeroX.toFixed(1)}" y="${chartH - padding.bottom + 18}" fill="var(--slate)" font-size="10.5" font-weight="600" text-anchor="middle" font-family="IBM Plex Mono, monospace">0.00%</text>`;
  }

  // Average line
  if (validItems.length > 0) {
    const avgX = xScale(avgVal);
    elements += `<line x1="${avgX.toFixed(1)}" y1="${padding.top - 10}" x2="${avgX.toFixed(1)}" y2="${chartH - padding.bottom}" stroke="var(--gold)" stroke-width="1.8" stroke-dasharray="4 4" opacity="0.9"/>`;
    elements += `<text x="${avgX.toFixed(1)}" y="${padding.top - 16}" fill="var(--gold)" font-size="11" font-weight="700" text-anchor="middle" font-family="IBM Plex Mono, monospace">Avg: ${fmtRate(avgVal)}</text>`;
  }

  validItems.forEach((inst, idx) => {
    const y = padding.top + idx * rowHeight + 16;
    const val = inst.history[0][activeQMetric];
    let displayName = inst.name;
    if (isMobile && displayName.length > 20) {
      displayName = displayName.slice(0, 19) + '…';
    }

    elements += `<text x="${padding.left - 16}" y="${y + 5}" fill="var(--ink)" font-size="${isMobile ? '11' : '12'}" font-weight="600" text-anchor="end" font-family="Fraunces, serif">${displayName}</text>`;

    if (val >= 0) {
      const barX = zeroX;
      const barW = Math.max(xScale(val) - zeroX, 2);
      elements += `<rect x="${barX.toFixed(1)}" y="${y - 8}" width="${barW.toFixed(1)}" height="14" rx="3" fill="var(--cb)" opacity="0.88"/>`;
      elements += `<text x="${(barX + barW + 8).toFixed(1)}" y="${y + 4}" fill="var(--ink)" font-size="12" font-weight="700" font-family="IBM Plex Mono, monospace">${fmtRate(val)}</text>`;
    } else {
      const barX = xScale(val);
      const barW = Math.max(zeroX - barX, 2);
      elements += `<rect x="${barX.toFixed(1)}" y="${y - 8}" width="${barW.toFixed(1)}" height="14" rx="3" fill="var(--neg-color, #DC2626)" opacity="0.88"/>`;
      elements += `<text x="${(barX - 8).toFixed(1)}" y="${y + 4}" fill="var(--neg-color, #DC2626)" font-size="12" font-weight="700" text-anchor="end" font-family="IBM Plex Mono, monospace">${fmtRate(val)}</text>`;
    }
  });

  svg.innerHTML = elements;
}

/* ---- Page navigation ---- */
function navigateTo(page, opts = {}) {
  if (page === 'dashboard' && !ENABLED_PAGES.home) {
    page = 'base_rate_spread';
  }
  if (page === 'quarterly_indicators' && !ENABLED_PAGES.quarterly_indicators) {
    page = 'base_rate_spread';
  }
  currentPage = page;

  document.querySelectorAll('.nav-link').forEach(l => {
    const isMatch = l.dataset.page === page ||
      (l.dataset.page === 'base_rate_spread' && (page === 'base_rate' || page === 'interest_spread' || page === 'base_rate_spread'));
    l.classList.toggle('active', isMatch);
  });

  const isDataPage = page === 'base_rate' || page === 'interest_spread' || page === 'base_rate_spread';
  const isQuarterlyPage = page === 'quarterly_indicators';
  const isMacroPage = page === 'macro';
  const isCircularsPage = page === 'circulars';
  const isArticlesPage = page === 'articles';
  const isComingSoon = page === 'npl' || page === 'capital_adequacy' || page === 'loans_deposits';
  const histView = document.getElementById('historyView');
  const histActive = histView ? histView.classList.contains('active') : false;

  const pageDash = document.getElementById('pageDashboard');
  if (pageDash) pageDash.classList.toggle('active', page === 'dashboard');
  const pageData = document.getElementById('pageData');
  if (pageData) pageData.classList.toggle('active', isDataPage);
  if (document.getElementById('pageQuarterly')) {
    document.getElementById('pageQuarterly').classList.toggle('active', isQuarterlyPage);
  }
  const pageMacro = document.getElementById('pageMacro');
  if (pageMacro) pageMacro.classList.toggle('active', isMacroPage);
  const pageCirculars = document.getElementById('pageCirculars');
  if (pageCirculars) pageCirculars.classList.toggle('active', isCircularsPage);
  const pageArticles = document.getElementById('pageArticles');
  if (pageArticles) pageArticles.classList.toggle('active', isArticlesPage);
  const pageCS = document.getElementById('pageComingSoon');
  if (pageCS) pageCS.classList.toggle('active', isComingSoon);

  const subNav = document.getElementById('subNav');
  if (subNav) subNav.style.display = (isDataPage && !histActive) ? '' : 'none';

  if (page === 'dashboard') {
    renderDashboard();
  } else if (isDataPage) {
    if (histView) {
      histView.classList.remove('active');
      histView.style.display = 'none';
    }
    const brDataContainer = document.getElementById('brDataContainer');
    if (brDataContainer) brDataContainer.style.display = 'block';
    const brControlsHeader = document.getElementById('brControlsHeader');
    if (brControlsHeader) brControlsHeader.style.display = 'flex';
    if (subNav) subNav.style.display = '';
    applyIndicatorUI(page);
    setActiveSubTab(activeSubTab || 'commercial_banks', { pushState: false });
    applyBRViewVisibility(activeSubTab || 'commercial_banks');
  } else if (isQuarterlyPage) {
    renderQuarterlyView(activeQCat || 'commercial_banks');
  } else if (isMacroPage) {
    renderMacroDetailPage();
  } else if (isCircularsPage) {
    renderCircularsList(circularSearchQuery);
    if (opts.circularSlug) {
      openCircular(opts.circularSlug, { pushState: false });
    } else {
      closeCircular({ pushState: false });
    }
  } else if (isArticlesPage) {
    if (opts.articleSlug) {
      openArticle(opts.articleSlug, { pushState: false });
    } else {
      closeArticle({ pushState: false });
      renderArticlesList(activeArticleFilter, articleSearchQuery);
    }
  } else if (isComingSoon) {
    const labels = { npl: 'NPL data', capital_adequacy: 'Capital Adequacy data', loans_deposits: 'Loans & Deposits data' };
    const csTitle = document.getElementById('comingSoonTitle');
    if (csTitle) csTitle.textContent = page === 'loans_deposits' ? 'Loans & Deposits' : 'Coming Soon';
    const csLabel = document.getElementById('comingSoonLabel');
    if (csLabel) csLabel.textContent = labels[page] || 'this data';
  }

  if (opts.pushState !== false && (page === 'dashboard' || isDataPage || isQuarterlyPage || isMacroPage || isCircularsPage || isArticlesPage)) {
    const articleSlugParam = (isArticlesPage && document.getElementById('articleDetailView') && document.getElementById('articleDetailView').style.display !== 'none') ? activeArticleSlug : null;
    const circularSlugParam = (isCircularsPage && document.getElementById('circularDetailView') && document.getElementById('circularDetailView').style.display !== 'none') ? activeCircularSlug : null;
    const itemSlugParam = isCircularsPage ? (opts.circularSlug || circularSlugParam) : (opts.articleSlug || articleSlugParam);
    const url = urlForPage(page, page === 'quarterly_indicators' ? activeQCat : activeSubTab, itemSlugParam);
    if (location.pathname !== url) history.pushState(null, '', url);
  }

  if (opts.hash) {
    setTimeout(() => {
      document.getElementById(opts.hash)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  } else {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
}

/* ========= ARTICLES / INSIGHTS ENGINE ========= */
function attachArticleRowListeners(scopeEl = document) {
  scopeEl.querySelectorAll('.article-list-row, .article-card').forEach(row => {
    row.addEventListener('click', e => {
      if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
        e.preventDefault();
        openArticle(row.dataset.slug);
      }
    });
  });
}

function renderArticlesList(filter = 'all', query = '') {
  activeArticleFilter = filter;
  articleSearchQuery = query;

  const grid = document.getElementById('articlesGrid');
  if (!grid) return;

  const q = (query || '').trim().toLowerCase();
  const filtered = (ARTICLES_DATA || []).filter(art => {
    const matchesFilter = (filter === 'all' || art.category_slug === filter);
    const matchesQuery = !q || (
      (art.title && art.title.toLowerCase().includes(q)) ||
      (art.excerpt && art.excerpt.toLowerCase().includes(q)) ||
      (art.category && art.category.toLowerCase().includes(q))
    );
    return matchesFilter && matchesQuery;
  });

  if (filtered.length === 0) {
    if (!ARTICLES_DATA || ARTICLES_DATA.length === 0) {
      const existingRows = grid.querySelectorAll('.article-list-row, .article-card');
      if (existingRows.length > 0) {
        attachArticleRowListeners(grid);
        return;
      }
    }
    grid.innerHTML = `
      <div style="padding: 44px 24px; text-align: center;">
        <div style="font-size: 26px; margin-bottom: 8px;">🔍</div>
        <div style="font-family: 'Fraunces', serif; font-size: 19px; color: var(--ink); margin-bottom: 6px;">No articles found</div>
        <div style="font-size: 13.5px; color: var(--slate);">Try clearing your search query.</div>
      </div>
    `;
    return;
  }

  grid.innerHTML = filtered.map(art => renderArticleCard(art)).join('');
  attachArticleRowListeners(grid);
}

function renderArticleCard(art) {
  const slug = esc(art.slug);
  return `
    <a class="article-list-row" data-slug="${slug}" href="/articles/${slug}/">
      <div class="article-row-main">
        <h2 class="article-row-title">${esc(art.title)}</h2>
        <p class="article-row-excerpt">${esc(art.excerpt)}</p>
      </div>
      <div class="article-row-meta">
        <span class="article-row-time">${esc(art.read_time)}</span>
        <span class="article-row-arrow" aria-hidden="true">→</span>
      </div>
    </a>
  `;
}

function openArticle(slug, opts = {}) {
  const art = (ARTICLES_DATA || []).find(a => a.slug === slug || a.id === slug);
  if (!art) {
    navigateTo('articles');
    return;
  }

  activeArticleSlug = art.slug;
  const listEl = document.getElementById('articlesListView');
  const detailEl = document.getElementById('articleDetailView');
  const contentEl = document.getElementById('articleReaderContent');

  if (listEl) listEl.style.display = 'none';
  if (detailEl) detailEl.style.display = 'block';

  let takeawaysHtml = '';
  if (art.takeaways && art.takeaways.length > 0) {
    takeawaysHtml = `
      <div class="article-takeaways-box">
        <div class="article-takeaways-title">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--gold)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M14 9V5a3 3 0 0 0-3-3l-4 9v11h11.28a2 2 0 0 0 2-1.7l1.38-9a2 2 0 0 0-2-2.3zM7 22H4a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2h3"></path></svg>
          Key Takeaways
        </div>
        <ul>
          ${art.takeaways.map(t => `<li>${esc(t)}</li>`).join('')}
        </ul>
      </div>
    `;
  }

  const tagClass = art.category_slug || 'banking-guides';

  const alreadyRendered = Boolean(contentEl && contentEl.querySelector('#verticalTimeline') && slug === 'development-of-banking-in-nepal');

  if (contentEl && !alreadyRendered) {
    contentEl.classList.toggle('has-timeline-layout', Boolean(art.content && art.content.includes('article-timeline-layout')));
    contentEl.innerHTML = `
      <div class="article-reader-header">
        <div class="article-reader-meta">
          <span class="article-tag ${esc(tagClass)}">${esc(art.category)}</span>
        </div>
        <h1 class="article-reader-title">${esc(art.title)}</h1>
        <div class="article-reader-subinfo">
          <span>${esc(art.read_time || '')}</span>
        </div>
      </div>

      ${takeawaysHtml}

      <div class="article-body">
        ${art.content}
      </div>

      <div class="article-footer-nav">
        <button class="back-link" id="articleBottomBackBtn" style="margin-bottom:0">Back to all articles</button>
        <button class="article-share-btn" id="articleShareBtn">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="18" cy="5" r="3"></circle><circle cx="6" cy="12" r="3"></circle><circle cx="18" cy="19" r="3"></circle><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"></line><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"></line></svg>
          <span>Share / Copy Link</span>
        </button>
      </div>
    `;
  }

  document.getElementById('articleBottomBackBtn')?.addEventListener('click', () => closeArticle());
  document.getElementById('articleShareBtn')?.addEventListener('click', () => {
    const shareUrl = `${window.location.origin}/articles/${art.slug}/`;
    if (navigator.clipboard) {
      navigator.clipboard.writeText(shareUrl).then(() => {
        const btnSpan = document.querySelector('#articleShareBtn span');
        if (btnSpan) {
          const prev = btnSpan.textContent;
          btnSpan.textContent = 'Link Copied!';
          setTimeout(() => { btnSpan.textContent = prev; }, 2000);
        }
      });
    }
  });

  if (contentEl && contentEl.querySelector('#verticalTimeline')) {
    initInteractiveTimeline();
  }

  if (opts.pushState !== false) {
    const url = urlForPage('articles', null, art.slug);
    if (location.pathname !== url) history.pushState(null, '', url);
  }

  window.scrollTo({ top: 0, behavior: 'smooth' });
}

/* ========= INTERACTIVE VERTICAL TIMELINE CONTROLLER ========= */
window.toggleTimelineDeepDive = function(btn) {
  if (!btn) return;
  const now = Date.now();
  if (btn._lastToggle && (now - btn._lastToggle) < 300) return;
  btn._lastToggle = now;

  const item = btn.closest('.v-timeline-item');
  if (!item) return;
  const isExp = item.classList.toggle('expanded');
  const expBtn = item.querySelector('.v-expand-btn');
  if (expBtn) {
    expBtn.textContent = isExp ? 'Minimize ▲' : 'Read Deep Dive ▼';
    expBtn.style.borderColor = isExp ? 'var(--gold, #c9a961)' : '';
    expBtn.style.color = isExp ? 'var(--gold, #c9a961)' : '';
    expBtn.style.background = isExp ? 'rgba(201, 169, 97, 0.12)' : '';
  }
  const details = item.querySelector('.v-timeline-details');
  if (details) {
    if (isExp) {
      details.style.maxHeight = '10000px';
      details.style.opacity = '1';
      details.style.display = 'block';
      details.style.marginTop = '16px';
      details.style.paddingTop = '16px';
      details.style.borderTop = '1px dashed var(--line, #e2e8f0)';
    } else {
      details.style.maxHeight = '0px';
      details.style.opacity = '0';
      details.style.display = 'none';
      details.style.marginTop = '0px';
      details.style.paddingTop = '0px';
      details.style.borderTop = 'none';
    }
  }
};

window.toggleAllDeepDives = function(btn) {
  if (!btn) return;
  const now = Date.now();
  if (btn._lastToggle && (now - btn._lastToggle) < 300) return;
  btn._lastToggle = now;

  const timeline = document.getElementById('verticalTimeline');
  if (!timeline) return;
  const items = Array.from(timeline.querySelectorAll('.v-timeline-item'));
  const isExpanding = !timeline.classList.contains('all-expanded');
  timeline.classList.toggle('all-expanded', isExpanding);
  items.forEach(item => {
    item.classList.toggle('expanded', isExpanding);
    const expBtn = item.querySelector('.v-expand-btn');
    if (expBtn) {
      expBtn.textContent = isExpanding ? 'Minimize ▲' : 'Read Deep Dive ▼';
      expBtn.style.borderColor = isExpanding ? 'var(--gold, #c9a961)' : '';
      expBtn.style.color = isExpanding ? 'var(--gold, #c9a961)' : '';
      expBtn.style.background = isExpanding ? 'rgba(201, 169, 97, 0.12)' : '';
    }
    const details = item.querySelector('.v-timeline-details');
    if (details) {
      if (isExpanding) {
        details.style.maxHeight = '10000px';
        details.style.opacity = '1';
        details.style.display = 'block';
        details.style.marginTop = '16px';
        details.style.paddingTop = '16px';
        details.style.borderTop = '1px dashed var(--line, #e2e8f0)';
      } else {
        details.style.maxHeight = '0px';
        details.style.opacity = '0';
        details.style.display = 'none';
        details.style.marginTop = '0px';
        details.style.paddingTop = '0px';
        details.style.borderTop = 'none';
      }
    }
  });
  if (btn) btn.textContent = isExpanding ? 'Collapse All Details ▴' : 'Expand All Details ▾';
};

// Global delegation only for elements without inline onclick
document.addEventListener('click', (e) => {
  const expandBtn = e.target.closest('.v-expand-btn');
  if (expandBtn && !expandBtn.hasAttribute('onclick')) {
    e.stopPropagation();
    window.toggleTimelineDeepDive(expandBtn);
    return;
  }
  const toggleAllBtn = e.target.closest('#btnToggleAllDeepDives, .v-mini-toggle-all');
  if (toggleAllBtn && !toggleAllBtn.hasAttribute('onclick')) {
    e.stopPropagation();
    window.toggleAllDeepDives(toggleAllBtn);
    return;
  }
});

function initInteractiveTimeline() {
  const timeline = document.getElementById('verticalTimeline');
  if (!timeline) return;

  const items = Array.from(timeline.querySelectorAll('.v-timeline-item'));
  const miniBar = document.getElementById('miniTimelineBar');
  const miniFill = document.getElementById('miniTrackFill');
  const checkpoints = Array.from(document.querySelectorAll('#miniCheckpoints .v-checkpoint-node, #miniCheckpoints .checkpoint-node'));

  // Ensure card header cursor
  items.forEach(item => {
    const cardHeader = item.querySelector('.v-card-header');
    if (cardHeader) {
      cardHeader.style.cursor = 'default';
    }
  });

  function updateCheckpoints(activeIdx, progressPct) {
    checkpoints.forEach((node, idx) => {
      node.classList.toggle('active', idx === activeIdx);
      node.classList.toggle('passed', idx < activeIdx);
    });

    if (miniFill) {
      const pct = Math.min(Math.max(progressPct, 0), 100);
      const isMobile = window.innerWidth <= 860;
      if (isMobile) {
        miniFill.style.width = `${pct}%`;
        miniFill.style.height = '100%';
      } else {
        miniFill.style.height = `${pct}%`;
        miniFill.style.width = '100%';
      }
    }
  }

  // Click on checkpoint node to smooth scroll
  checkpoints.forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      const targetId = btn.dataset.target;
      const targetEl = document.getElementById(targetId);
      if (targetEl) {
        targetEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
        targetEl.classList.add('active-highlight');
        setTimeout(() => targetEl.classList.remove('active-highlight'), 1800);
      }
    });
  });

  // Scrollspy & Continuous Progress Calculation
  if (window._timelineScrollHandler) {
    window.removeEventListener('scroll', window._timelineScrollHandler);
    window._timelineScrollHandler = null;
  }

  let _scrollSpyTicking = false;
  window._timelineScrollHandler = () => {
    if (!_scrollSpyTicking) {
      window.requestAnimationFrame(() => {
        if (miniBar) {
          miniBar.classList.toggle('scrolled', window.scrollY > 100);
        }

        const focalLine = 190;
        const visibleItems = items.filter(it => !it.classList.contains('hidden'));
        const n = visibleItems.length;

        let activeIdx = 0;
        let progressPct = 0;

        if (n > 0) {
          const firstRect = visibleItems[0].getBoundingClientRect();
          const lastRect = visibleItems[n - 1].getBoundingClientRect();

          if (firstRect.top > focalLine) {
            activeIdx = 0;
            progressPct = 0;
          } else if (lastRect.top <= focalLine) {
            activeIdx = n - 1;
            progressPct = 100;
          } else {
            for (let i = 0; i < n - 1; i++) {
              const rA = visibleItems[i].getBoundingClientRect();
              const rB = visibleItems[i + 1].getBoundingClientRect();
              if (rA.top <= focalLine && rB.top > focalLine) {
                activeIdx = i;
                const span = rB.top - rA.top;
                const passed = focalLine - rA.top;
                const frac = span > 0 ? Math.min(Math.max(passed / span, 0), 1) : 0;
                progressPct = ((i + frac) / (n - 1)) * 100;
                break;
              }
            }
          }
        }

        updateCheckpoints(activeIdx, progressPct);
        _scrollSpyTicking = false;
      });
      _scrollSpyTicking = true;
    }
  };

  window.addEventListener('scroll', window._timelineScrollHandler, { passive: true });
  // Initial sync
  updateCheckpoints(0, 0);
}

function closeArticle(opts = {}) {
  activeArticleSlug = null;
  if (window._timelineScrollHandler) {
    window.removeEventListener('scroll', window._timelineScrollHandler);
    window._timelineScrollHandler = null;
  }
  const listEl = document.getElementById('articlesListView');
  const detailEl = document.getElementById('articleDetailView');

  if (detailEl) detailEl.style.display = 'none';
  if (listEl) listEl.style.display = 'block';

  if (opts.pushState !== false) {
    const url = urlForPage('articles');
    if (location.pathname !== url) history.pushState(null, '', url);
  }
}

/* ========= CIRCULARS & NO-LOGIN DISCUSSION FORUM ========= */
const FORUM_LOCAL_COMMENTS_KEY = 'bsn_forum_demo_comments_v1';
const FORUM_LOCAL_VOTES_KEY = 'bsn_forum_user_votes_v1';
const FORUM_VOTER_ID_KEY = 'bsn_forum_voter_id';
const FORUM_AUTHOR_KEY = 'bsn_forum_author';

function isLiveForumConfigured() {
  return Boolean(FORUM_CONFIG.supabaseUrl && FORUM_CONFIG.supabaseAnonKey);
}

function getForumVoterToken() {
  let token = localStorage.getItem(FORUM_VOTER_ID_KEY);
  if (!token || token.length < 8) {
    token = (typeof crypto !== 'undefined' && crypto.randomUUID)
      ? crypto.randomUUID()
      : 'v_' + Math.random().toString(36).slice(2) + Date.now().toString(36);
    localStorage.setItem(FORUM_VOTER_ID_KEY, token);
  }
  return token;
}

function getUserForumVotes() {
  try {
    return JSON.parse(localStorage.getItem(FORUM_LOCAL_VOTES_KEY) || '{}') || {};
  } catch (e) {
    return {};
  }
}

function saveUserForumVote(commentId, voteVal) {
  const votes = getUserForumVotes();
  if (voteVal === 0) delete votes[commentId];
  else votes[commentId] = voteVal;
  localStorage.setItem(FORUM_LOCAL_VOTES_KEY, JSON.stringify(votes));
}

function getDemoForumStore() {
  try {
    return JSON.parse(localStorage.getItem(FORUM_LOCAL_COMMENTS_KEY) || '{}') || {};
  } catch (e) {
    return {};
  }
}

function saveDemoForumStore(store) {
  localStorage.setItem(FORUM_LOCAL_COMMENTS_KEY, JSON.stringify(store));
}

function fmtRelativeTime(iso) {
  if (!iso) return '';
  const ts = new Date(iso).getTime();
  if (isNaN(ts)) return '';
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 60) return 'just now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  if (diffSec < 2592000) return `${Math.floor(diffSec / 86400)}d ago`;
  return new Date(ts).toLocaleDateString();
}

function attachCircularRowListeners(scopeEl = document) {
  scopeEl.querySelectorAll('.circular-list-row').forEach(row => {
    row.addEventListener('click', e => {
      if (e.target.closest('a') && (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey)) return;
      e.preventDefault();
      openCircular(row.dataset.cslug);
    });
    row.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openCircular(row.dataset.cslug);
      }
    });
  });
}

function renderCircularRowHTML(circ) {
  const slug = esc(circ.slug);
  const dateTxt = circ.date_nepali || circ.date || '—';
  const noBadge = circ.circular_no ? `<span class="circular-ref-badge">${esc(circ.circular_no)}</span>` : '—';
  const appliesBadge = circ.applies_to ? `<span class="circular-applies-badge">${esc(circ.applies_to)}</span>` : '—';
  return `
    <tr class="circular-list-row" data-cslug="${slug}" tabindex="0" role="button">
      <td data-label="Circular No.">${noBadge}</td>
      <td data-label="Circular Name"><a class="circ-name-link" href="/circulars/${slug}/">${esc(circ.title)}</a></td>
      <td data-label="Applies To">${appliesBadge}</td>
      <td class="num" data-label="Date"><span class="circ-table-date">${esc(dateTxt)}</span></td>
      <td data-label=""><span class="circ-table-arrow" aria-hidden="true">→</span></td>
    </tr>
  `;
}

function syncCircularMobileSelect() {
  const sel = document.getElementById('circularMobileSelect');
  if (!sel || !CIRCULARS_DATA || !CIRCULARS_DATA.length) return;
  if (sel.options.length !== CIRCULARS_DATA.length) {
    sel.innerHTML = CIRCULARS_DATA.map(c => {
      const noPart = c.circular_no ? `${c.circular_no} · ` : '';
      const datePart = (c.date_nepali || c.date) ? ` (${c.date_nepali || c.date})` : '';
      return `<option value="${esc(c.slug)}">${esc(noPart + c.title + datePart)}</option>`;
    }).join('');
  }
  if (activeCircularSlug) sel.value = activeCircularSlug;
}

function renderCircularsList(query = '') {
  circularSearchQuery = query;
  const listEl = document.getElementById('circularsList');
  if (!listEl) return;

  syncCircularMobileSelect();

  const q = (query || '').trim().toLowerCase();
  const filtered = (CIRCULARS_DATA || []).filter(c => {
    if (!q) return true;
    const changesStr = (c.key_changes || []).join(' ').toLowerCase();
    return (
      (c.title && c.title.toLowerCase().includes(q)) ||
      (c.circular_no && c.circular_no.toLowerCase().includes(q)) ||
      (c.date_nepali && c.date_nepali.toLowerCase().includes(q)) ||
      (c.date && c.date.toLowerCase().includes(q)) ||
      (c.applies_to && c.applies_to.toLowerCase().includes(q)) ||
      (c.summary && c.summary.toLowerCase().includes(q)) ||
      changesStr.includes(q)
    );
  });

  if (filtered.length === 0) {
    if (!CIRCULARS_DATA || CIRCULARS_DATA.length === 0) {
      const existing = listEl.querySelectorAll('.circular-list-row');
      if (existing.length > 0) {
        attachCircularRowListeners(listEl);
        return;
      }
    }
    listEl.innerHTML = `<tr><td colspan="5" style="padding:36px 24px;text-align:center;font-size:13.5px;color:var(--slate)">No matching circulars found.</td></tr>`;
    return;
  }

  listEl.innerHTML = filtered.map(renderCircularRowHTML).join('');
  attachCircularRowListeners(listEl);
}

function openCircular(slug, opts = {}) {
  const circ = (CIRCULARS_DATA || []).find(c => c.slug === slug || c.id === slug);
  if (!circ) {
    closeCircular({ pushState: opts.pushState });
    return;
  }

  activeCircularSlug = circ.slug;
  forumOpenReplyId = null;

  const listEl = document.getElementById('circularsListView');
  const detailEl = document.getElementById('circularDetailView');
  if (listEl) listEl.style.display = 'none';
  if (detailEl) detailEl.style.display = 'block';

  const mobSel = document.getElementById('circularMobileSelect');
  if (mobSel) mobSel.value = circ.slug;

  const contentEl = document.getElementById('circularReaderContent');

  const changesHtml = (circ.key_changes && circ.key_changes.length)
    ? `
      <div class="article-takeaways-box">
        <div class="article-takeaways-title">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--gold)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 11 12 14 22 4"></polyline><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"></path></svg>
          Simplified Key Points
        </div>
        <ul>${circ.key_changes.map(k => `<li>${esc(k)}</li>`).join('')}</ul>
      </div>`
    : '';

  const officialBtn = circ.official_url
    ? `<a class="circular-official-link" href="${esc(circ.official_url)}" target="_blank" rel="noopener">Official NRB Circulars ↗</a>`
    : '';

  if (contentEl && contentEl.dataset.renderedSlug !== circ.slug) {
    contentEl.dataset.renderedSlug = circ.slug;
    contentEl.innerHTML = `
      <div class="article-reader-header">
        <div class="circular-row-top" style="margin-bottom:10px">
          ${circ.circular_no ? `<span class="circular-ref-badge">${esc(circ.circular_no)}</span>` : ''}
          ${circ.applies_to ? `<span class="circular-applies-badge">${esc(circ.applies_to)}</span>` : ''}
        </div>
        <h1 class="article-reader-title">${esc(circ.title)}</h1>
        <div class="article-reader-subinfo">
          <span>${esc(circ.date_nepali || circ.date || '')}</span>
        </div>
      </div>

      ${changesHtml}

      <div class="article-body">
        ${circ.content || ''}
      </div>

      <div class="article-footer-nav">
        <div>${officialBtn}</div>
        <button class="article-share-btn" id="circularShareBtn">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="18" cy="5" r="3"></circle><circle cx="6" cy="12" r="3"></circle><circle cx="18" cy="19" r="3"></circle><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"></line><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"></line></svg>
          <span>Share / Copy Link</span>
        </button>
      </div>
    `;
  }

  document.getElementById('circularShareBtn')?.addEventListener('click', () => {
    const shareUrl = `${window.location.origin}/circulars/${circ.slug}/`;
    if (navigator.clipboard) {
      navigator.clipboard.writeText(shareUrl).then(() => {
        const span = document.querySelector('#circularShareBtn span');
        if (span) {
          const prev = span.textContent;
          span.textContent = 'Link Copied!';
          setTimeout(() => { span.textContent = prev; }, 2000);
        }
      });
    }
  });

  const savedName = localStorage.getItem(FORUM_AUTHOR_KEY) || '';
  const nameInput = document.getElementById('forumNameInput');
  if (nameInput && !nameInput.value && savedName) nameInput.value = savedName;

  loadCircularForum(circ.slug);

  if (opts.pushState !== false) {
    const url = urlForPage('circulars', null, circ.slug);
    if (location.pathname !== url) history.pushState(null, '', url);
  }
  if (opts.scroll !== false) {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
}

function closeCircular(opts = {}) {
  activeCircularSlug = null;
  forumOpenReplyId = null;

  const listEl = document.getElementById('circularsListView');
  const detailEl = document.getElementById('circularDetailView');
  if (detailEl) detailEl.style.display = 'none';
  if (listEl) listEl.style.display = 'block';

  if (opts.pushState !== false) {
    const url = urlForPage('circulars');
    if (location.pathname !== url) history.pushState(null, '', url);
  }
}

function supabaseHeaders(extra = {}) {
  return {
    apikey: FORUM_CONFIG.supabaseAnonKey,
    Authorization: `Bearer ${FORUM_CONFIG.supabaseAnonKey}`,
    'Content-Type': 'application/json',
    ...extra
  };
}

async function fetchCommentsForCircular(slug) {
  if (!isLiveForumConfigured()) {
    const store = getDemoForumStore();
    return (store[slug] || []).slice();
  }
  const base = FORUM_CONFIG.supabaseUrl.replace(/\/+$/, '');
  const url = `${base}/rest/v1/circular_comments?circular_slug=eq.${encodeURIComponent(slug)}&is_hidden=eq.false&order=created_at.asc`;
  const res = await fetch(url, { headers: supabaseHeaders() });
  if (!res.ok) throw new Error(`Forum fetch failed (${res.status})`);
  return await res.json();
}

async function createCircularComment({ slug, parentId, authorName, body }) {
  const cleanName = (authorName || '').trim().slice(0, 40) || 'Anonymous';
  const cleanBody = (body || '').trim();
  if (!isLiveForumConfigured()) {
    const store = getDemoForumStore();
    const list = store[slug] || [];
    const created = {
      id: (typeof crypto !== 'undefined' && crypto.randomUUID) ? crypto.randomUUID() : 'c_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7),
      circular_slug: slug,
      parent_id: parentId || null,
      author_name: cleanName,
      body: cleanBody,
      upvotes: 0,
      downvotes: 0,
      created_at: new Date().toISOString()
    };
    list.push(created);
    store[slug] = list;
    saveDemoForumStore(store);
    return created;
  }
  const base = FORUM_CONFIG.supabaseUrl.replace(/\/+$/, '');
  const res = await fetch(`${base}/rest/v1/circular_comments`, {
    method: 'POST',
    headers: supabaseHeaders({ Prefer: 'return=representation' }),
    body: JSON.stringify({
      circular_slug: slug,
      parent_id: parentId || null,
      author_name: cleanName,
      body: cleanBody
    })
  });
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(errText || `Failed to post (${res.status})`);
  }
  const rows = await res.json();
  return rows[0];
}

async function castVoteOnComment(slug, commentId, nextVote) {
  const voterToken = getForumVoterToken();
  if (!isLiveForumConfigured()) {
    const store = getDemoForumStore();
    const list = store[slug] || [];
    const item = list.find(c => c.id === commentId);
    if (!item) return null;
    const prevVote = getUserForumVotes()[commentId] || 0;
    if (prevVote === 1) item.upvotes = Math.max(0, (item.upvotes || 0) - 1);
    if (prevVote === -1) item.downvotes = Math.max(0, (item.downvotes || 0) - 1);
    if (nextVote === 1) item.upvotes = (item.upvotes || 0) + 1;
    if (nextVote === -1) item.downvotes = (item.downvotes || 0) + 1;
    saveDemoForumStore(store);
    saveUserForumVote(commentId, nextVote);
    return { upvotes: item.upvotes, downvotes: item.downvotes, user_vote: nextVote };
  }
  const base = FORUM_CONFIG.supabaseUrl.replace(/\/+$/, '');
  const res = await fetch(`${base}/rest/v1/rpc/cast_circular_vote`, {
    method: 'POST',
    headers: supabaseHeaders(),
    body: JSON.stringify({
      p_comment_id: commentId,
      p_voter_token: voterToken,
      p_vote: nextVote
    })
  });
  if (!res.ok) throw new Error(`Vote failed (${res.status})`);
  const rows = await res.json();
  const row = Array.isArray(rows) ? rows[0] : rows;
  saveUserForumVote(commentId, nextVote);
  return row;
}

function validateForumInput(body, hpVal) {
  if (hpVal && hpVal.trim()) return 'Submission rejected.';
  const clean = (body || '').trim();
  if (clean.length < 2) return 'Please write at least 2 characters.';
  if (clean.length > 1000) return 'Comment must be 1,000 characters or fewer.';
  if (/https?:\/\//i.test(clean)) return 'Links (http/https) are disabled to prevent spam.';
  const now = Date.now();
  if (now - forumLastPostAt < 8000) return 'Please wait a few seconds before posting again.';
  return null;
}

function buildForumTree(comments) {
  const byId = new Map();
  const roots = [];
  comments.forEach(c => byId.set(c.id, { ...c, replies: [] }));
  byId.forEach(node => {
    if (node.parent_id && byId.has(node.parent_id)) {
      byId.get(node.parent_id).replies.push(node);
    } else {
      roots.push(node);
    }
  });
  const sortFn = (a, b) => {
    if (forumSortMode === 'new') {
      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    }
    const sa = (a.upvotes || 0) - (a.downvotes || 0);
    const sb = (b.upvotes || 0) - (b.downvotes || 0);
    if (sb !== sa) return sb - sa;
    return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
  };
  roots.sort(sortFn);
  roots.forEach(r => r.replies.sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()));
  return roots;
}

function renderCommentNodeHTML(node, isReply = false) {
  const userVote = getUserForumVotes()[node.id] || 0;
  const up = node.upvotes || 0;
  const down = node.downvotes || 0;
  const net = up - down;
  const showReplyBox = forumOpenReplyId === node.id;

  const repliesHTML = (node.replies && node.replies.length)
    ? `<div class="forum-replies">${node.replies.map(r => renderCommentNodeHTML(r, true)).join('')}</div>`
    : '';

  const replyFormHTML = showReplyBox
    ? `
      <form class="forum-inline-reply" data-reply-form="${esc(node.id)}">
        <div class="forum-compose-row">
          <input type="text" class="forum-input forum-name-input" data-reply-name maxlength="40" placeholder="Your name (optional, defaults to Anonymous)" value="${esc(localStorage.getItem(FORUM_AUTHOR_KEY) || '')}">
        </div>
        <textarea class="forum-input forum-textarea" data-reply-body rows="2" maxlength="1000" placeholder="Write a reply… (no links allowed)"></textarea>
        <div class="forum-compose-foot">
          <span class="forum-msg" data-reply-msg></span>
          <div style="display:flex;gap:8px">
            <button type="button" class="forum-cancel-btn" data-reply-cancel>Cancel</button>
            <button type="submit" class="forum-submit-btn">Post Reply</button>
          </div>
        </div>
      </form>`
    : '';

  return `
    <div class="forum-comment${isReply ? ' is-reply' : ''}" data-comment-id="${esc(node.id)}">
      <div class="forum-comment-head">
        <div class="forum-author-wrap">
          <span class="forum-author">${esc(node.author_name || 'Anonymous')}</span>
          <span class="forum-time">${esc(fmtRelativeTime(node.created_at))}</span>
        </div>
      </div>
      <div class="forum-body">${esc(node.body)}</div>
      <div class="forum-actions">
        <div class="forum-vote-group">
          <button type="button" class="forum-vote-btn${userVote === 1 ? ' voted-up' : ''}" data-vote-id="${esc(node.id)}" data-vote-dir="1" title="Upvote" aria-label="Upvote">▲</button>
          <span class="forum-vote-score" title="${up} upvotes · ${down} downvotes">${net}</span>
          <button type="button" class="forum-vote-btn${userVote === -1 ? ' voted-down' : ''}" data-vote-id="${esc(node.id)}" data-vote-dir="-1" title="Downvote" aria-label="Downvote">▼</button>
        </div>
        ${!isReply ? `<button type="button" class="forum-reply-trigger" data-reply-toggle="${esc(node.id)}">Reply</button>` : ''}
      </div>
      ${replyFormHTML}
      ${repliesHTML}
    </div>
  `;
}

function renderForumThreads(slug) {
  const comments = forumCommentsCache[slug] || [];
  const countEl = document.getElementById('forumCommentCount');
  const noteEl = document.getElementById('forumStatusNote');
  const listEl = document.getElementById('forumThreadList');
  if (!listEl) return;

  if (countEl) countEl.textContent = String(comments.length);
  if (noteEl) {
    noteEl.textContent = isLiveForumConfigured()
      ? 'Open discussion · No login required'
      : 'Preview mode (saved locally in this browser) — add Supabase keys in js/app.js for shared public discussions';
  }

  if (comments.length === 0) {
    listEl.innerHTML = `<div class="forum-empty">No comments yet. Be the first to share your thoughts or questions on this circular.</div>`;
    return;
  }

  const tree = buildForumTree(comments);
  listEl.innerHTML = tree.map(node => renderCommentNodeHTML(node, false)).join('');
}

async function loadCircularForum(slug) {
  const listEl = document.getElementById('forumThreadList');
  if (listEl) listEl.innerHTML = `<div class="forum-empty">Loading discussion…</div>`;
  try {
    const comments = await fetchCommentsForCircular(slug);
    forumCommentsCache[slug] = comments;
    if (activeCircularSlug === slug) renderForumThreads(slug);
  } catch (err) {
    console.error('Forum load error:', err);
    if (listEl) listEl.innerHTML = `<div class="forum-empty">Could not load discussion right now. Please try again later.</div>`;
  }
}

/* ---- Search ---- */
function applySearch(category, query) {
  const q = query.trim().toLowerCase();
  document.querySelectorAll(`#tbody-${category} tr`).forEach(row => {
    row.style.display = row.dataset.name.includes(q) ? '' : 'none';
  });
  document.querySelectorAll(`#cards-${category} .rate-card`).forEach(card => {
    card.style.display = card.dataset.name.includes(q) ? '' : 'none';
  });
}

function getLatestDateForCategory(cat) {
  let latest = null;
  if (DATA && DATA[cat]) {
    (DATA[cat] || []).filter(i => !i.inactive).forEach(inst => {
      if (inst.history && inst.history[0]) {
        const d = inst.history[0].date;
        if (!latest || d > latest) latest = d;
      }
    });
  }
  return latest || GLOBAL_LATEST_DATE;
}

function getMostRecentDate() {
  let latest = null;
  ['commercial_banks','development_banks','finance_companies'].forEach(cat => {
    (DATA[cat] || []).filter(i => !i.inactive).forEach(inst => {
      if (inst.history && inst.history[0]) {
        const d = inst.history[0].date;
        if (!latest || d > latest) latest = d;
      }
    });
  });
  return latest;
}

/* ---- Init ---- */
function exportBaseRatesForMonth(targetDate) {
  if (!DATA || !targetDate) return;
  const cats = [
    { key: 'commercial_banks', label: 'Commercial Bank' },
    { key: 'development_banks', label: 'Development Bank' },
    { key: 'finance_companies', label: 'Finance Company' }
  ];

  const csvEsc = (v) => {
    if (v === null || v === undefined) return '';
    const s = String(v);
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };

  const monthLabel = fmtDate(targetDate);
  const rows = [[
    'Category',
    'Institution',
    'Month',
    'Applicable Rate (3M Avg %)',
    'Monthly Base Rate (%)',
    'Spread (%)'
  ]];

  let matchedCount = 0;
  cats.forEach(c => {
    const spreadById = {};
    ((SPREAD_DATA && SPREAD_DATA[c.key]) || []).forEach(s => { spreadById[s.id] = s; });

    const list = (DATA[c.key] || []).slice().sort((a, b) => a.name.localeCompare(b.name));
    list.forEach(inst => {
      const bHist = inst.history || [];
      const bIdx = bHist.findIndex(h => h && h.date === targetDate);
      const bRec = bIdx >= 0 ? bHist[bIdx] : null;
      const app3 = bIdx >= 0 ? avg3Month(bHist.slice(bIdx, bIdx + 3)) : null;

      const sInst = spreadById[inst.id];
      const sRec = ((sInst && sInst.history) || []).find(h => h && h.date === targetDate) || null;
      if (bRec || sRec) matchedCount += 1;

      rows.push([
        c.label,
        inst.name,
        monthLabel,
        app3 !== null && !isNaN(app3) ? app3.toFixed(2) : '',
        bRec && bRec.rate !== undefined ? Number(bRec.rate).toFixed(2) : '',
        sRec && sRec.rate !== undefined ? Number(sRec.rate).toFixed(2) : ''
      ]);
    });
  });

  if (matchedCount === 0) {
    alert(`No published rates found for ${monthLabel}. Please pick another month.`);
    return;
  }

  // Prepend UTF-8 BOM so Microsoft Excel opens cleanly with correct encoding
  const csv = '\uFEFF' + rows.map(r => r.map(csvEsc).join(',')).join('\r\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const a = document.createElement('a');
  const url = URL.createObjectURL(blob);
  a.href = url;
  a.download = `BankStatsNepal-Base-Rates-${targetDate}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function initBaseRateExportPopover() {
  const wrap = document.getElementById('brExportWrap');
  const btn = document.getElementById('brExportExcelBtn');
  const pop = document.getElementById('brExportPopover');
  const monthSel = document.getElementById('brExportMonth');
  const yearSel = document.getElementById('brExportYear');
  const confirmBtn = document.getElementById('brExportConfirmBtn');
  if (!wrap || !btn || !pop || !monthSel || !yearSel || !confirmBtn) return;

  // Populate years & months from actual dataset
  const years = new Set();
  let latestDate = '';
  ['commercial_banks', 'development_banks', 'finance_companies'].forEach(cat => {
    ((DATA && DATA[cat]) || []).forEach(inst => {
      (inst.history || []).forEach(h => {
        if (h && h.date && /^\d{4}-\d{2}$/.test(h.date)) {
          years.add(h.date.slice(0, 4));
          if (!latestDate || h.date > latestDate) latestDate = h.date;
        }
      });
    });
  });

  const sortedYears = Array.from(years).sort((a, b) => b.localeCompare(a));
  yearSel.innerHTML = sortedYears.map(y => `<option value="${y}">${y}</option>`).join('');
  monthSel.innerHTML = BS_MONTHS.map((name, i) => {
    const mm = String(i + 1).padStart(2, '0');
    return `<option value="${mm}">${name}</option>`;
  }).join('');

  if (latestDate) {
    yearSel.value = latestDate.slice(0, 4);
    monthSel.value = latestDate.slice(5, 7);
  }

  const closePop = () => {
    pop.hidden = true;
    btn.setAttribute('aria-expanded', 'false');
  };

  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    const open = pop.hidden;
    pop.hidden = !open;
    btn.setAttribute('aria-expanded', String(open));
  });

  confirmBtn.addEventListener('click', () => {
    const y = yearSel.value;
    const m = monthSel.value;
    if (y && m) exportBaseRatesForMonth(`${y}-${m}`);
    closePop();
  });

  document.addEventListener('click', (e) => {
    if (!pop.hidden && !wrap.contains(e.target)) closePop();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !pop.hidden) closePop();
  });
}

function initDisclaimerModal() {
  const modal = document.getElementById('disclaimerModal');
  const acceptBtn = document.getElementById('disclaimerAcceptBtn');
  if (!modal || !acceptBtn) return;

  const STORAGE_KEY = 'bsn_disclaimer_accepted_v1';
  let accepted = false;
  try {
    accepted = localStorage.getItem(STORAGE_KEY) === '1';
  } catch (_) {}

  if (accepted) return;

  modal.hidden = false;
  document.body.classList.add('disclaimer-open');
  acceptBtn.focus({ preventScroll: true });

  acceptBtn.addEventListener('click', () => {
    try {
      localStorage.setItem(STORAGE_KEY, '1');
    } catch (_) {}
    modal.hidden = true;
    document.body.classList.remove('disclaimer-open');
  });
}

function init() {
  updateThemeToggleIcon(getTheme());
  initDisclaimerModal();
  initBaseRateExportPopover();
  GLOBAL_LATEST_DATE = getMostRecentDate();

  updateAsofStatus(activeSubTab);

  ['commercial_banks','development_banks','finance_companies'].forEach(renderUnifiedList);

  // Nav links
  document.querySelectorAll('.nav-link:not(.coming-soon)').forEach(btn => {
    btn.addEventListener('click', e => { e.preventDefault(); navigateTo(btn.dataset.page); });
  });

  // Table category pills (Base Rate & Spread)
  document.querySelectorAll('#brTableCatNav .cat-pill-btn[data-cat], #subNav .cat-pill-btn[data-cat]').forEach(btn => {
    btn.addEventListener('click', e => {
      e.preventDefault();
      if (!btn.classList.contains('is-disabled')) setActiveSubTab(btn.dataset.cat);
    });
  });

  const brChartCatSel = document.getElementById('brChartCatSelect');
  if (brChartCatSel) {
    brChartCatSel.addEventListener('change', e => setActiveSubTab(e.target.value));
  }

  const brGuideLink = document.getElementById('brGuideLink');
  if (brGuideLink) {
    brGuideLink.addEventListener('click', e => {
      if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
        e.preventDefault();
        navigateTo('articles', { articleSlug: 'what-is-base-rate-nepal-banks' });
      }
    });
  }

  // Search inputs
  document.querySelectorAll('[data-search]').forEach(input => {
    input.addEventListener('input', e => applySearch(input.dataset.search, e.target.value));
  });
  const brGlobalSearch = document.getElementById('brGlobalSearchInput');
  if (brGlobalSearch) {
    brGlobalSearch.addEventListener('input', e => applySearch(activeSubTab || activeCategory || 'commercial_banks', e.target.value));
  }

  // Base Rate view switcher (Overview vs Compare Banks)
  document.querySelectorAll('[data-brview]').forEach(btn => {
    btn.addEventListener('click', () => {
      activeBRView = btn.dataset.brview;
      document.querySelectorAll('[data-brview]').forEach(b => b.classList.toggle('active', b.dataset.brview === activeBRView));
      applyBRViewVisibility(activeSubTab || activeCategory);
    });
  });

  // Base Rate Chart institution select (Primary)
  const brChartInstSel = document.getElementById('brChartInstSelect');
  if (brChartInstSel) {
    brChartInstSel.addEventListener('change', e => {
      activeBRChartInstId = e.target.value;
      brCompareInstIds = brCompareInstIds.filter(id => id !== activeBRChartInstId);
      updateBRCompareSelect();
      drawBRRobinhoodChart();
    });
  }

  // Base Rate Chart comparison select
  const brCompSel = document.getElementById('brCompareSelect');
  if (brCompSel) {
    brCompSel.addEventListener('change', e => {
      const newId = e.target.value;
      if (newId && !brCompareInstIds.includes(newId) && brCompareInstIds.length < 3) {
        brCompareInstIds.push(newId);
        updateBRCompareSelect();
        drawBRRobinhoodChart();
      }
    });
  }

  // Base Rate Chart indicator toggle pills
  document.querySelectorAll('[data-brchart-ind]').forEach(btn => {
    btn.addEventListener('click', () => {
      activeBRChartIndicator = btn.dataset.brchartInd;
      document.querySelectorAll('[data-brchart-ind]').forEach(b => b.classList.toggle('active', b.dataset.brchartInd === activeBRChartIndicator));
      drawBRRobinhoodChart();
    });
  });

  // Base Rate Chart range selector pills
  document.querySelectorAll('[data-brrange]').forEach(btn => {
    btn.addEventListener('click', () => {
      activeBRChartRange = btn.dataset.brrange;
      document.querySelectorAll('[data-brrange]').forEach(b => b.classList.toggle('active', b.dataset.brrange === activeBRChartRange));
      drawBRRobinhoodChart();
    });
  });

  // View history buttons - delegated globally
  document.addEventListener('click', e => {
    const qbtn = e.target.closest('[data-qhist-id]');
    if (qbtn) {
      showQuarterlyHistory(qbtn.dataset.qhistCat, qbtn.dataset.qhistId);
      return;
    }
    const btn = e.target.closest('.history-btn[data-id]');
    if (btn) {
      selectInstitutionHistory(btn.dataset.cat, btn.dataset.id);
    }
  });

  const backBtn = document.getElementById('backBtn');
  if (backBtn) {
    backBtn.addEventListener('click', showListViews);
  }

  // History view dropdowns
  const catSel = document.getElementById('categorySelect');
  if (catSel) {
    catSel.addEventListener('change', e => {
      const category = e.target.value;
      populateInstSelect(category, false);
      const instSel = document.getElementById('instSelect');
      selectInstitutionHistory(category, instSel ? instSel.value : '');
    });
  }

  const instSel = document.getElementById('instSelect');
  if (instSel) {
    instSel.addEventListener('change', e => {
      selectInstitutionHistory(activeCategory, e.target.value);
    });
  }

  // Home NRB Daily / YTD change toggle
  document.querySelectorAll('[data-nrbmode]').forEach(btn => {
    btn.addEventListener('click', () => {
      activeNrbMode = btn.dataset.nrbmode;
      document.querySelectorAll('[data-nrbmode]').forEach(b => b.classList.toggle('active', b.dataset.nrbmode === activeNrbMode));
      renderHomeNrbDaily();
    });
  });

  // Home Digital Payments mode switcher (Amount vs Transaction Count)
  document.querySelectorAll('[data-digmode]').forEach(btn => {
    btn.addEventListener('click', () => {
      activeMacroDigitalMode = btn.dataset.digmode;
      document.querySelectorAll('[data-digmode]').forEach(b => b.classList.toggle('active', b.dataset.digmode === activeMacroDigitalMode));
      if (MACRO_DATA) renderMacroDigital(MACRO_DATA);
    });
  });

  // Home CTA & explore strip SPA links
  document.querySelectorAll('[data-home-nav]').forEach(link => {
    link.addEventListener('click', e => {
      if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
        e.preventDefault();
        navigateTo(link.dataset.homeNav);
      }
    });
  });

  // Base Rate page deviation chart category pills
  document.querySelectorAll('[data-brdevcat]').forEach(btn => {
    btn.addEventListener('click', () => {
      currentBRDevCat = btn.dataset.brdevcat;
      syncBRDevPills(currentBRDevCat);
      renderBRIconDeviationChart(currentBRDevCat);
    });
  });

  // Quarterly sub-nav category pills
  document.querySelectorAll('[data-qcat]').forEach(btn => {
    btn.addEventListener('click', e => {
      e.preventDefault();
      activeQCat = btn.dataset.qcat;
      renderQuarterlyView(activeQCat);
      const url = urlForPage('quarterly_indicators', activeQCat);
      if (location.pathname !== url) history.pushState(null, '', url);
    });
  });

  // Quarterly metric pills (NPL, CAR, CD Ratio)
  document.querySelectorAll('[data-qmetric]').forEach(btn => {
    btn.addEventListener('click', () => {
      activeQMetric = btn.dataset.qmetric;
      renderQuarterlyView(activeQCat);
    });
  });

  // Quarterly view switcher (Data View vs Chart View)
  document.querySelectorAll('[data-qview]').forEach(btn => {
    btn.addEventListener('click', () => {
      activeQView = btn.dataset.qview;
      renderQuarterlyView(activeQCat);
    });
  });

  const qBackBtn = document.getElementById('qBackBtn');
  if (qBackBtn) {
    qBackBtn.addEventListener('click', hideQuarterlyHistory);
  }

  // Quarterly chart sorting pills (High to Low, Low to High, A-Z)
  document.querySelectorAll('[data-qchart-sort]').forEach(btn => {
    btn.addEventListener('click', () => {
      qChartSortDir = btn.dataset.qchartSort;
      const qData = (QUARTERLY_DATA && QUARTERLY_DATA[activeQCat]) || [];
      const cfg = Q_METRIC_CONFIG[activeQMetric] || Q_METRIC_CONFIG.npl;
      renderQuarterlyChart(activeQCat, qData, cfg, 'Q3 2082');
    });
  });

  // Article filter pills
  document.querySelectorAll('[data-artfilter]').forEach(btn => {
    btn.addEventListener('click', e => {
      e.preventDefault();
      renderArticlesList(btn.dataset.artfilter, articleSearchQuery);
    });
  });

  // Article search input
  const artSearch = document.getElementById('articleSearchInput');
  if (artSearch) {
    artSearch.addEventListener('input', e => {
      renderArticlesList(activeArticleFilter, e.target.value);
    });
  }

  // Article top back button
  const artBackBtn = document.getElementById('articleBackBtn');
  if (artBackBtn) {
    artBackBtn.addEventListener('click', e => {
      e.preventDefault();
      closeArticle();
    });
  }

  // Pre-rendered article & circular rows listeners
  attachArticleRowListeners(document);
  attachCircularRowListeners(document);

  // Circular search input
  const circSearch = document.getElementById('circularSearchInput');
  if (circSearch) {
    circSearch.addEventListener('input', e => {
      renderCircularsList(e.target.value);
    });
  }

  // Macro back button
  const macroBackBtn = document.getElementById('macroBackBtn');
  if (macroBackBtn) {
    macroBackBtn.addEventListener('click', e => {
      e.preventDefault();
      navigateTo('dashboard');
    });
  }

  // Circular back button (collapses reader + forum, returns to Find Circulars list)
  const circBackBtn = document.getElementById('circularBackBtn');
  if (circBackBtn) {
    circBackBtn.addEventListener('click', e => {
      e.preventDefault();
      closeCircular();
    });
  }

  // Circular tablet/mobile selector
  const circMobileSel = document.getElementById('circularMobileSelect');
  if (circMobileSel) {
    circMobileSel.addEventListener('change', e => {
      if (e.target.value) openCircular(e.target.value);
    });
  }

  // Forum sort toggle (Top / Newest)
  document.querySelectorAll('[data-forum-sort]').forEach(btn => {
    btn.addEventListener('click', () => {
      forumSortMode = btn.dataset.forumSort;
      document.querySelectorAll('[data-forum-sort]').forEach(b => b.classList.toggle('active', b.dataset.forumSort === forumSortMode));
      if (activeCircularSlug) renderForumThreads(activeCircularSlug);
    });
  });

  // Main forum comment submit
  const forumForm = document.getElementById('forumMainForm');
  if (forumForm) {
    forumForm.addEventListener('submit', async e => {
      e.preventDefault();
      if (!activeCircularSlug) return;
      const nameInput = document.getElementById('forumNameInput');
      const bodyInput = document.getElementById('forumBodyInput');
      const hpInput = document.getElementById('forumWebsiteHp');
      const msgEl = document.getElementById('forumFormMsg');
      const submitBtn = document.getElementById('forumSubmitBtn');

      const err = validateForumInput(bodyInput ? bodyInput.value : '', hpInput ? hpInput.value : '');
      if (err) {
        if (msgEl) { msgEl.textContent = err; msgEl.classList.add('is-error'); }
        return;
      }

      if (msgEl) { msgEl.textContent = ''; msgEl.classList.remove('is-error'); }
      if (submitBtn) submitBtn.disabled = true;

      try {
        const cleanAuthor = (nameInput ? nameInput.value : '').trim();
        if (cleanAuthor) localStorage.setItem(FORUM_AUTHOR_KEY, cleanAuthor);
        const created = await createCircularComment({
          slug: activeCircularSlug,
          parentId: null,
          authorName: cleanAuthor,
          body: bodyInput.value
        });
        forumLastPostAt = Date.now();
        if (bodyInput) bodyInput.value = '';
        forumCommentsCache[activeCircularSlug] = [...(forumCommentsCache[activeCircularSlug] || []), created];
        renderForumThreads(activeCircularSlug);
        renderCircularsList(circularSearchQuery);
      } catch (postErr) {
        console.error(postErr);
        if (msgEl) { msgEl.textContent = 'Could not post comment right now.'; msgEl.classList.add('is-error'); }
      } finally {
        if (submitBtn) submitBtn.disabled = false;
      }
    });
  }

  // Forum thread interactions (upvote/downvote, reply toggle, reply submit)
  const forumList = document.getElementById('forumThreadList');
  if (forumList) {
    forumList.addEventListener('click', async e => {
      const voteBtn = e.target.closest('[data-vote-id]');
      if (voteBtn && activeCircularSlug) {
        const cid = voteBtn.dataset.voteId;
        const dir = parseInt(voteBtn.dataset.voteDir, 10);
        const prevVote = getUserForumVotes()[cid] || 0;
        const nextVote = prevVote === dir ? 0 : dir;
        voteBtn.disabled = true;
        try {
          const updated = await castVoteOnComment(activeCircularSlug, cid, nextVote);
          if (updated) {
            const arr = forumCommentsCache[activeCircularSlug] || [];
            const target = arr.find(c => c.id === cid);
            if (target) {
              target.upvotes = updated.upvotes;
              target.downvotes = updated.downvotes;
            }
            renderForumThreads(activeCircularSlug);
          }
        } catch (voteErr) {
          console.error(voteErr);
        } finally {
          voteBtn.disabled = false;
        }
        return;
      }

      const replyToggle = e.target.closest('[data-reply-toggle]');
      if (replyToggle && activeCircularSlug) {
        const cid = replyToggle.dataset.replyToggle;
        forumOpenReplyId = forumOpenReplyId === cid ? null : cid;
        renderForumThreads(activeCircularSlug);
        return;
      }

      if (e.target.closest('[data-reply-cancel]') && activeCircularSlug) {
        forumOpenReplyId = null;
        renderForumThreads(activeCircularSlug);
      }
    });

    forumList.addEventListener('submit', async e => {
      const replyForm = e.target.closest('[data-reply-form]');
      if (!replyForm || !activeCircularSlug) return;
      e.preventDefault();
      const parentId = replyForm.dataset.replyForm;
      const nameEl = replyForm.querySelector('[data-reply-name]');
      const bodyEl = replyForm.querySelector('[data-reply-body]');
      const msgEl = replyForm.querySelector('[data-reply-msg]');
      const submitBtn = replyForm.querySelector('.forum-submit-btn');

      const err = validateForumInput(bodyEl ? bodyEl.value : '', '');
      if (err) {
        if (msgEl) { msgEl.textContent = err; msgEl.classList.add('is-error'); }
        return;
      }
      if (submitBtn) submitBtn.disabled = true;
      try {
        const cleanAuthor = (nameEl ? nameEl.value : '').trim();
        if (cleanAuthor) localStorage.setItem(FORUM_AUTHOR_KEY, cleanAuthor);
        const created = await createCircularComment({
          slug: activeCircularSlug,
          parentId,
          authorName: cleanAuthor,
          body: bodyEl.value
        });
        forumLastPostAt = Date.now();
        forumOpenReplyId = null;
        forumCommentsCache[activeCircularSlug] = [...(forumCommentsCache[activeCircularSlug] || []), created];
        renderForumThreads(activeCircularSlug);
        renderCircularsList(circularSearchQuery);
      } catch (replyErr) {
        console.error(replyErr);
        if (msgEl) { msgEl.textContent = 'Could not post reply right now.'; msgEl.classList.add('is-error'); }
      } finally {
        if (submitBtn) submitBtn.disabled = false;
      }
    });
  }

  if (!ENABLED_PAGES.quarterly_indicators && location.pathname.includes('quarterly-indicators')) {
    history.replaceState(null, '', urlForPage('base_rate_spread', activeSubTab));
  }
  applyIndicatorUI(currentIndicator);
  navigateTo(currentPage, { pushState: false, articleSlug: _initialLoc.articleSlug, circularSlug: _initialLoc.circularSlug });
  if (currentPage === 'quarterly_indicators' && ENABLED_PAGES.quarterly_indicators) {
    renderQuarterlyView(activeQCat);
  } else if (currentPage === 'articles') {
    if (_initialLoc.articleSlug) openArticle(_initialLoc.articleSlug, { pushState: false });
    else renderArticlesList(activeArticleFilter, articleSearchQuery);
  }

  if (document.getElementById('verticalTimeline')) {
    initInteractiveTimeline();
  }
}

/* ---- Browser back/forward across indicator + category URLs ---- */
window.addEventListener('popstate', () => {
  if (!DATA) return;
  const loc = parseLocationPath();
  navigateTo(loc.page, { pushState: false, articleSlug: loc.articleSlug, circularSlug: loc.circularSlug });
  if (loc.page === 'quarterly_indicators') {
    renderQuarterlyView(loc.category);
  } else if (loc.page === 'articles') {
    if (loc.articleSlug) openArticle(loc.articleSlug, { pushState: false });
    else closeArticle({ pushState: false });
  } else if (loc.page === 'base_rate_spread' || loc.page === 'base_rate' || loc.page === 'interest_spread') {
    setActiveSubTab(loc.category, { pushState: false });
  }
});

/* ---- Debounced re-render on resize (width changes only, so mobile
       address-bar show/hide doesn't trigger pointless redraws) ---- */
let _resizeTimer = null;
let _lastRenderW = window.innerWidth;
window.addEventListener('resize', () => {
  clearTimeout(_resizeTimer);
  _resizeTimer = setTimeout(() => {
    if (window.innerWidth === _lastRenderW || !DATA) return;
    _lastRenderW = window.innerWidth;

    if (currentPage === 'dashboard') {
      renderDashboard();
    } else if (currentPage === 'macro') {
      renderMacroDetailPage();
    } else if (currentPage === 'quarterly_indicators') {
      renderQuarterlyView(activeQCat);
    } else if (document.getElementById('historyView') && document.getElementById('historyView').classList.contains('active') && activeInstId) {
      const inst = DATA[activeCategory]?.find(i => i.id === activeInstId);
      if (inst) renderDetailPanel(activeCategory, inst);
    } else if (currentPage === 'base_rate_spread' || currentPage === 'base_rate' || currentPage === 'interest_spread') {
      if (activeBRView === 'chart') {
        drawBRRobinhoodChart();
      } else {
        renderBaseRateAnalytics();
      }
    }
  }, 150);
});

function getRelativeDataPath() {
  const parts = location.pathname.split('/').filter(p => p && !p.endsWith('.html'));
  const slugs = new Set(['base-rate-spread', 'quarterly-indicators', 'base-rate', 'interest-spread', 'macro', 'circulars', 'articles']);
  const idx = parts.findIndex(p => slugs.has(p));
  if (idx >= 0) {
    const stepsBack = parts.length - idx;
    return '../'.repeat(stepsBack) + 'data/';
  }
  return 'data/';
}

/* ---- Data fetch with resilient failovers for localhost & GitHub Pages ---- */
async function fetchJSON(file) {
  const relPath = getRelativeDataPath();
  const base = typeof getBasePath === 'function' ? getBasePath() : '/';
  const qs = '?v=44.0';
  const candidateUrls = [
    `${relPath}${file}${qs}`,
    `${base}data/${file}${qs}`,
    `data/${file}${qs}`,
    `/data/${file}${qs}`,
    `./data/${file}${qs}`,
    `../../data/${file}${qs}`
  ];
  for (const url of candidateUrls) {
    try {
      const res = await fetch(url);
      if (res.ok) return await res.json();
    } catch (e) {
      // continue to next URL candidate
    }
  }
  throw new Error(`Failed to load data/${file}`);
}

async function fetchMonthlyData() {
  try {
    return await fetchJSON('monthly-indicators.json');
  } catch (e) {
    return await fetchJSON('base-rates.json');
  }
}

Promise.all([
  fetchMonthlyData().catch(() => ({})),
  fetchJSON('reference.json').catch(() => ({})),
  ENABLED_PAGES.quarterly_indicators ? fetchJSON('quarterly-indicators.json').catch(() => ({})) : Promise.resolve({}),
  fetchJSON('articles.json').catch(() => ([])),
  fetchJSON('circulars.json').catch(() => ([])),
  fetchJSON('nrb-daily.json').catch(() => null),
  fetchJSON('macro.json').catch(() => null),
  fetchJSON('macro-notes.json').catch(() => null)
]).then(([monthlyData, refData, qData, articlesData, circularsData, nrbDailyData, macroData, macroNotes]) => {
  const baseData = { commercial_banks: [], development_banks: [], finance_companies: [] };
  const spreadData = { commercial_banks: [], development_banks: [], finance_companies: [] };

  ['commercial_banks', 'development_banks', 'finance_companies'].forEach(cat => {
    ((monthlyData && monthlyData[cat]) || []).forEach(inst => {
      const bHistory = [];
      const sHistory = [];
      (inst.history || []).forEach(h => {
        if (h.base_rate !== undefined && h.base_rate !== null) {
          bHistory.push({ date: h.date, rate: h.base_rate });
        }
        if (h.interest_spread !== undefined && h.interest_spread !== null) {
          sHistory.push({ date: h.date, rate: h.interest_spread });
        }
      });
      const isProblematic = Boolean(inst.problematic);
      const isExcludeFromAvg = Boolean(inst.excludeFromAvg || inst.excludeFromAverage);
      const isInactive = Boolean(inst.inactive);

      baseData[cat].push({
        id: inst.id,
        name: inst.name,
        website: inst.website || '',
        note: inst.note,
        problematic: isProblematic,
        excludeFromAvg: isExcludeFromAvg,
        inactive: isInactive,
        history: bHistory
      });
      spreadData[cat].push({
        id: inst.id,
        name: inst.name,
        website: inst.website || '',
        note: inst.note,
        problematic: isProblematic,
        excludeFromAvg: isExcludeFromAvg,
        inactive: isInactive,
        history: sHistory
      });
    });
  });

  DATA = baseData;
  SPREAD_DATA = spreadData;
  IRC_DATA = (refData && refData.interest_rate_corridor) || [];

  const cleanQData = { commercial_banks: [], development_banks: [], finance_companies: [] };
  ['commercial_banks', 'development_banks', 'finance_companies'].forEach(cat => {
    ((qData && qData[cat]) || []).forEach(inst => {
      cleanQData[cat].push({
        ...inst,
        problematic: Boolean(inst.problematic),
        excludeFromAvg: Boolean(inst.excludeFromAvg || inst.excludeFromAverage),
        inactive: Boolean(inst.inactive)
      });
    });
  });
  QUARTERLY_DATA = cleanQData;
  ARTICLES_DATA = Array.isArray(articlesData) ? articlesData : [];
  CIRCULARS_DATA = Array.isArray(circularsData) ? circularsData : [];
  NRB_DAILY_DATA = nrbDailyData || null;
  MACRO_DATA = macroData || null;
  MACRO_NOTES = (macroNotes && typeof macroNotes === 'object') ? macroNotes : {};

  GLOBAL_LATEST_DATE = getMostRecentDate();

  try {
    init();
  } catch (initErr) {
    console.error('App initialization error:', initErr);
  }
}).catch(err => {
  const isFileProtocol = window.location.protocol === 'file:';
  const mainEl = document.querySelector('main');
  if (mainEl) {
    if (isFileProtocol) {
      mainEl.innerHTML = `
        <div class="empty-state" style="padding: 40px 24px; text-align: center;">
          <h2 style="font-family:'Fraunces',serif; font-size: 22px; color: var(--ink); margin-bottom: 12px;">Local HTTP Web Server Required</h2>
          <p style="font-size: 15px; color: var(--slate); max-width: 540px; margin: 0 auto 20px;">
            You opened this file directly via <code>file://</code> protocol. Web browsers block local JSON data fetching over <code>file://</code> due to CORS security policies.
          </p>
          <div style="background: var(--paper-dim); border: 1px solid var(--line); border-radius: 8px; padding: 14px 20px; font-family:'IBM Plex Mono',monospace; font-size: 13px; color: var(--ink); max-width: 480px; margin: 0 auto 16px; text-align: left;">
            $ python3 -m http.server 8000
          </div>
          <p style="font-size: 14px; color: var(--slate);">Then open <strong style="color:var(--ink)">http://localhost:8000</strong> in your web browser.</p>
        </div>`;
    } else {
      mainEl.innerHTML = `<div class="empty-state">Could not load data files. Please ensure <code>data/monthly-indicators.json</code> and <code>data/quarterly-indicators.json</code> are present in your website directory.</div>`;
    }
  }
  console.error('Data loading error:', err);
});
