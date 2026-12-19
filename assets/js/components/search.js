// 墨匣 · 全局检索浮层（⌘/Ctrl + K）
import { icon } from '../core/icons.js';
import { esc, pad2 } from '../core/utils.js';

let ctx = null;
let root = null;
let isOpen = false;
let lastFocus = null;
let flat = [];
let active = -1;
let timer = null;

const SUGGESTIONS = ['课题分离', '沉没成本', '皮质醇', '大五人格', '具身智能', '知行合一', '信息差', '空性'];

function escRe(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
function hl(text, q) {
  const safe = esc(text);
  if (!q) return safe;
  const tokens = q.trim().split(/\s+/).filter(Boolean).map(escRe);
  if (!tokens.length) return safe;
  try {
    return safe.replace(new RegExp(`(${tokens.join('|')})`, 'gi'), '<mark>$1</mark>');
  } catch { return safe; }
}

export function initSearch(context) {
  ctx = context;
  root = document.getElementById('searchRoot');
  document.querySelectorAll('[data-search-open]').forEach((btn) => {
    btn.addEventListener('click', openSearch);
  });
  document.addEventListener('keydown', (e) => {
    const isK = (e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k';
    if (isK) {
      e.preventDefault();
      if (isOpen) closeSearch(); else openSearch();
    }
  });
}

export function openSearch() {
  if (isOpen) return;
  isOpen = true;
  lastFocus = document.activeElement;
  root.innerHTML = `
    <div class="search-overlay" data-search-overlay="1">
      <div class="search-panel" role="dialog" aria-modal="true" aria-label="全站检索">
        <div class="search-field">
          ${icon('search')}
          <input id="searchInput" type="text" inputmode="search" autocomplete="off" spellcheck="false"
            placeholder="检索 30 页手记、41 个词条与金句…" aria-label="检索关键词" aria-controls="searchResults">
          <kbd>ESC</kbd>
        </div>
        <div class="search-results" id="searchResults" role="listbox"></div>
        <div class="search-hint">
          <span>↑ ↓ 选择 · Enter 打开 · Esc 关闭</span>
          <span>手记 · 词条 · 金句 全站检索</span>
        </div>
      </div>
    </div>`;
  const overlay = root.querySelector('[data-search-overlay]');
  const input = document.getElementById('searchInput');
  const results = document.getElementById('searchResults');

  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) { closeSearch(); return; }
    const suggest = e.target.closest('[data-suggest]');
    if (suggest) {
      input.value = suggest.dataset.suggest;
      update();
      input.focus();
      return;
    }
    const item = e.target.closest('.search-item');
    if (item) openItem(item.dataset.type, item.dataset.id);
  });

  input.addEventListener('input', update);
  document.addEventListener('keydown', onKeydown, true);

  update();
  requestAnimationFrame(() => input.focus());
}

export function isSearchOpen() { return isOpen; }

export function closeSearch() {
  if (!isOpen) return;
  isOpen = false;
  document.removeEventListener('keydown', onKeydown, true);
  clearTimeout(timer);
  const overlay = root.querySelector('[data-search-overlay]');
  if (overlay) overlay.remove();
  if (lastFocus && document.contains(lastFocus)) {
    try { lastFocus.focus({ preventScroll: true }); } catch { /* ignore */ }
  }
}

function onKeydown(e) {
  if (!isOpen) return;
  if (e.key === 'Escape') { e.preventDefault(); closeSearch(); return; }
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    const items = root.querySelectorAll('.search-item');
    if (!items.length) return;
    e.preventDefault();
    active = (active + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length;
    setActive(items);
  } else if (e.key === 'Enter') {
    const items = root.querySelectorAll('.search-item');
    const target = items[active >= 0 ? active : 0];
    if (target) { e.preventDefault(); openItem(target.dataset.type, target.dataset.id); }
  }
}

function setActive(items) {
  items.forEach((el, i) => el.classList.toggle('is-active', i === active));
  const cur = items[active];
  if (cur) cur.scrollIntoView({ block: 'nearest' });
}

function update() {
  const input = document.getElementById('searchInput');
  const results = document.getElementById('searchResults');
  if (!input || !results) return;
  clearTimeout(timer);
  timer = setTimeout(() => renderResults(input.value, results), 70);
}

function renderResults(raw, results) {
  const q = raw.trim();
  active = -1;
  flat = [];
  if (!q) {
    results.innerHTML = `
      <div class="search-empty">
        <b>字里行间，皆可检索</b>
        输入关键词，同时查找手记正文、词条释义与金句。
        <div class="chip-row" style="justify-content:center;margin-top:14px">
          ${SUGGESTIONS.map((s) => `<button type="button" class="chip" data-suggest="${esc(s)}">${esc(s)}</button>`).join('')}
        </div>
      </div>`;
    return;
  }

  const res = ctx.store.search(q);
  let html = '';
  let idx = 0;

  if (res.entries.length) {
    html += `<div class="search-group-title">手记 · ${res.entries.length}</div>`;
    for (const e of res.entries) {
      const id = String(e.no);
      flat.push({ type: 'entry', id });
      html += `
        <button type="button" class="search-item" role="option" data-type="entry" data-id="${id}" data-idx="${idx++}">
          <span class="seal seal--sm" style="--vc:${e.volumeObj.color}">${e.volumeObj.seal}</span>
          <span class="search-item-body">
            <span class="search-item-title" style="display:block">第 ${pad2(e.no)} 页 · ${hl(e.title, q)}</span>
            <span class="search-item-sub">${hl(e.summary, q)}</span>
          </span>
          <span class="go-arrow">↗</span>
        </button>`;
    }
  }
  if (res.concepts.length) {
    html += `<div class="search-group-title">词条 · ${res.concepts.length}</div>`;
    for (const c of res.concepts) {
      flat.push({ type: 'concept', id: c.id });
      html += `
        <button type="button" class="search-item" role="option" data-type="concept" data-id="${esc(c.id)}" data-idx="${idx++}">
          <span class="seal seal--sm" style="--vc:${c.categoryObj.color}">${esc(c.categoryObj.name[0])}</span>
          <span class="search-item-body">
            <span class="search-item-title" style="display:block">${hl(c.name, q)} <span style="font-family:var(--font-sans);font-size:10px;letter-spacing:.1em;color:var(--gold-2);font-weight:400">${esc(c.en)}</span></span>
            <span class="search-item-sub">${hl(c.definition, q)}</span>
          </span>
          <span class="go-arrow">↗</span>
        </button>`;
    }
  }
  if (res.quotes.length) {
    html += `<div class="search-group-title">金句 · ${res.quotes.length}</div>`;
    for (const qt of res.quotes) {
      flat.push({ type: 'quote', id: String(qt.page) });
      html += `
        <button type="button" class="search-item" role="option" data-type="quote" data-id="${qt.page}" data-idx="${idx++}">
          <span class="seal seal--sm" style="--vc:${qt.volume.color}">${icon('quote')}</span>
          <span class="search-item-body">
            <span class="search-item-title" style="font-weight:500;font-size:14.5px">${hl(qt.text, q)}</span>
            <span class="search-item-sub">第 ${pad2(qt.page)} 页 · ${hl(qt.title, q)}</span>
          </span>
          <span class="go-arrow">↗</span>
        </button>`;
    }
  }

  if (!html) {
    results.innerHTML = `
      <div class="search-empty">
        <b>没有找到「${esc(q)}」</b>
        换个更短的关键词试试，或从这些词条开始。
        <div class="chip-row" style="justify-content:center;margin-top:14px">
          ${SUGGESTIONS.map((s) => `<button type="button" class="chip" data-suggest="${esc(s)}">${esc(s)}</button>`).join('')}
        </div>
      </div>`;
  } else {
    results.innerHTML = html;
  }
  results.scrollTop = 0;
}

function openItem(type, id) {
  closeSearch();
  if (type === 'entry') {
    ctx.openEntry(parseInt(id, 10));
  } else if (type === 'concept') {
    ctx.openConcept(id);
  } else if (type === 'quote') {
    window.location.hash = `#/page/${id}`;
  }
}
