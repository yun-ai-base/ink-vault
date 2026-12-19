// 墨匣 · 全册目录与逐页展读
import { icon } from '../core/icons.js';
import { esc, pad2, fmtText } from '../core/utils.js';
import {
  renderBlocks, renderGoldPicks, renderConceptChips, renderUncertain, renderEditorialNote
} from '../components/modal.js';

/* ---------------- 目录 ---------------- */
export function renderBook(app, ctx) {
  const { store } = ctx;

  app.innerHTML = `
    <div class="book-view">
      <header class="page-head" data-mark="册">
        <div class="page-head-main">
          <span class="eyebrow">ARCHIVE · 第 01 至 ${pad2(store.stats.pages)} 页</span>
          <h1 class="page-title">全册</h1>
          <p class="page-desc">三十页手记的完整目录，按页序排列。点击任意条目在浮层阅读全文；想一页一页翻，就点右侧“展读”，进入逐页阅读模式，可用键盘 ← → 翻页。</p>
        </div>
        <div class="page-head-side book-tools">
          <a class="btn btn--primary btn--sm" href="#/page/1">${icon('book')} 逐页展读</a>
        </div>
      </header>

      <div class="book-list" id="bookList" role="list">
        ${store.entries.map((e) => {
          const v = e.volumeObj;
          const metaBits = [];
          if (e.uncertain.length) metaBits.push(`${e.uncertain.length} 处待校`);
          return `
            <div class="book-row" role="listitem" data-entry="${e.no}" tabindex="0" aria-label="第 ${pad2(e.no)} 页，${esc(e.title)}">
              <div class="book-no">${pad2(e.no)}<small>页</small></div>
              <div class="book-main">
                <div class="book-title">${esc(e.title)}</div>
                <div class="book-sub">${esc(e.summary)}${metaBits.length ? ` · ${metaBits.join(' · ')}` : ''}</div>
              </div>
              <div class="book-meta">
                <span class="seal seal--sm" style="--vc:${v.color}">${esc(v.seal)}</span>
                <span class="meta-text">${esc(v.name)} · ${esc(e.form)}</span>
                <a class="open-read" href="#/page/${e.no}" data-read="${e.no}" aria-label="逐页展读第 ${pad2(e.no)} 页">展读 ${icon('arrowRight')}</a>
              </div>
            </div>`;
        }).join('')}
      </div>
    </div>`;

  const rootEl = app.querySelector('.book-view');

  rootEl.addEventListener('click', (e) => {
    const read = e.target.closest('[data-read]');
    if (read) return; // 交给原生链接跳转
    const row = e.target.closest('.book-row');
    if (row) {
      const no = parseInt(row.dataset.entry, 10);
      ctx.openEntry(no, row);
    }
  });

  rootEl.addEventListener('keydown', (e) => {
    if ((e.key === 'Enter' || e.key === ' ') && e.target.classList?.contains('book-row')) {
      const link = e.target.querySelector('[data-read]');
      if (document.activeElement === link) return;
      e.preventDefault();
      ctx.openEntry(parseInt(e.target.dataset.entry, 10), e.target);
    }
  });
}

/* ---------------- 逐页展读 ---------------- */
export function renderReader(app, ctx) {
  const { store } = ctx;
  const total = store.entries.length;
  const no = ctx.no;
  const entry = store.entryByNo.get(no);

  if (!entry) {
    app.innerHTML = `
      <div class="empty-state" style="margin-top:30px">
        <span class="seal seal--lg">佚</span>
        <b>全册里没有第 ${esc(String(no))} 页</b>
        <p>这册手记共 ${total} 页，起 01 讫 ${pad2(total)}。</p>
        <div style="margin-top:16px"><a class="btn btn--primary btn--sm" href="#/book">返回全册目录</a></div>
      </div>`;
    return;
  }

  const v = entry.volumeObj;
  const prevNo = no > 1 ? no - 1 : null;
  const nextNo = no < total ? no + 1 : null;
  const uncertainSet = new Set(store.entries.filter((e) => e.uncertain.length).map((e) => e.no));

  app.innerHTML = `
    <div class="reader-view" style="--vc:${v.color}">
      <header class="page-head" data-mark="册" style="--vc:${v.color}">
        <div class="page-head-main">
          <span class="eyebrow">READER · 逐页展读</span>
          <h1 class="page-title" style="font-size:clamp(26px,3.2vw,38px);display:flex;align-items:baseline;gap:12px;flex-wrap:wrap">
            第 ${pad2(no)} 页
            <span style="font-family:var(--font-sans);font-size:12px;letter-spacing:.14em;color:var(--ink-4);font-weight:400">/ 共 ${total} 页</span>
          </h1>
        </div>
        <div class="page-head-side">
          <a class="btn btn--ghost btn--sm" href="#/book">${icon('list')} 返回目录</a>
          <a class="btn btn--ghost btn--sm" href="#/volumes?vol=${v.id}">${icon('book')} 同卷手记</a>
        </div>
      </header>

      <div class="reader">
        <article class="reader-sheet" style="--vc:${v.color}" aria-labelledby="readerTitle">
          <div class="sheet-head">
            <div class="sheet-kicker">
              <span class="seal seal--sm" style="--vc:${v.color}">${esc(v.seal)}</span>
              <span>卷${'一二三四五六'[v.order - 1] || v.order} · ${esc(v.name)}</span>
              <span class="sep"></span>
              <span>${esc(entry.form)}</span>
              <span class="sep"></span>
              <span>${entry.uncertain.length ? `${entry.uncertain.length} 处待校` : '无待校字'}</span>
            </div>
            <h2 class="sheet-title" id="readerTitle">${esc(entry.title)}</h2>
            <p class="sheet-summary">${esc(entry.summary)}</p>
            <div class="sheet-tags">
              ${entry.tags.map((t) => `<a class="tag" href="#/volumes?tag=${encodeURIComponent(t)}">${esc(t)}</a>`).join('')}
            </div>
          </div>

          <div class="sheet-body">
            <div class="transcript">${renderBlocks(entry.blocks)}</div>
            ${renderGoldPicks(entry)}
            ${renderConceptChips(entry, store)}
            ${renderUncertain(entry)}
            ${renderEditorialNote(entry, store)}
          </div>

          <div class="sheet-foot">
            ${prevNo
              ? `<a class="sheet-nav-btn" href="#/page/${prevNo}" data-step>${icon('arrowLeft')} <span>上一页 · ${pad2(prevNo)}</span></a>`
              : `<span class="sheet-nav-btn" disabled>${icon('arrowLeft')} <span>已是首页</span></span>`}
            <span class="sheet-pos">${pad2(no)} / ${pad2(total)}</span>
            ${nextNo
              ? `<a class="sheet-nav-btn" href="#/page/${nextNo}" data-step><span>下一页 · ${pad2(nextNo)}</span> ${icon('arrowRight')}</a>`
              : `<span class="sheet-nav-btn" disabled><span>已至末页</span> ${icon('arrowRight')}</span>`}
          </div>
        </article>

        <aside class="reader-aside" aria-label="页签与导航">
          <div class="aside-card">
            <div class="aside-title">页签 <span>01 — ${pad2(total)} · ● 待校</span></div>
            <div class="pchip-grid">
              ${store.entries.map((e) => `
                <a class="pchip${e.no === no ? ' is-on' : ''}${uncertainSet.has(e.no) ? ' has-q' : ''}" href="#/page/${e.no}"
                  aria-label="第 ${pad2(e.no)} 页${e.no === no ? '（当前页）' : ''}"${e.no === no ? ' aria-current="page"' : ''}>${pad2(e.no)}</a>`).join('')}
            </div>
          </div>
          <div class="aside-card">
            <div class="aside-title">本页速览</div>
            <div style="display:flex;flex-direction:column;gap:7px;font-size:12px;color:var(--ink-3);line-height:1.7">
              <span>金句 · ${entry.gold.length ? `<b style="color:var(--ink-2);font-weight:500">${entry.gold.length} 句</b>（点击可复制）` : '本页未设金句'}</span>
              <span>词条 · <b style="color:var(--ink-2);font-weight:500">${entry.concepts.length} 个</b>${entry.concepts.length ? '（点击展开）' : ''}</span>
              <span>校勘 · ${entry.uncertain.length ? `<b style="color:var(--seal);font-weight:500">${entry.uncertain.length} 处待校</b>` : '字迹清晰'}</span>
            </div>
          </div>
          <a class="aside-back" href="#/book">${icon('list')} 返回全册目录</a>
        </aside>
      </div>
    </div>`;

  const rootEl = app.querySelector('.reader-view');
  rootEl.addEventListener('click', (e) => {
    const cJump = e.target.closest('[data-concept-jump]');
    if (cJump) {
      e.preventDefault();
      ctx.openConcept(cJump.dataset.conceptJump, cJump);
    }
  });
}
