// 墨匣 · 应用入口：主题、导航、路由与全局事件
import { loadStore } from './core/store.js';
import { parseHash, ROUTE_LABELS } from './core/router.js';
import { icon } from './core/icons.js';
import { esc, pad2, copyText, toast, storageGet, storageSet, prefersReducedMotion } from './core/utils.js';
import { initSearch, openSearch, closeSearch, isSearchOpen } from './components/search.js';
import { openEntryModal, openConceptModal, closeModal, isModalOpen } from './components/modal.js';
import { renderHome } from './views/home.js';
import { renderVolumes } from './views/volumes.js';
import { renderConcepts } from './views/concepts.js';
import { renderBook, renderReader } from './views/book.js';
import { renderColophon } from './views/colophon.js';
import { renderAbout } from './views/about.js';

const THEME_KEY = 'inkvault-theme';
const app = document.getElementById('app');

/* ---------------- 主题 ---------------- */
function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  const dark = theme === 'dark';
  document.querySelectorAll('[data-theme-toggle]').forEach((btn) => {
    btn.innerHTML = icon(dark ? 'sun' : 'moon');
    btn.setAttribute('aria-label', dark ? '切换为昼读' : '切换为夜读');
    btn.setAttribute('title', dark ? '切换为昼读（青瓷月色）' : '切换为夜读（墨青月色）');
  });
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', dark ? '#0C1617' : '#F1F5F3');
}
function initTheme() {
  const saved = storageGet(THEME_KEY, 'light');
  applyTheme(saved === 'dark' ? 'dark' : 'light');
  document.querySelectorAll('[data-theme-toggle]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
      storageSet(THEME_KEY, next);
      applyTheme(next);
    });
  });
}

/* ---------------- 导航 ---------------- */
function initNav(store) {
  const rail = document.getElementById('railNav');
  const dock = document.getElementById('dockNav');
  const byId = new Map(store.site.nav.map((n) => [n.id, n]));

  rail.innerHTML = store.site.nav.map((n) => `
    <a class="rail-link" href="${n.path}" data-nav="${n.id}">
      <span class="seal">${esc(n.seal)}</span>
      <span>${esc(n.label)}</span>
    </a>`).join('');

  dock.innerHTML = store.site.mobileNav.map((id) => {
    const n = byId.get(id);
    if (!n) return '';
    return `
      <a class="dock-link" href="${n.path}" data-nav="${n.id}">
        <span class="seal">${esc(n.seal)}</span>
        <span>${esc(n.label)}</span>
      </a>`;
  }).join('');
}

function setActiveNav(section) {
  document.querySelectorAll('[data-nav]').forEach((a) => {
    const on = a.dataset.nav === section;
    a.classList.toggle('is-active', on);
    if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  });
}

/* ---------------- 全局：复制 / 滚动条宽度等 ---------------- */
function initGlobal() {
  document.addEventListener('click', async (e) => {
    const btn = e.target.closest('[data-copy]');
    if (!btn) return;
    const text = btn.dataset.copy || '';
    if (!text) return;
    const ok = await copyText(text);
    toast(ok ? '已复制到剪贴板' : '复制失败，请手动选择文字');
  });
}

/* ---------------- 启动 ---------------- */
async function boot() {
  initTheme();
  initGlobal();

  let store;
  try {
    store = await loadStore();
  } catch (err) {
    console.error(err);
    app.innerHTML = `
      <div class="empty-state" style="margin-top:40px">
        <span class="seal seal--lg">待</span>
        <b>数据未能加载</b>
        <p>请通过 HTTP 服务访问此站点（例如在项目根目录运行 <code>python -m http.server 8080</code>），不要直接双击 index.html。<br>线上地址：<a href="${esc('https://yun-ai-base.github.io/ink-vault/')}" style="color:var(--celadon-deep)">yun-ai-base.github.io/ink-vault/</a></p>
        <p style="margin-top:8px;font-size:11.5px;color:var(--ink-4)">${esc(err.message || String(err))}</p>
      </div>`;
    return;
  }

  initNav(store);

  const ctx = {
    store,
    currentSection: 'home',
    currentName: 'home',
    params: {},
    openEntry(no, trigger = null) { openEntryModal(no, ctx, trigger); },
    openConcept(id, trigger = null) { openConceptModal(id, ctx, { trigger }); }
  };

  initSearch(ctx);

  let lastRoute = null;

  function titleFor(route) {
    const t = store.site.title;
    switch (route.name) {
      case 'home': return `${t} · ${store.site.subtitle}`;
      case 'volumes': return `六卷 · ${t}`;
      case 'concepts': return `词条星图 · ${t}`;
      case 'concept': {
        const c = store.conceptById.get(route.id);
        return c ? `${c.name} · 词条 · ${t}` : `词条 · ${t}`;
      }
      case 'book': return `全册目录 · ${t}`;
      case 'page': return `第 ${pad2(route.no)} 页 · ${t}`;
      case 'colophon': return `校勘录 · ${t}`;
      case 'about': return `关于 · ${t}`;
      default: return `${t} · ${store.site.subtitle}`;
    }
  }

  function renderNotFound() {
    app.innerHTML = `
      <div class="empty-state" style="margin-top:40px">
        <span class="seal seal--lg">迷</span>
        <b>这条小径没有通向任何一页</b>
        <p>链接可能写错了，或者这一页尚未收录。</p>
        <div style="margin-top:16px"><a class="btn btn--primary btn--sm" href="#/">回到卷首</a></div>
      </div>`;
  }

  function handleRoute() {
    const route = parseHash();
    // 外部路由切换时收起所有浮层，避免状态错位
    if (isModalOpen()) closeModal({ restoreScroll: false, restoreFocus: false });
    if (isSearchOpen()) closeSearch();

    ctx.params = route.params || {};
    ctx.currentSection = route.section || 'home';
    ctx.currentName = route.name;
    ctx.no = route.no;
    setActiveNav(ctx.currentSection);

    app.innerHTML = '';

    switch (route.name) {
      case 'home':
        renderHome(app, ctx);
        break;
      case 'volumes':
        renderVolumes(app, ctx);
        break;
      case 'concepts':
        renderConcepts(app, ctx);
        break;
      case 'concept': {
        renderConcepts(app, ctx);
        if (route.id && store.conceptById.has(route.id)) {
          openConceptModal(route.id, ctx, { trigger: null });
        } else {
          toast('未找到该词条，已回到词条列表');
          try { history.replaceState(null, '', '#/concepts'); } catch { /* ignore */ }
        }
        break;
      }
      case 'book':
        renderBook(app, ctx);
        break;
      case 'page':
        renderReader(app, ctx);
        break;
      case 'colophon':
        renderColophon(app, ctx);
        break;
      case 'about':
        renderAbout(app, ctx);
        break;
      default:
        renderNotFound();
    }

    document.title = titleFor(route);

    const sameReader = lastRoute && lastRoute.name === 'page' && route.name === 'page';
    if (!sameReader) {
      // 路由切换必须瞬时回到顶部，不能被 CSS 的平滑滚动拖慢
      const html = document.documentElement;
      const prevBehavior = html.style.scrollBehavior;
      html.style.scrollBehavior = 'auto';
      window.scrollTo(0, 0);
      html.style.scrollBehavior = prevBehavior;
    }
    lastRoute = route;
  }

  window.addEventListener('hashchange', handleRoute);

  // 逐页展读：键盘 ← → 翻页
  document.addEventListener('keydown', (e) => {
    if (ctx.currentName !== 'page') return;
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (isModalOpen() || isSearchOpen()) return;
    const tag = (e.target.tagName || '').toLowerCase();
    if (['input', 'textarea', 'select'].includes(tag) || e.target.isContentEditable) return;
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    const total = store.entries.length;
    const cur = ctx.no;
    const next = e.key === 'ArrowLeft' ? cur - 1 : cur + 1;
    if (next >= 1 && next <= total) {
      e.preventDefault();
      window.location.hash = `#/page/${next}`;
    }
  });

  // 顶栏搜索按钮的键盘可达性：⌘K 已在 search.js 注册
  window.addEventListener('online', () => { /* 预留：可接入离线提示 */ });

  handleRoute();
}

boot();
