// 墨匣 · 数据仓库：一次并行加载全部 JSON，建立索引与检索
const DATA = ['site.json', 'entries.json', 'concepts.json', 'colophon.json'];

async function fetchJson(name) {
  const url = new URL(`../../../data/${name}`, import.meta.url);
  const res = await fetch(url, { cache: 'no-cache' });
  if (!res.ok) throw new Error(`加载 data/${name} 失败（${res.status}）`);
  return res.json();
}

export async function loadStore() {
  const [site, rawEntries, rawConcepts, colophon] = await Promise.all(DATA.map(fetchJson));

  const volumes = [...site.volumes].sort((a, b) => a.order - b.order);
  const volumeById = new Map(volumes.map((v) => [v.id, v]));

  const entries = [...rawEntries].sort((a, b) => a.no - b.no).map((e) => {
    const vol = volumeById.get(e.volume) || volumes[0];
    const plain = [e.title, e.summary, ...e.tags, ...e.gold, ...(e.uncertain || [])];
    const blocksText = [];
    for (const b of e.blocks || []) {
      if (b.text) blocksText.push(b.text);
      if (b.lines) blocksText.push(...b.lines);
      if (b.items) blocksText.push(...b.items);
    }
    return {
      ...e,
      volumeObj: vol,
      transcriptText: blocksText.join('\n'),
      plainText: [...plain, ...blocksText].join(' ').toLowerCase()
    };
  });
  const entryByNo = new Map(entries.map((e) => [e.no, e]));

  // 卷目统计与页序
  for (const v of volumes) {
    const list = entries.filter((e) => e.volume === v.id);
    v.entries = list;
    v.pages = list.map((e) => e.no);
    v.count = list.length;
  }

  const categories = site.conceptCategories.map((c) => ({ ...c, count: 0 }));
  const categoryById = new Map(categories.map((c) => [c.id, c]));

  const concepts = rawConcepts.map((c) => {
    const cat = categoryById.get(c.category) || categories[0];
    const hay = [c.name, c.en, c.short, ...(c.aliases || []), c.definition, ...(c.caution ? [c.caution] : [])].join(' ').toLowerCase();
    return { ...c, categoryObj: cat, hay };
  });
  for (const c of concepts) {
    const cat = categoryById.get(c.category);
    if (cat) cat.count += 1;
  }
  const conceptById = new Map(concepts.map((c) => [c.id, c]));

  // 金句池（带来源）
  const goldPool = [];
  for (const e of entries) {
    for (const text of e.gold || []) {
      goldPool.push({ text, page: e.no, title: e.title, volume: e.volumeObj });
    }
  }
  const dailyPool = goldPool.filter((q) => q.text.length >= 8 && q.text.length <= 46);

  const forms = site.forms.map((name) => ({ name, count: entries.filter((e) => e.form === name).length }));
  const tags = Object.entries(entries.reduce((acc, e) => {
    for (const t of e.tags) acc[t] = (acc[t] || 0) + 1;
    return acc;
  }, {})).map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count);

  const uncertainCount = entries.reduce((n, e) => n + (e.uncertain?.length || 0), 0);

  const stats = {
    pages: entries.length,
    volumes: volumes.length,
    forms: forms.length,
    concepts: concepts.length,
    gold: goldPool.length,
    uncertain: uncertainCount,
    notes: colophon.editorialNotes?.length || 0,
    tags: tags.length
  };

  // 每日一签：按本地日期稳定取值
  function dailyQuote(dateKey) {
    if (!dailyPool.length) return null;
    let h = 0;
    for (const ch of dateKey) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    return dailyPool[h % dailyPool.length];
  }

  // 检索：手记 / 词条 / 金句
  function search(rawQuery) {
    const q = rawQuery.trim().toLowerCase();
    if (!q) return { entries: [], concepts: [], quotes: [] };
    const tokens = q.split(/\s+/).filter(Boolean);
    const match = (hay) => tokens.every((t) => hay.includes(t));

    const scoredEntries = entries
      .filter((e) => match(e.plainText))
      .map((e) => {
        let score = 0;
        const title = e.title.toLowerCase();
        if (title.includes(q)) score += 12;
        if (tokens.every((t) => title.includes(t))) score += 8;
        if (e.tags.some((t) => t.toLowerCase().includes(q))) score += 5;
        if (e.gold.some((g) => g.toLowerCase().includes(q))) score += 3;
        return { e, score };
      })
      .sort((a, b) => b.score - a.score || a.e.no - b.e.no)
      .slice(0, 10)
      .map((x) => x.e);

    const scoredConcepts = concepts
      .filter((c) => match(c.hay))
      .map((c) => {
        let score = 0;
        const name = c.name.toLowerCase();
        if (name.includes(q)) score += 14;
        if ((c.aliases || []).some((a) => a.toLowerCase().includes(q))) score += 8;
        if (c.en.toLowerCase().includes(q)) score += 5;
        return { c, score };
      })
      .sort((a, b) => b.score - a.score || a.c.name.localeCompare(b.c.name, 'zh'))
      .slice(0, 8)
      .map((x) => x.c);

    const quotes = goldPool
      .filter((g) => tokens.every((t) => g.text.toLowerCase().includes(t)))
      .slice(0, 6);

    return { entries: scoredEntries, concepts: scoredConcepts, quotes };
  }

  return {
    site, colophon, volumes, volumeById, categories, categoryById,
    entries, entryByNo, concepts, conceptById, goldPool, dailyPool,
    forms, tags, stats, dailyQuote, search
  };
}
