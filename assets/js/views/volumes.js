// 墨匣 · 六卷（按卷目 / 体裁 / 标签筛选手记）
import { icon } from '../core/icons.js';
import { esc, pad2, fmtText, clampText } from '../core/utils.js';

export function renderVolumes(app, ctx) {
  const { store, params = {} } = ctx;

  const state = {
    vol: store.volumeById.has(params.vol) ? params.vol : 'all',
    form: store.forms.some((f) => f.name === params.form) ? params.form : 'all',
    tag: params.tag && store.tags.some((t) => t.name === params.tag) ? params.tag : null
  };

  const volIndex = (id) => Math.max(0, store.volumes.findIndex((v) => v.id === id));

  app.innerHTML = `
    <div class="volumes-view">
      <header class="page-head" data-mark="卷">
        <div class="page-head-main">
          <span class="eyebrow">VOLUMES · 六卷三十页</span>
          <h1 class="page-title">六卷</h1>
          <p class="page-desc">按主题卷目归档，可叠加体裁与标签筛选。点击任意一页，在浮层中阅读逐字转录、金句、关联词条与校勘提示——关闭后仍回到你原先的位置。</p>
        </div>
      </header>

      <div class="filter-bar" role="region" aria-label="筛选手记">
        <div class="filter-row">
          <div class="filter-chips" id="volChips" role="group" aria-label="按卷目筛选"></div>
        </div>
        <div class="filter-meta">
          <div class="filter-row" style="gap:8px">
            <label class="sr-only" for="formSelect">按体裁筛选</label>
            <select class="select" id="formSelect"></select>
            <span id="activeTag"></span>
            <button type="button" class="filter-clear" id="clearFilters" hidden>${icon('close')} 清除筛选</button>
          </div>
          <div class="filter-result" id="resultCount" aria-live="polite"></div>
        </div>
      </div>

      <div id="volBanner"></div>
      <div class="entry-grid" id="entryList"></div>
    </div>`;

  const rootEl = app.querySelector('.volumes-view');
  const els = {
    chips: app.querySelector('#volChips'),
    form: app.querySelector('#formSelect'),
    activeTag: app.querySelector('#activeTag'),
    clear: app.querySelector('#clearFilters'),
    count: app.querySelector('#resultCount'),
    banner: app.querySelector('#volBanner'),
    list: app.querySelector('#entryList')
  };

  // 体裁下拉只渲染一次
  els.form.innerHTML = `
    <option value="all">全部体裁 · ${store.entries.length}</option>
    ${store.forms.map((f) => `<option value="${esc(f.name)}">${esc(f.name)} · ${f.count}</option>`).join('')}`;

  function filtered() {
    return store.entries.filter((e) => {
      if (state.vol !== 'all' && e.volume !== state.vol) return false;
      if (state.form !== 'all' && e.form !== state.form) return false;
      if (state.tag && !e.tags.includes(state.tag)) return false;
      return true;
    });
  }

  function syncHash() {
    const q = new URLSearchParams();
    if (state.vol !== 'all') q.set('vol', state.vol);
    if (state.form !== 'all') q.set('form', state.form);
    if (state.tag) q.set('tag', state.tag);
    const qs = q.toString();
    try { history.replaceState(null, '', `#/volumes${qs ? '?' + qs : ''}`); } catch { /* ignore */ }
  }

  function entryCard(e) {
    const v = e.volumeObj;
    const preview = e.gold[0] || clampText(e.transcriptText.replace(/\n/g, ' '), 52);
    const metaBits = [];
    if (e.concepts.length) metaBits.push(`${e.concepts.length} 个关联词条`);
    if (e.uncertain.length) metaBits.push(`${e.uncertain.length} 处待校`);
    if (!metaBits.length) metaBits.push(v.en);
    return `
      <article class="entry-card" style="--vc:${v.color}" data-entry="${e.no}" tabindex="-1" aria-labelledby="et-${e.no}">
        <div class="entry-top">
          <span class="entry-page">第 <b>${pad2(e.no)}</b> 页</span>
          <span class="entry-vol"><span class="seal seal--sm">${esc(v.seal)}</span>${esc(v.name)} · ${esc(e.form)}</span>
        </div>
        <h3 class="entry-title" id="et-${e.no}">
          <button type="button" class="entry-title-btn" data-open-entry="${e.no}">${esc(e.title)}</button>
        </h3>
        <p class="entry-summary">${esc(e.summary)}</p>
        <p class="entry-quote">${fmtText(preview)}</p>
        <div class="tag-list">
          ${e.tags.map((t) => `<button type="button" class="tag${state.tag === t ? ' is-active' : ''}" data-tag="${esc(t)}">${esc(t)}</button>`).join('')}
        </div>
        <div class="entry-foot">
          <span>${metaBits.join(' · ')}</span>
          <span class="go">读全文 ${icon('arrowRight')}</span>
        </div>
      </article>`;
  }

  function update() {
    const list = filtered();

    // 卷目筛选片
    els.chips.innerHTML = `
      <button type="button" class="chip${state.vol === 'all' ? ' is-active' : ''}" data-vol="all" style="--vc:var(--celadon)">
        <span class="dot"></span>全部 <span class="count">${store.entries.length}</span>
      </button>
      ${store.volumes.map((v) => `
        <button type="button" class="chip${state.vol === v.id ? ' is-active' : ''}" data-vol="${v.id}" style="--vc:${v.color}">
          <span class="dot"></span>${esc(v.name)} <span class="count">${v.count}</span>
        </button>`).join('')}`;

    els.form.value = state.form;

    els.activeTag.innerHTML = state.tag
      ? `<span class="tag is-active" style="padding:6px 9px">${esc(state.tag)}</span>`
      : '';

    els.clear.hidden = !(state.vol !== 'all' || state.form !== 'all' || state.tag);

    els.count.innerHTML = `共 <b>${list.length}</b> 页手记${
      state.vol === 'all' && state.form === 'all' && !state.tag
        ? ' · 按页序 01 → 30'
        : ' · 已筛选'
    }`;

    // 当前卷旗标
    if (state.vol !== 'all') {
      const v = store.volumeById.get(state.vol);
      els.banner.innerHTML = `
        <div class="vol-banner" style="--vc:${v.color}">
          <div class="vol-banner-left">
            <span class="seal seal--md">${esc(v.seal)}</span>
            <div>
              <div class="vol-banner-name">卷${'一二三四五六'[volIndex(v.id)]} · ${esc(v.name)} <span style="font-family:var(--font-sans);font-size:10px;letter-spacing:.18em;color:var(--ink-4);font-weight:400;margin-left:4px">${esc(v.en)}</span></div>
              <div class="vol-banner-motto">${esc(v.motto)}</div>
            </div>
          </div>
          <div class="vol-banner-count"><b>${list.length}</b>/ ${v.count} 页</div>
        </div>`;
    } else {
      els.banner.innerHTML = '';
    }

    // 列表
    if (!list.length) {
      els.list.innerHTML = `
        <div class="empty-state" style="grid-column:1/-1">
          <span class="seal seal--lg">空</span>
          <b>这一格暂时没有手记</b>
          <p>试试放宽筛选条件，或回到全部三十页。</p>
          <div style="margin-top:16px"><button type="button" class="btn btn--ghost btn--sm" data-clear-filters>清除全部筛选</button></div>
        </div>`;
    } else {
      els.list.innerHTML = list.map(entryCard).join('');
    }

    syncHash();
  }

  // 事件（容器级委托，筛选更新时无需重复绑定）
  rootEl.addEventListener('click', (e) => {
    const volBtn = e.target.closest('[data-vol]');
    if (volBtn) {
      state.vol = volBtn.dataset.vol;
      update();
      return;
    }
    const tagBtn = e.target.closest('[data-tag]');
    if (tagBtn) {
      e.preventDefault();
      e.stopPropagation();
      const t = tagBtn.dataset.tag;
      state.tag = state.tag === t ? null : t;
      update();
      return;
    }
    if (e.target.closest('#clearFilters') || e.target.closest('[data-clear-filters]')) {
      state.vol = 'all'; state.form = 'all'; state.tag = null;
      update();
      return;
    }
    const card = e.target.closest('.entry-card');
    if (card) {
      const no = parseInt(card.dataset.entry, 10);
      const trigger = card.querySelector('.entry-title-btn') || card;
      ctx.openEntry(no, trigger);
    }
  });

  rootEl.addEventListener('change', (e) => {
    if (e.target === els.form) {
      state.form = els.form.value;
      update();
    }
  });

  // 键盘：卡片内 Enter / 空格触发
  rootEl.addEventListener('keydown', (e) => {
    if ((e.key === 'Enter' || e.key === ' ') && e.target.classList?.contains('entry-card')) {
      e.preventDefault();
      ctx.openEntry(parseInt(e.target.dataset.entry, 10), e.target);
    }
  });

  update();
}
