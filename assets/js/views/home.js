// 墨匣 · 卷首
import { icon } from '../core/icons.js';
import { esc, pad2, todayKey, prefersReducedMotion } from '../core/utils.js';

function volumeWheel(store) {
  const C = 260;
  const vols = store.volumes;
  const n = vols.length;
  const orbitR = 190;
  const nodes = vols.map((v, i) => {
    const ang = (-90 + i * (360 / n)) * Math.PI / 180;
    const x = +(C + Math.cos(ang) * orbitR).toFixed(1);
    const y = +(C + Math.sin(ang) * orbitR).toFixed(1);
    const lx = +(C + Math.cos(ang) * 229).toFixed(1);
    const ly = +(C + Math.sin(ang) * 229).toFixed(1);
    const cos = Math.cos(ang), sin = Math.sin(ang);
    const anchor = cos > 0.3 ? 'start' : (cos < -0.3 ? 'end' : 'middle');
    const lx2 = anchor === 'start' ? lx + 3 : (anchor === 'end' ? lx - 3 : lx);
    const ty = sin < -0.5 ? -13 : (sin > 0.5 ? -9 : -9);
    return `
      <a class="wheel-node" href="#/volumes?vol=${v.id}" style="--vc:${v.color}" aria-label="卷${'一二三四五六'[i]} ${esc(v.name)}，${v.count} 页手记">
        <circle class="node-disc" cx="${x}" cy="${y}" r="24"/>
        <text class="node-seal" x="${x}" y="${y + 1}">${esc(v.seal)}</text>
        <text class="node-label" x="${lx2}" y="${ly + ty}" text-anchor="${anchor}">${esc(v.name)}</text>
        <text class="node-count" x="${lx2}" y="${ly + ty + 14}" text-anchor="${anchor}">${v.count} 页</text>
      </a>`;
  }).join('');

  return `
    <svg class="wheel" viewBox="0 0 520 520" role="img" aria-label="六卷月轮：点击各卷进入对应手记">
      <defs>
        <radialGradient id="wheelMoonGrad" cx="36%" cy="30%" r="78%">
          <stop offset="0%" stop-color="var(--moon-1)"/>
          <stop offset="46%" stop-color="var(--moon-2)"/>
          <stop offset="82%" stop-color="var(--moon-3)"/>
          <stop offset="100%" stop-color="var(--moon-4)"/>
        </radialGradient>
        <radialGradient id="wheelSheen" cx="30%" cy="24%" r="55%">
          <stop offset="0%" stop-color="#ffffff" stop-opacity="0.42"/>
          <stop offset="100%" stop-color="#ffffff" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <circle class="wheel-orbit-outer" cx="${C}" cy="${C}" r="249"/>
      <circle class="wheel-orbit-dash" cx="${C}" cy="${C}" r="${orbitR}"/>
      <circle cx="${C}" cy="${C}" r="150" fill="var(--moon-glow)"/>
      <circle cx="${C}" cy="${C}" r="136" fill="url(#wheelMoonGrad)" stroke="var(--moon-ring)" stroke-width="0.9"/>
      <circle cx="${C}" cy="${C}" r="136" fill="url(#wheelSheen)"/>
      <circle class="wheel-disc-ring" cx="${C}" cy="${C}" r="124"/>
      <circle class="wheel-disc-inner" cx="${C}" cy="${C}" r="96"/>
      <circle class="wheel-disc-inner" cx="${C}" cy="${C}" r="52" opacity="0.7"/>
      <text class="wheel-center-num" x="${C}" y="${C - 4}" text-anchor="middle">${store.stats.pages}</text>
      <text class="wheel-center-label" x="${C}" y="${C + 24}" text-anchor="middle">页 手 记</text>
      <text class="wheel-center-sub" x="${C}" y="${C + 44}" text-anchor="middle">六卷 · ${store.stats.concepts} 词条</text>
      ${nodes}
    </svg>`;
}

export function renderHome(app, ctx) {
  const { store } = ctx;
  const s = store.stats;
  const vols = store.volumes;
  const catText = store.categories.map((c) => `${c.name.slice(0, 2)} ${c.count}`).join(' · ');
  const volText = vols.map((v) => `${v.name} ${v.count}`).join(' · ');
  const formText = store.forms.map((f) => f.name).join(' · ');
  const pagesWithUncertain = store.entries.filter((e) => e.uncertain?.length).length;
  const pagesWithGold = store.entries.filter((e) => e.gold?.length).length;

  const volCards = vols.map((v, i) => `
    <a class="vol-card" href="#/volumes?vol=${v.id}" style="--vc:${v.color}" aria-label="进入卷${'一二三四五六'[i]} ${esc(v.name)}">
      <div class="vol-top">
        <span class="seal seal--lg">${esc(v.seal)}</span>
        <span class="vol-count"><b>${v.count}</b><span>页手记</span></span>
      </div>
      <div class="vol-name-row">
        <h3 class="vol-name">${esc(v.name)}</h3>
        <span class="vol-en">${esc(v.en)}</span>
      </div>
      <p class="vol-desc">${esc(v.desc)}</p>
      <p class="vol-motto">${esc(v.motto)}</p>
      <div class="vol-foot">
        <span title="本卷页序：${v.pages.map((p) => '第' + pad2(p) + '页').join('、')}">卷${'一二三四五六'[i]} · ${v.pages.map(pad2).join(' ')}</span>
        <span class="go">展卷 ${icon('arrowRight')}</span>
      </div>
    </a>`).join('');

  const formList = store.forms.map((f) => `${esc(f.name)} ${f.count}`).join(' · ');

  app.innerHTML = `
    <div class="home">
      <section class="hero" aria-label="卷首">
        <div class="hero-copy">
          <span class="eyebrow rise">INK VAULT · 私人札记馆</span>
          <div class="hero-title-row rise d1">
            <h1 class="hero-title">墨匣</h1>
            <span class="stamp" aria-hidden="true">手记</span>
          </div>
          <p class="hero-tag rise d2">${esc(store.site.subtitle)}</p>
          <p class="hero-lead rise d3">${esc(store.site.texts.heroLead)}</p>
          <div class="hero-actions rise d4">
            <a class="btn btn--primary" href="#/volumes">${icon('book')} 展卷阅读</a>
            <button class="btn btn--ghost" type="button" data-hero-draw>${icon('shuffle')} 抽一签</button>
            <a class="text-link" href="#/concepts" style="margin-left:4px">词条星图 ${icon('arrowRight')}</a>
          </div>
          <div class="hero-meta rise d4">
            <span>${s.pages} 页手记</span><i></i>
            <span>${s.volumes} 卷归档</span><i></i>
            <span>${s.concepts} 个词条</span><i></i>
            <span>仅文字公开</span>
          </div>
        </div>
        <div class="hero-wheel rise d2">
          ${volumeWheel(store)}
        </div>
      </section>

      <section class="daily rise d2" id="dailyQuote" aria-label="今日一签"></section>

      <section class="sec" aria-labelledby="secStats">
        <div class="sec-head">
          <div class="sec-head-main">
            <h2 class="sec-title" id="secStats">刻痕 <small>BY THE NUMBERS</small></h2>
            <p class="sec-desc">数字由 data/ 下的 JSON 实时统计；每一项都列出枚举明细，不做含糊的概数。</p>
          </div>
        </div>
        <div class="stats">
          <div class="stat">
            <div class="stat-num">${s.pages}<small>页</small></div>
            <div class="stat-label">手写页 · 逐页转录</div>
            <div class="stat-sub">起 01 讫 ${pad2(s.pages)} · 无缺页</div>
          </div>
          <div class="stat">
            <div class="stat-num">${s.volumes}<small>卷</small></div>
            <div class="stat-label">主题卷目</div>
            <div class="stat-sub">${volText}</div>
          </div>
          <div class="stat">
            <div class="stat-num">${store.forms.length}<small>类</small></div>
            <div class="stat-label">内容体裁</div>
            <div class="stat-sub">${formText}</div>
          </div>
          <div class="stat">
            <div class="stat-num">${s.tags}<small>个</small></div>
            <div class="stat-label">主题标签 · 去重</div>
            <div class="stat-sub">覆盖 ${s.pages} 页 · ${store.entries.reduce((n, e) => n + e.tags.length, 0)} 次标注 · 全量见下方索引</div>
          </div>
          <div class="stat">
            <div class="stat-num">${s.concepts}<small>个</small></div>
            <div class="stat-label">概念词条</div>
            <div class="stat-sub">${catText}</div>
          </div>
          <div class="stat">
            <div class="stat-num">${s.gold}<small>句</small></div>
            <div class="stat-label">可复制金句</div>
            <div class="stat-sub">覆盖 ${pagesWithGold} 页 · 第 05 页未入池 · 均可溯源</div>
          </div>
        </div>
        <details class="tag-index">
          <summary>
            <span><b>题材索引</b> · 全部 ${s.tags} 个标签</span>
            <span class="sum-hint">点击展开 / 收起</span>
          </summary>
          <div class="tag-list">
            ${store.tags.map((t) => `<a class="tag" href="#/volumes?tag=${encodeURIComponent(t.name)}">${esc(t.name)}<span class="tag-n">${t.count}</span></a>`).join('')}
          </div>
        </details>
      </section>

      <section class="sec" aria-labelledby="secVols">
        <div class="sec-head">
          <div class="sec-head-main">
            <h2 class="sec-title" id="secVols">六卷 <small>SIX VOLUMES</small></h2>
            <p class="sec-desc">每一卷是一种看世界的方式。点击卷目，只读该卷手记；也可在卷内切换体裁与标签。</p>
          </div>
          <a class="text-link sec-more" href="#/volumes">查看全部 ${s.pages} 页 ${icon('arrowRight')}</a>
        </div>
        <div class="vol-grid">${volCards}</div>
      </section>

      <section class="sec" aria-labelledby="secDesk">
        <div class="sec-head">
          <div class="sec-head-main">
            <h2 class="sec-title" id="secDesk">案头 <small>EDITOR'S DESK</small></h2>
          </div>
        </div>
        <div class="desk-grid">
          <div class="desk-panel">
            <span class="eyebrow">编者案</span>
            <p class="desk-lead">字迹会淡，想法应当留下来。</p>
            <p class="desk-text">这三十页手记写于横线与页眉之间，谈压力激素，也谈租售比与具身智能；抄李商隐，也抄民间偈子。它们拼在一起，不是一本体系化的书，而是一套仍在生长的私人认知操作系统。</p>
            <div class="desk-links">
              <a class="text-link" href="#/about">关于这册手记 ${icon('arrowRight')}</a>
              <a class="text-link" href="#/colophon">翻看校勘录 ${icon('arrowRight')}</a>
              <a class="text-link" href="${esc(store.site.repo)}" target="_blank" rel="noopener">GitHub 源码 ${icon('arrowUpRight')}</a>
            </div>
          </div>
          <div class="desk-side">
            <div class="desk-side-title"><span class="seal seal--sm">校</span> 校勘提示</div>
            <div class="big">${s.uncertain}<small>处待校 · 分散在 ${pagesWithUncertain} 页</small></div>
            <p>行草难辨处以“□”留白，未作猜测性补全；另有 ${s.notes} 条编者说明，记录出处、集句与需要辨析的说法。</p>
            <a class="text-link" href="#/colophon" style="margin-top:2px">翻开校勘录 ${icon('arrowRight')}</a>
          </div>
        </div>
      </section>
    </div>`;

  /* ---------------- 今日一签 ---------------- */
  const dailyEl = app.querySelector('#dailyQuote');
  let currentQuote = null;

  function quoteHtml(q, animate = false) {
    return `
      <div class="daily-label">
        <span class="seal seal--sm">签</span>
        <span class="daily-label-text">今日一签</span>
      </div>
      <div class="daily-body">
        <p class="daily-quote${animate ? ' is-switching' : ''}" data-quote-text>${esc(q.text)}</p>
        <div class="daily-source" data-quote-source>
          <span>出自第 ${pad2(q.page)} 页 · ${esc(q.title)}</span>
          <a class="src-link" href="#/page/${q.page}">查看原页 ${icon('arrowUpRight')}</a>
        </div>
      </div>
      <div class="daily-actions">
        <button class="btn btn--ghost btn--sm" type="button" data-quote-draw>${icon('shuffle')} 换一签</button>
        <button class="btn btn--ghost btn--sm" type="button" data-copy="${esc(q.text)}" data-quote-copy>${icon('copy')} 复制</button>
      </div>`;
  }

  function setQuote(q, animate = true) {
    currentQuote = q;
    if (!animate || prefersReducedMotion()) {
      dailyEl.innerHTML = quoteHtml(q, false);
      return;
    }
    const textEl = dailyEl.querySelector('[data-quote-text]');
    if (!textEl) { dailyEl.innerHTML = quoteHtml(q, false); return; }
    textEl.classList.add('is-switching');
    setTimeout(() => {
      dailyEl.innerHTML = quoteHtml(q, false);
    }, 190);
  }

  function drawQuote() {
    if (!store.dailyPool.length) return;
    let next = currentQuote;
    let guard = 0;
    while (next === currentQuote && guard++ < 8) {
      next = store.dailyPool[Math.floor(Math.random() * store.dailyPool.length)];
    }
    setQuote(next, true);
  }

  const firstQuote = store.dailyQuote(todayKey()) || store.goldPool[0];
  currentQuote = firstQuote;
  dailyEl.innerHTML = quoteHtml(firstQuote, false);

  dailyEl.addEventListener('click', (e) => {
    if (e.target.closest('[data-quote-draw]')) drawQuote();
  });

  app.querySelector('[data-hero-draw]')?.addEventListener('click', () => {
    drawQuote();
    dailyEl.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'center' });
  });
}
