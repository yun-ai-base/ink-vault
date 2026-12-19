# 墨匣 · INK VAULT

> 一册手记的六卷人间。字里行间，安顿身心。

三十页手写札记的数字化归档：**六卷、八维、可检索、可溯源、可持续生长**。
线上地址：<https://yun-ai-base.github.io/ink-vault/> · 仓库：<https://github.com/yun-ai-base/ink-vault>

## 这册档案是什么

朋友的一本横线活页手记，共 30 页，写满对自我、关系、金钱、科技与古人的思索：有皮质醇、五羟色胺、大五人格与课题分离，有租售比、四流闭环、康波周期与具身智能产业链，也有李商隐悼诗、荀子劝学、民间命理口诀和半俗半禅的偈子。

《墨匣》把它转成一座零构建的静态网站：

- **六卷**：心性 7 · 处世 7 · 财商 3 · 科技 2 · 诗文 5 · 禅思 6（共 30 页）
- **八维**：卷目 / 体裁 / 标签 / 概念词条 / 金句库 / 页序坐标 / 跨页关联 / 校勘状态
- **41 个词条**：带释义、英文名、别名、出现页与关联词条；对民间养生、命理等说法单列“辨析”
- **99 句金句**：原文摘录、逐句溯源、点击复制；首页“今日一签”按日轮换
- **136 个主题标签 · 8 类体裁**：支持卷目 / 体裁 / 标签叠加筛选
- **51 处待校**：行草难辨之处以 `□` 留白，不猜测性补全；另有 7 条编者说明与修订记录
- **仅文字公开**：原始手稿照片未收录于仓库与站点（应作者要求）

## 视觉与交互

- 主题 **青瓷月色**：月白 `#F1F5F3` · 天青 `#7FA8A2` · 青灰 · 鎏金 `#B59656`，配 朱砂 小面积点睛；内置墨青“夜读”模式
- 桌面端：左侧“书脊”竖向导航；移动端：底部五枚墨印导航，全站无横向溢出
- 交互：`Ctrl / ⌘ + K` 全站检索；词条星图（SVG 五簇星云 + 关联连线，可悬停、点按、键盘操作）；`#/page/07` 逐页展读，支持 `← →` 翻页；手记详情模态层关闭后**保留原滚动位置**；“换一签”与复制金句
- 响应式：1440 / 1024 / 820 / 390 / 360 宽度均验证；`prefers-reduced-motion` 适配

## 项目结构

```text
ink-vault/
├─ index.html
├─ data/
│  ├─ site.json             站点配置 · 卷目 · 体裁 · 分类 · 导航 · 版本
│  ├─ entries.json          30 页手记（正文区块 / 标签 / 金句 / 关联词条 / 待校）
│  ├─ concepts.json         41 个词条（释义 / 辨析 / 出现页 / 关联）
│  ├─ colophon.json         校勘原则 · 编者说明 · 修订记录
│  └─ schema/entry.schema.json
├─ assets/
│  ├─ css/ tokens.css · base.css · layout.css · components.css · views.css
│  └─ js/
│     ├─ app.js             入口：主题 / 路由 / 全局复制
│     ├─ core/              store.js · router.js · utils.js · icons.js
│     ├─ components/        modal.js · search.js · starmap.js
│     └─ views/             home.js · volumes.js · concepts.js · book.js · colophon.js · about.js
├─ tools/
│  ├─ validate.mjs          数据校验（字段、页码连续、引用的双向一致性）
│  └─ deploy_github.py      GitHub REST API 部署（token 来自 `gh auth token`）
├─ .nojekyll
└─ README.md
```

技术栈：**HTML5 + CSS3 + 原生 ES Modules + JSON**，无打包、无框架、无外部字体/图片 CDN 依赖，GitHub Pages 直接托管。

## 本地预览

不能直接双击 `index.html`（浏览器对 `file://` 的 `fetch` 有限制），请起一个静态服务：

```bash
cd ink-vault
python -m http.server 8080
# 打开 http://localhost:8080/
```

校验数据：

```bash
node tools/validate.mjs
```

## 如何继续生长

### 1. 新增一页手记

往 `data/entries.json` 追加一条对象（`no` 连续递增，同时决定 `#/page/31` 深链）：

```json
{
  "no": 31,
  "title": "新的一页",
  "volume": "mind",
  "form": "清单",
  "tags": ["标签一", "标签二"],
  "summary": "一句话摘要",
  "blocks": [
    { "t": "p", "text": "正文段落" },
    { "t": "q", "text": "可独立成立的一句话" },
    { "t": "poem", "lines": ["诗句一，", "诗句二。"] },
    { "t": "attr", "text": "——出处" },
    { "t": "ol", "items": ["条目一", "条目二"] }
  ],
  "gold": ["可复制金句"],
  "concepts": ["keti-fenli"],
  "uncertain": ["待校说明"]
}
```

字段约束见 `data/schema/entry.schema.json`。正文里的待校字直接写 `□`，页面会自动高亮；`uncertain` 会进入校勘录与详情页。

### 2. 新增词条 / 新卷 / 新体裁

- 词条写进 `data/concepts.json`（`id、name、en、short、category、definition、aliases、related、pages、caution?`）
- 新卷或体裁在 `data/site.json` 的 `volumes` / `forms` 中登记
- 注意**双向一致**：`entries[].concepts` 与 `concepts[].pages` 要互相指向，`tools/validate.mjs` 会强制检查
- 首页月轮、卷目卡片、筛选芯片、词条星图与统计数字都会自动更新

### 3. 新增视图 / 功能

- 在 `assets/js/views/` 新建模块，导出一个 `renderXxx(app, ctx)` 函数
- 在 `assets/js/core/router.js` 注册哈希路由，在 `assets/js/app.js` 的 `switch` 中挂载
- 在 `data/site.json` 的 `nav` 添加条目（`id、label、seal、path`），桌面书脊与移动底栏会自动出现
- 样式优先改写 `assets/css/tokens.css` 的变量；新组件放 `components.css`，新页面样式放 `views.css`

## 数据与边界

- 所有手记均为私人阅读与摘抄的转录，保留了原稿中的两性观点、命理风水、民间养生等题材；**收录不等于认同**。古诗词与典籍引文按通行本核对，仅标注可确认的出处；手记集句、时人续写、民间口诀均单独说明。
- 词条“辨析”与“校勘录”记录了编者发现的存疑之处（如“流眼泪生成五羟色胺”缺乏生理学依据、“高功能自闭症”并非规范诊断名等）。
- 本站为个人阅读整理，**不构成医学、投资或人生决策建议**。
- 行草手写无法保证百分之百零歧义：拿不准的字一律 `□` 留白，欢迎提交校勘修订。

## 部署

前置：`gh auth login` 已登录对目标组织/仓库有写权限的账号（脚本通过 `gh auth token` 取 token，**不读取、不保存、不打印明文 token**）。

```bash
python tools/deploy_github.py --message "更新手记"
```

脚本会：创建或复用仓库 → 用 Git Data API 一次性提交全部改动（不依赖被沙箱屏蔽的 git 协议）→ 开启 / 保持 GitHub Pages → 等待 Pages 构建 → 打印线上地址。失败时重新执行即可；并发修改时会重新读取 HEAD 并重试一次。

## 版本

- **v1.0.0**（2026-12-19）初版：30 页转录、六卷归档、41 词条、99 金句、校勘录、星图、搜索、逐页展读、青瓷月色主题、GitHub Pages 上线。
