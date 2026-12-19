#!/usr/bin/env node
// 墨匣 · 数据校验：字段完整性、页码连续、卷目/词条引用一致
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (f) => JSON.parse(readFileSync(join(root, 'data', f), 'utf8'));

const site = read('site.json');
const entries = read('entries.json');
const concepts = read('concepts.json');
const colophon = read('colophon.json');
const errors = [];
const warn = [];
const ok = (cond, msg) => { if (!cond) errors.push(msg); };

const volumeIds = new Set(site.volumes.map((v) => v.id));
const forms = new Set(site.forms);
const catIds = new Set(site.conceptCategories.map((c) => c.id));
const conceptById = new Map(concepts.map((c) => [c.id, c]));
const entryByNo = new Map(entries.map((e) => [e.no, e]));

// 页码连续 1..30 且不重复
ok(entries.length === 30, `手记应为 30 条，实际 ${entries.length}`);
entries.forEach((e, i) => {
  ok(e.no === i + 1, `第 ${i + 1} 条页码应为 ${i + 1}，实际 ${e.no}`);
});

const usedConcepts = new Map();
for (const e of entries) {
  const tag = `第${e.no}页`;
  for (const k of ['no', 'title', 'volume', 'form', 'tags', 'summary', 'blocks', 'gold', 'concepts', 'uncertain']) {
    ok(k in e, `${tag} 缺少字段 ${k}`);
  }
  ok(volumeIds.has(e.volume), `${tag} 未知卷目 ${e.volume}`);
  ok(forms.has(e.form), `${tag} 未知体裁 ${e.form}`);
  ok(Array.isArray(e.blocks) && e.blocks.length > 0, `${tag} 正文为空`);
  for (const b of e.blocks) {
    ok(['p', 'q', 'attr', 'poem', 'ol', 'ul'].includes(b.t), `${tag} 未知区块类型 ${b.t}`);
    if (['p', 'q', 'attr'].includes(b.t)) ok(typeof b.text === 'string' && b.text.length > 0, `${tag} ${b.t} 缺少 text`);
    if (['poem', 'ol', 'ul'].includes(b.t)) ok(Array.isArray(b.items || b.lines) && (b.items || b.lines).length > 0, `${tag} ${b.t} 缺少行`);
  }
  for (const cid of e.concepts) {
    ok(conceptById.has(cid), `${tag} 引用了不存在的词条 ${cid}`);
    if (!usedConcepts.has(cid)) usedConcepts.set(cid, []);
    usedConcepts.get(cid).push(e.no);
  }
  for (const g of e.gold) {
    const allText = JSON.stringify(e.blocks);
    const pure = g.replace(/[，。；：、“”‘’（）\s—→·]/g, '');
    const hay = allText.replace(/[，。；：、“”‘’（）\s—→·\\"]/g, '');
    if (!hay.includes(pure.slice(0, Math.min(8, pure.length)))) warn.push(`${tag} 金句可能未出现在正文：${g}`);
  }
  for (const u of e.uncertain) ok(typeof u === 'string' && u.length > 0, `${tag} 校勘项为空`);
}

// 词条：分类、关联、页码互证
for (const c of concepts) {
  const tag = `词条「${c.name}」`;
  for (const k of ['id', 'name', 'en', 'short', 'category', 'definition', 'aliases', 'related', 'pages']) {
    ok(k in c, `${tag} 缺少字段 ${k}`);
  }
  ok(catIds.has(c.category), `${tag} 未知分类 ${c.category}`);
  ok(c.short.length <= 6, `${tag} short 过长（${c.short.length}）`);
  ok(c.pages.length > 0, `${tag} 未关联页码`);
  for (const p of c.pages) {
    ok(entryByNo.has(p), `${tag} 指向不存在的页码 ${p}`);
    if (entryByNo.has(p)) ok(entryByNo.get(p).concepts.includes(c.id), `${tag} 页 ${p} 未反向引用该词条`);
  }
  for (const used of usedConcepts.get(c.id) || []) {
    ok(c.pages.includes(used), `${tag} 页 ${used} 引用了词条，但词条 pages 未包含该页`);
  }
  for (const r of c.related) {
    ok(conceptById.has(r), `${tag} 关联了不存在的词条 ${r}`);
    ok(r !== c.id, `${tag} 关联了自身`);
  }
}

// 校勘页引用
for (const n of colophon.editorialNotes) ok(entryByNo.has(n.page), `校勘说明指向不存在的页 ${n.page}`);

// 统计数据（供 README / 汇报）
const volCount = Object.fromEntries(site.volumes.map((v) => [v.name, entries.filter((e) => e.volume === v.id).length]));
const catCount = Object.fromEntries(site.conceptCategories.map((c) => [c.name, concepts.filter((x) => x.category === c.id).length]));
const uncertainTotal = entries.reduce((s, e) => s + e.uncertain.length, 0);
const goldTotal = entries.reduce((s, e) => s + e.gold.length, 0);

console.log('卷目分布:', volCount);
console.log('词条分类:', catCount);
console.log(`手记 ${entries.length} · 词条 ${concepts.length} · 金句 ${goldTotal} · 待校 ${uncertainTotal} · 体裁 ${forms.size}`);
if (warn.length) console.log('\n提示:\n' + warn.map((w) => '  - ' + w).join('\n'));
if (errors.length) {
  console.error('\n校验失败:\n' + errors.map((e) => '  ✗ ' + e).join('\n'));
  process.exit(1);
}
console.log('\n✓ 数据校验通过');
