// 墨匣 · 词条（概念星图 + 分类词条卡）
import { icon } from '../core/icons.js';
import { esc, pad2 } from '../core/utils.js';
import { renderStarMap } from '../components/starmap.js';

export function renderConcepts(app, ctx) {
  const { store, params = {} } = ctx;
  const state = {
    cat: store.categoryById.has(params.cat) ? params.cat : 'all'
  };

  app.innerHTML = `
    <div class="concepts-view">
      <header class="page-head" data-mark="鉴">
        <div class="page-head-main">
          <span class="eyebrow">CONCEPTS · ${store.stats.concepts} 个词条</span>
          <h1 class="page-title">词条</h1>
          <p class="page-desc">把手记里反复出现的概念抽出来，给一句可引用的解释，再标回原页。星图上的每颗星是一个词条，连线是它们之间的暗线；点按星点即可展开。</p>
        </div>
        <div class="page-head-side">
          <a class="btn btn--ghost btn--sm" href="#/book">${icon('list')} 查看全册目录</a>
        </div>
      </header>

      <section class="starmap-block" aria-label="词条星图">
        <div id="starmapHost"></div>
      </section>

      <div class="concept-filter" id="conceptFilter" role="tablist" aria-label="按分类筛选词条"></div>
      <div class="filter-result" id="conceptCount" style="margin-bottom:12px" aria-live="polite"></div>
      <div class="concept-grid" id="conceptGrid"></div>
    </div>`;

  const rootEl = app.querySelector('.concepts-view');

  renderStarMap(app.querySelector('#starmapHost'), store, {
    onPick: (id) => ctx.openConcept(id)
  });

  const filterEl = app.querySelector('#conceptFilter');
  const gridEl = app.querySelector('#conceptGrid');
  const countEl = app.querySelector('#conceptCount');

  function conceptCard(c) {
    const cat = c.categoryObj;
    return `
      <button type="button" class="concept-card" data-concept="${esc(c.id)}" style="--vc:${cat.color}" aria-label="查看词条：${esc(c.name)}">
        <span class="concept-card-top">
          <span class="concept-cat"><span class="dot"></span>${esc(cat.name)}</span>
          <span class="seal seal--sm" style="--vc:${cat.color}">${esc(cat.name[0])}</span>
        </span>
        <span class="concept-card-name">${esc(c.name)}</span>
        <span class="concept-card-en">${esc(c.en)}</span>
        <span class="concept-card-def">${esc(c.definition)}</span>
        <span class="concept-card-foot">
          <span class="pages">出现 ${c.pages.length} 页 · 第 ${c.pages.map(pad2).join('、')} 页</span>
          <span class="go">展开 ${icon('arrowRight')}</span>
        </span>
      </button>`;
  }

  function syncHash() {
    try {
      history.replaceState(null, '', `#/concepts${state.cat === 'all' ? '' : `?cat=${encodeURIComponent(state.cat)}`}`);
    } catch { /* ignore */ }
  }

  function update() {
    filterEl.innerHTML = `
      <button type="button" class="chip${state.cat === 'all' ? ' is-active' : ''}" data-cat="all" style="--vc:var(--celadon)">
        <span class="dot"></span>全部 <span class="count">${store.concepts.length}</span>
      </button>
      ${store.categories.map((c) => `
        <button type="button" class="chip${state.cat === c.id ? ' is-active' : ''}" data-cat="${c.id}" style="--vc:${c.color}">
          <span class="dot"></span>${esc(c.name)} <span class="count">${c.count}</span>
        </button>`).join('')}`;

    const list = state.cat === 'all' ? store.concepts : store.concepts.filter((c) => c.category === state.cat);
    const cat = state.cat !== 'all' ? store.categoryById.get(state.cat) : null;
    countEl.innerHTML = `共 <b style="font-family:var(--font-serif);color:var(--ink);font-size:15px">${list.length}</b> 个词条${
      cat ? ` · ${esc(cat.name)}：${esc(cat.desc)}` : ' · 点击任意词条查看释义、出现页与关联'
    }`;
    gridEl.innerHTML = list.map(conceptCard).join('');
    syncHash();
  }

  rootEl.addEventListener('click', (e) => {
    const catBtn = e.target.closest('[data-cat]');
    if (catBtn) {
      state.cat = catBtn.dataset.cat;
      update();
      return;
    }
    const card = e.target.closest('[data-concept]');
    if (card) {
      ctx.openConcept(card.dataset.concept, card);
    }
  });

  update();
}
