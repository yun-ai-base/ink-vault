// 墨匣 · 校勘录
import { icon } from '../core/icons.js';
import { esc, pad2, fmtText } from '../core/utils.js';

export function renderColophon(app, ctx) {
  const { store } = ctx;
  const s = store.stats;
  const pagesWithQ = store.entries.filter((e) => e.uncertain?.length);
  const notesByPage = new Map();
  for (const n of store.colophon.editorialNotes || []) {
    if (!notesByPage.has(n.page)) notesByPage.set(n.page, []);
    notesByPage.get(n.page).push(n);
  }
  const pageSet = new Set([...pagesWithQ.map((e) => e.no), ...notesByPage.keys()]);
  const pages = [...pageSet].sort((a, b) => a - b).map((no) => store.entryByNo.get(no)).filter(Boolean);

  app.innerHTML = `
    <div class="colophon-view">
      <header class="page-head" data-mark="校">
        <div class="page-head-main">
          <span class="eyebrow">COLOPHON · 校勘与修订</span>
          <h1 class="page-title">校勘</h1>
          <p class="page-desc">${esc(store.colophon.principle)}</p>
        </div>
      </header>

      <div class="colophon-top">
        <div class="colo-stat">
          <b>${s.pages}<small>页</small></b>
          <span>全数转录 · 起 01 讫 ${pad2(s.pages)}，无缺页</span>
        </div>
        <div class="colo-stat is-seal">
          <b>${s.uncertain}<small>处</small></b>
          <span>待校标注 · 分布于 ${pagesWithQ.length} 页，均以“□”留白</span>
        </div>
        <div class="colo-stat">
          <b>${s.notes}<small>条</small></b>
          <span>编者说明 · 出处、集句与说法辨析</span>
        </div>
      </div>

      <div class="privacy-band" style="margin-bottom:22px">
        <span class="seal seal--sm">则</span>
        <div>${esc(store.colophon.confidenceNote)}</div>
      </div>

      <section class="sec" style="margin-top:0" aria-labelledby="secQ">
        <div class="sec-head">
          <div class="sec-head-main">
            <h2 class="sec-title" id="secQ">逐页校勘 <small>BY PAGE</small></h2>
            <p class="sec-desc">点击左侧页码可跳到该页展读；每条待校都对应正文里的一个“□”，可直接对照上下文判断。</p>
          </div>
        </div>
        <div class="colophon-list">
          ${pages.map((e) => {
            const v = e.volumeObj;
            const notes = notesByPage.get(e.no) || [];
            return `
              <article class="colo-card" style="--vc:${v.color}">
                <a class="colo-page" href="#/page/${e.no}" aria-label="展读第 ${pad2(e.no)} 页">
                  <b>${pad2(e.no)}</b><small>页</small>
                </a>
                <div class="colo-body-main">
                  <div class="colo-head">
                    <span class="seal seal--sm" style="--vc:${v.color}">${esc(v.seal)}</span>
                    <a class="colo-title-link" href="#/page/${e.no}">第 ${pad2(e.no)} 页 · ${esc(e.title)}</a>
                    <span class="muted" style="font-size:11.5px">${esc(v.name)} · ${esc(e.form)}</span>
                  </div>
                  ${e.uncertain?.length ? `
                    <ul class="colo-note-list">
                      ${e.uncertain.map((u) => `<li>${fmtText(u)}</li>`).join('')}
                    </ul>` : ''}
                  ${notes.map((n) => `<p class="colo-editorial"><strong style="font-weight:500;color:var(--gold-2);font-size:11.5px;letter-spacing:.08em">编者说明 · </strong>${fmtText(n.text)}</p>`).join('')}
                </div>
              </article>`;
          }).join('')}
        </div>
      </section>

      <section class="sec" aria-labelledby="secRev">
        <div class="sec-head">
          <div class="sec-head-main">
            <h2 class="sec-title" id="secRev">修订记录 <small>CHANGELOG</small></h2>
            <p class="sec-desc">每次补正或新增手记，在这里记下一笔；数据与页面版本同步在 GitHub 仓库中。</p>
          </div>
        </div>
        <div class="rev-list">
          ${(store.colophon.revisions || []).map((r) => `
            <div class="rev-item">
              <span class="rev-date">${esc(r.date)}</span>
              <span>${esc(r.text)}</span>
            </div>`).join('')}
        </div>
        <div style="margin-top:22px">
          <a class="text-link" href="${esc(store.site.repo)}" target="_blank" rel="noopener">在 GitHub 上提交校勘修正 ${icon('arrowUpRight')}</a>
        </div>
      </section>
    </div>`;
}
