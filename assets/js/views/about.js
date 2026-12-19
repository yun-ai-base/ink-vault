// 墨匣 · 关于与扩展指南
import { icon } from '../core/icons.js';
import { esc } from '../core/utils.js';

export function renderAbout(app, ctx) {
  const { store } = ctx;
  const s = store.stats;
  const volText = store.volumes.map((v) => `${v.name} ${v.count}`).join(' · ');
  const formText = store.forms.map((f) => f.name).join('、');
  const catText = store.categories.map((c) => `${c.name} ${c.count}`).join(' · ');

  const dims = [
    ['01', '卷目归档', `每页只归一个主卷：${volText}。跨卷内容靠标签与词条打通。`],
    ['02', '体裁形态', `八类体裁：${formText}；共 ${s.forms} 类，可在卷内再筛选。`],
    ['03', '标签索引', `每页 3–6 个主题标签，可叠加卷目、体裁一起过滤；全站共 ${s.tags} 个标签。`],
    ['04', '概念词条', `${s.concepts} 个词条：中文名、英文名、别名、释义、出现页、关联词条；可疑说法单列“辨析”。`],
    ['05', '金句库', `${s.gold} 句原文摘录，逐句可溯源到页码，可复制、可搜索；首页“今日一签”按日轮换。`],
    ['06', '原稿坐标', `每页保留 01–${String(s.pages).padStart(2, '0')} 页序与深链 #/page/07；手稿照片不公开，只保留文字。`],
    ['07', '跨页关联', '同一词条可出现在多页，手记与词条双向互证；星图用连线呈现概念之间的暗线。'],
    ['08', '校勘状态', `${s.uncertain} 处待校以“□”留白，另有 ${s.notes} 条编者说明；修订记录持续追加。`]
  ];

  app.innerHTML = `
    <div class="about-view">
      <header class="page-head" data-mark="记">
        <div class="page-head-main">
          <span class="eyebrow">ABOUT · 关于墨匣</span>
          <h1 class="page-title">关于</h1>
          <p class="page-desc">一册手写笔记的数字转译，也是一套可以持续生长的开放档案：内容在 JSON 里，视图是可插拔的模块，新增一页手记不需要改一行样式。</p>
        </div>
        <div class="page-head-side">
          <a class="btn btn--ghost btn--sm" href="${esc(store.site.repo)}" target="_blank" rel="noopener">${icon('github')} GitHub 仓库</a>
        </div>
      </header>

      <section class="about-hero">
        <p class="about-quote">对客观世界无比尊重，<br>对真实内心无比坚守。</p>
        <div class="about-side">
          <p>${esc(store.site.texts.aboutLead)}</p>
        </div>
      </section>

      <section class="sec" aria-labelledby="secDims">
        <div class="sec-head">
          <div class="sec-head-main">
            <h2 class="sec-title" id="secDims">八维归档 <small>EIGHT DIMENSIONS</small></h2>
            <p class="sec-desc">不只是“分个类”。每页手记同时被八个维度描述，因此既可线性阅读，也能横向检索、纵向溯源。</p>
          </div>
        </div>
        <div class="dim-grid">
          ${dims.map(([no, name, desc]) => `
            <div class="dim-card">
              <div class="dim-no">${no}</div>
              <div class="dim-name">${esc(name)}</div>
              <p class="dim-desc">${esc(desc)}</p>
            </div>`).join('')}
        </div>
      </section>

      <section class="sec" aria-labelledby="secOpen">
        <div class="sec-head">
          <div class="sec-head-main">
            <h2 class="sec-title" id="secOpen">开放架构 <small>OPEN & GROWABLE</small></h2>
            <p class="sec-desc">零构建纯静态：HTML5 + CSS3 + 原生 ES Modules + JSON。没有打包步骤，没有框架锁定，GitHub Pages 直接托管。</p>
          </div>
        </div>
        <div class="open-grid">
          <div class="open-col">
            <ol class="step-list">
              <li>
                <div class="step-title">新增一页手记</div>
                <p class="step-text">往 <code>data/entries.json</code> 追加一条对象：页码 <code>no</code>、标题、主卷 <code>volume</code>、体裁、标签、正文区块 <code>blocks</code>、金句 <code>gold</code>、关联词条与待校说明。结构见 <code>data/schema/entry.schema.json</code>。</p>
              </li>
              <li>
                <div class="step-title">新增一个词条或一卷</div>
                <p class="step-text">词条写进 <code>data/concepts.json</code>（含释义、别名、出现页、关联）；新卷或新体裁在 <code>data/site.json</code> 的 <code>volumes</code> / <code>forms</code> 登记。首页月轮、筛选片、星图会自动出现。</p>
              </li>
              <li>
                <div class="step-title">新增一个视图或功能</div>
                <p class="step-text">在 <code>assets/js/views/</code> 添加模块，在 <code>data/site.json</code> 的 <code>nav</code> 登记路由与印章字；路由表在 <code>assets/js/core/router.js</code>。最后运行 <code>node tools/validate.mjs</code> 校验数据一致性。</p>
              </li>
            </ol>
            <p class="about-p">这份档案刻意把“内容层”（<code>data/</code>）与“呈现层”（<code>assets/</code>）分开：改文字不必碰样式，换主题只需改 <code>assets/css/tokens.css</code> 里的设计变量。当前主题“青瓷月色”取月白、天青、青灰与鎏金，并内置夜读配色。</p>
          </div>

          <div class="open-col">
            <div class="code-panel">
              <div class="code-head"><span>项目结构</span><span>ink-vault</span></div>
              <pre class="code-body">ink-vault/
├─ index.html
├─ data/
│  ├─ site.json          卷目 · 体裁 · 分类 · 导航 · 版本
│  ├─ entries.json       ${s.pages} 页手记（正文区块 / 标签 / 金句）
│  ├─ concepts.json      ${s.concepts} 个词条（释义 / 出现页 / 关联）
│  ├─ colophon.json      校勘原则 · 编者说明 · 修订记录
│  └─ schema/
│     └─ entry.schema.json
├─ assets/
│  ├─ css/  tokens · base · layout · components · views
│  └─ js/   core/ · components/ · views/  （原生 ES Modules）
├─ tools/
│  ├─ validate.mjs       数据字段与双向引用校验
│  └─ deploy_github.py   GitHub REST API 部署 Pages
└─ README.md</pre>
            </div>
            <div class="code-panel">
              <div class="code-head"><span>一条手记的最小结构</span><span>entries.json</span></div>
              <pre class="code-body">{
  "no": 31,
  "title": "新的一页",
  "volume": "mind",
  "form": "清单",
  "tags": ["标签"],
  "summary": "一句话摘要",
  "blocks": [
    { "t": "p", "text": "正文段落" },
    { "t": "q", "text": "可独立成立的一句话" },
    { "t": "ol", "items": ["条目一", "条目二"] }
  ],
  "gold": ["可复制的金句"],
  "concepts": ["keti-fenli"],
  "uncertain": []
}</pre>
            </div>
            <div class="about-meta">
              <span>数据结构 <b>4 个 JSON</b></span>
              <span>概念分类 <b>${esc(catText)}</b></span>
            </div>
          </div>
        </div>
      </section>

      <section class="sec" aria-labelledby="secBoundary">
        <div class="sec-head">
          <div class="sec-head-main">
            <h2 class="sec-title" id="secBoundary">边界与说明 <small>BOUNDARIES</small></h2>
          </div>
        </div>
        <div class="open-col" style="gap:12px">
          <div class="privacy-band">
            <span class="seal seal--sm">私</span>
            <div><strong style="font-weight:600;color:var(--ink)">仅公开文字。</strong>应作者要求，30 页手稿原始照片不收录于仓库与站点；页面只展示逐字转录与编者整理的结构化数据。</div>
          </div>
          <div class="privacy-band" style="border-color:var(--line);background:color-mix(in srgb,var(--paper) 60%,transparent)">
            <span class="seal seal--sm" style="--vc:var(--celadon-deep)">阅</span>
            <div>手记保留了私人阅读与摘抄的原貌，包括两性观点、命理风水、民间养生等题材；收录不等于认同，编者已在“辨析”“编者说明”中指出存疑之处。本站为个人阅读整理，<strong style="font-weight:600;color:var(--ink)">不构成医学、投资或人生决策建议</strong>。</div>
          </div>
          <div class="about-meta">
            <span>版本 <b>v${esc(store.site.version)}</b></span>
            <span>更新 <b>${esc(store.site.updated)}</b></span>
            <span>部署 <b>GitHub Pages</b></span>
            <span>仓库 <a href="${esc(store.site.repo)}" target="_blank" rel="noopener" style="color:var(--celadon-deep);border-bottom:1px dashed var(--line-2)">yun-ai-base/ink-vault</a></span>
          </div>
        </div>
      </section>
    </div>`;
}
