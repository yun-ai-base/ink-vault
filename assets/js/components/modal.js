// 墨匣 · 手记 / 词条详情模态层（保留底层滚动位置、支持键盘与深链）
import { icon } from '../core/icons.js';
import { esc, fmtText, pad2 } from '../core/utils.js';

let state = null; // { kind, savedY, prevHash, trigger, onKey, ctx, conceptId }

/* ---------------- 正文区块渲染 ---------------- */
export function renderBlocks(blocks = []) {
  return blocks.map((b) => {
    switch (b.t) {
      case 'q':
        return `<blockquote class="t-q">${fmtText(b.text)}</blockquote>`;
      case 'attr':
        return `<p class="t-attr">${fmtText(b.text)}</p>`;
      case 'poem':
        return `<div class="t-poem">${(b.lines || []).map((l) => `<span class="line">${fmtText(l)}</span>`).join('')}</div>`;
      case 'ol':
        return `<ol class="t-ol">${(b.items || []).map((i) => `<li>${fmtText(i)}</li>`).join('')}</ol>`;
      case 'ul':
        return `<ul class="t-ul">${(b.items || []).map((i) => `<li>${fmtText(i)}</li>`).join('')}</ul>`;
      case 'p':
      default:
        return `<p class="t-p">${fmtText(b.text || '')}</p>`;
    }
  }).join('');
}

export function renderGoldPicks(entry) {
  if (!entry.gold?.length) return '';
  return `
    <div class="modal-block">
      <div class="modal-block-title">页中金句 · 点击复制</div>
      <div class="gold-picks">
        ${entry.gold.map((g) => `
          <button class="gold-pick" type="button" data-copy="${esc(g)}" title="复制这句话">
            ${icon('quote')}<span>${fmtText(g)}</span>
          </button>`).join('')}
      </div>
    </div>`;
}

export function renderUncertain(entry) {
  if (!entry.uncertain?.length) return '';
  return `
    <div class="modal-block">
      <div class="note-box">
        <div class="note-box-title">${icon('compass')} 待校勘 · ${entry.uncertain.length} 处</div>
        <ul class="note-list">${entry.uncertain.map((u) => `<li>${fmtText(u)}</li>`).join('')}</ul>
      </div>
    </div>`;
}

export function renderEditorialNote(entry, store) {
  const note = store.colophon.editorialNotes?.find((n) => n.page === entry.no);
  if (!note) return '';
  return `
    <div class="modal-block">
      <div class="note-box note-box--gold">
        <div class="note-box-title">${icon('book')} 编者说明</div>
        <p style="font-size:12.8px;line-height:1.8;color:var(--ink-2)">${fmtText(note.text)}</p>
      </div>
    </div>`;
}

export function renderConceptChips(entry, store) {
  if (!entry.concepts?.length) return '';
  return `
    <div class="modal-block">
      <div class="modal-block-title">关联词条 · ${entry.concepts.length}</div>
      <div class="concept-chip-row">
        ${entry.concepts.map((id) => {
          const c = store.conceptById.get(id);
          if (!c) return '';
          return `<button type="button" class="concept-chip" style="--vc:${c.categoryObj.color}" data-concept-jump="${esc(c.id)}">
            <span class="dot"></span>${esc(c.name)}
          </button>`;
        }).join('')}
      </div>
    </div>`;
}

export function renderEntryParagraph(entry, store, { showGold = true, showFoot = true } = {}) {
  const vol = entry.volumeObj;
  return `
    <div class="modal-head" style="--vc:${vol.color}">
      <div class="modal-kicker">
        <span class="entry-page">第 <b>${pad2(entry.no)}</b> 页</span>
        <span class="sep"></span>
        <span class="seal seal--sm" style="--vc:${vol.color}">${vol.seal}</span>
        <span>卷${'一二三四五六'[vol.order - 1] || vol.order} · ${esc(vol.name)}</span>
        <span class="sep"></span>
        <span>${esc(entry.form)}</span>
      </div>
      <h2 class="modal-title" id="modalTitle">${esc(entry.title)}</h2>
      <p class="modal-subtitle">${esc(entry.summary)}</p>
      <button type="button" class="modal-close" data-modal-close aria-label="关闭详情">${icon('close')}</button>
    </div>
    <div class="modal-scroll">
      <div class="transcript">${renderBlocks(entry.blocks)}</div>
      ${showGold ? renderGoldPicks(entry) : ''}
      <div class="modal-block">
        <div class="modal-block-title">标签</div>
        <div class="tag-list">
          ${entry.tags.map((t) => `<button type="button" class="tag" data-tag-jump="${esc(t)}">${esc(t)}</button>`).join('')}
        </div>
      </div>
      ${renderConceptChips(entry, store)}
      ${renderUncertain(entry)}
      ${renderEditorialNote(entry, store)}
    </div>
    ${showFoot ? `
    <div class="modal-foot">
      <button type="button" class="btn btn--ghost btn--sm" data-entry-step="-1" ${entry.no <= 1 ? 'disabled' : ''}>
        ${icon('arrowLeft')} 上一页
      </button>
      <span class="sheet-pos">${pad2(entry.no)} / ${store.entries.length}</span>
      <button type="button" class="btn btn--ghost btn--sm" data-entry-step="1" ${entry.no >= store.entries.length ? 'disabled' : ''}>
        下一页 ${icon('arrowRight')}
      </button>
    </div>` : ''}
  `;
}

function renderConceptInner(concept, store) {
  const cat = concept.categoryObj;
  const pages = concept.pages.map((no) => store.entryByNo.get(no)).filter(Boolean);
  const related = (concept.related || []).map((id) => store.conceptById.get(id)).filter(Boolean);
  return `
    <div class="modal-head concept-modal-head" style="--vc:${cat.color}">
      <div class="modal-kicker">
        <span class="seal seal--sm" style="--vc:${cat.color}">${esc(cat.name[0])}</span>
        <span>${esc(cat.name)}</span>
        <span class="sep"></span>
        <span>${esc(cat.en)}</span>
      </div>
      <h2 class="concept-name" id="modalTitle">${esc(concept.name)}</h2>
      <div class="concept-en">${esc(concept.en)}</div>
      <button type="button" class="modal-close" data-modal-close aria-label="关闭词条">${icon('close')}</button>
    </div>
    <div class="modal-scroll">
      <p class="concept-def">${fmtText(concept.definition)}</p>
      ${concept.caution ? `
        <div class="modal-block">
          <div class="note-box note-box--gold">
            <div class="note-box-title">${icon('compass')} 辨析 · 勿照单全收</div>
            <p style="font-size:12.8px;line-height:1.8;color:var(--ink-2)">${fmtText(concept.caution)}</p>
          </div>
        </div>` : ''}
      <div class="modal-block">
        <div class="modal-block-title">出现页 · ${pages.length} 处</div>
        <div class="occ-list">
          ${pages.map((e) => `
            <button type="button" class="occ-item" style="--vc:${e.volumeObj.color}" data-goto-page="${e.no}">
              <span class="seal seal--sm" style="--vc:${e.volumeObj.color}">${e.volumeObj.seal}</span>
              <span class="occ-body">
                <span class="occ-title" style="display:block">第 ${pad2(e.no)} 页 · ${esc(e.title)}</span>
                <span class="occ-sub" style="display:block">${esc(e.gold[0] || e.summary)}</span>
              </span>
              ${icon('arrowRight')}
            </button>`).join('')}
        </div>
      </div>
      ${related.length ? `
        <div class="modal-block">
          <div class="modal-block-title">相关词条</div>
          <div class="concept-chip-row">
            ${related.map((c) => `<button type="button" class="concept-chip" style="--vc:${c.categoryObj.color}" data-concept-jump="${esc(c.id)}"><span class="dot"></span>${esc(c.name)}</button>`).join('')}
          </div>
        </div>` : ''}
    </div>
  `;
}

/* ---------------- 打开 / 关闭 ---------------- */
function lockScroll() {
  const scrollBar = window.innerWidth - document.documentElement.clientWidth;
  document.body.style.overflow = 'hidden';
  if (scrollBar > 0) document.body.style.paddingRight = `${scrollBar}px`;
}
function unlockScroll() {
  document.body.style.overflow = '';
  document.body.style.paddingRight = '';
}

function onKeydown(e) {
  if (!state) return;
  if (e.key === 'Escape') {
    e.preventDefault();
    closeModal();
    return;
  }
  if (e.key === 'Tab') {
    const modal = document.querySelector('#overlayRoot .modal');
    if (!modal) return;
    const focusables = Array.from(modal.querySelectorAll('button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])'))
      .filter((el) => el.offsetParent !== null);
    if (!focusables.length) { e.preventDefault(); modal.focus(); return; }
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (e.shiftKey && (document.activeElement === first || document.activeElement === modal)) {
      e.preventDefault(); last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault(); first.focus();
    }
  }
}

function mount(innerHtml, { kind, ctx, trigger, conceptId = null }) {
  const root = document.getElementById('overlayRoot');
  if (state) {
    const modal = root.querySelector('.modal');
    modal.innerHTML = innerHtml;
    modal.className = kind === 'concept' ? 'modal modal--concept' : 'modal';
    modal.style.setProperty('--vc', kind === 'concept' ? '#7FA8A2' : '');
    state.kind = kind;
    state.conceptId = conceptId;
    const scroller = root.querySelector('.modal-scroll');
    if (scroller) scroller.scrollTop = 0;
    return;
  }

  const savedY = window.scrollY;
  const prevHash = window.location.hash || '#/';
  state = { kind, ctx, trigger, savedY, prevHash, conceptId };
  lockScroll();

  const overlay = document.createElement('div');
  overlay.className = 'overlay';
  overlay.dataset.overlay = '1';
  overlay.innerHTML = `<div class="modal" role="dialog" aria-modal="true" aria-labelledby="modalTitle" tabindex="-1">${innerHtml}</div>`;
  root.appendChild(overlay);

  const modal = overlay.querySelector('.modal');
  if (conceptId) modal.style.setProperty('--vc', conceptByIdColor(ctx.store, conceptId));

  overlay.addEventListener('click', (e) => {
    const t = e.target;
    if (t === overlay || t.closest('[data-modal-close]')) {
      closeModal();
      return;
    }
    const step = t.closest('[data-entry-step]');
    if (step) {
      stepEntry(parseInt(step.dataset.entryStep, 10));
      return;
    }
    const gotoPage = t.closest('[data-goto-page]');
    if (gotoPage) {
      const no = parseInt(gotoPage.dataset.gotoPage, 10);
      closeModal({ restoreScroll: false, restoreFocus: false });
      window.location.hash = `#/page/${no}`;
      return;
    }
    const cJump = t.closest('[data-concept-jump]');
    if (cJump) {
      openConceptModal(cJump.dataset.conceptJump, ctx, { replace: true });
      return;
    }
    const tagJump = t.closest('[data-tag-jump]');
    if (tagJump) {
      const tag = tagJump.dataset.tagJump;
      closeModal({ restoreScroll: false, restoreFocus: false });
      window.location.hash = `#/volumes?tag=${encodeURIComponent(tag)}`;
      return;
    }
  });

  document.addEventListener('keydown', onKeydown, true);
  requestAnimationFrame(() => modal.focus({ preventScroll: true }));
}

function conceptByIdColor(store, id) {
  return store.conceptById.get(id)?.categoryObj?.color || '#7FA8A2';
}

function switchEntry(no, ctx) {
  const entry = ctx.store.entryByNo.get(no);
  if (!entry) return;
  const root = document.getElementById('overlayRoot');
  const overlay = root.querySelector('[data-overlay]');
  if (!overlay) return;
  const html = renderEntryParagraph(entry, ctx.store);
  overlay.innerHTML = `<div class="modal" role="dialog" aria-modal="true" aria-labelledby="modalTitle" tabindex="-1" style="--vc:${entry.volumeObj.color}">${html}</div>`;
  state.kind = 'entry';
  overlay.querySelector('.modal').focus({ preventScroll: true });
}

function stepEntry(delta) {
  if (!state) return;
  const overlay = document.getElementById('overlayRoot')?.querySelector('[data-overlay]');
  if (!overlay) return;
  const pos = overlay.querySelector('.sheet-pos')?.textContent || '';
  const cur = parseInt(pos.split('/')[0], 10);
  if (Number.isFinite(cur)) switchEntry(cur + delta, state.ctx);
}

export function openEntryModal(no, ctx, trigger = null) {
  const entry = ctx.store.entryByNo.get(no);
  if (!entry) return;
  const html = renderEntryParagraph(entry, ctx.store);
  mount(html, { kind: 'entry', ctx, trigger });
  const modal = document.querySelector('#overlayRoot .modal');
  if (modal) modal.style.setProperty('--vc', entry.volumeObj.color);
}

export function openConceptModal(id, ctx, { replace = false, trigger = null } = {}) {
  const concept = ctx.store.conceptById.get(id);
  if (!concept) return;
  const html = renderConceptInner(concept, ctx.store);
  mount(html, { kind: 'concept', ctx, trigger, conceptId: id });
  const modal = document.querySelector('#overlayRoot .modal');
  if (modal) modal.style.setProperty('--vc', concept.categoryObj.color);

  // 在词条视图内打开时，同步可分享链接（不触发路由，保留滚动位置）
  if (ctx.currentSection === 'concepts') {
    try { history.replaceState(null, '', `#/concept/${encodeURIComponent(id)}`); } catch { /* ignore */ }
  }
}

export function closeModal({ restoreScroll = true, restoreFocus = true } = {}) {
  if (!state) return;
  const { savedY, trigger, ctx, prevHash } = state;
  const overlay = document.getElementById('overlayRoot')?.querySelector('[data-overlay]');
  overlay?.remove();
  document.removeEventListener('keydown', onKeydown, true);
  unlockScroll();

  // 从词条深链进入时，关闭后回到词条列表
  if (ctx && ctx.currentSection === 'concepts' && window.location.hash.startsWith('#/concept/')) {
    try { history.replaceState(null, '', '#/concepts'); } catch { /* ignore */ }
  } else if (window.location.hash.startsWith('#/concept/') && prevHash && !prevHash.startsWith('#/concept/')) {
    try { history.replaceState(null, '', prevHash); } catch { /* ignore */ }
  }

  state = null;
  if (restoreScroll) {
    const html = document.documentElement;
    const prevBehavior = html.style.scrollBehavior;
    html.style.scrollBehavior = 'auto';
    window.scrollTo(0, savedY);
    html.style.scrollBehavior = prevBehavior;
  }
  if (restoreFocus && trigger && document.contains(trigger)) {
    try { trigger.focus({ preventScroll: true }); } catch { /* ignore */ }
  }
}

export function isModalOpen() { return !!state; }
