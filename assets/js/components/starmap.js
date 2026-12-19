// 墨匣 · 词条星图（轻量 SVG：五簇星云 + 关联连线）
import { esc } from '../core/utils.js';

const CLUSTERS = {
  mind:    { x: 232, y: 178, r: 126, char: '心' },
  wealth:  { x: 640, y: 150, r: 108, char: '财' },
  tech:    { x: 720, y: 372, r: 102, char: '科' },
  thought: { x: 452, y: 428, r: 116, char: '效' },
  east:    { x: 182, y: 424, r: 96,  char: '慧' }
};

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function buildLayout(store) {
  const pos = new Map();
  const hubs = [];
  let catIdx = 0;
  for (const cat of store.categories) {
    const conf = CLUSTERS[cat.id] || { x: 450, y: 280, r: 100, char: cat.name[0] };
    hubs.push({ ...conf, cat, count: cat.count });
    const list = store.concepts.filter((c) => c.category === cat.id);
    const n = list.length || 1;
    const inner = 44;
    const offset = catIdx * 1.37 + 0.4;
    list.forEach((c, i) => {
      // 黄金角螺旋：中心留空，外圈渐疏
      const rr = inner + (conf.r - inner) * Math.sqrt((i + 0.65) / n);
      const ang = i * 2.399963 + offset;
      pos.set(c.id, {
        concept: c,
        x: +(conf.x + Math.cos(ang) * rr).toFixed(1),
        y: +(conf.y + Math.sin(ang) * rr * 0.86).toFixed(1)
      });
    });
    catIdx += 1;
  }
  return { pos, hubs };
}

export function renderStarMap(container, store, { onPick } = {}) {
  const { pos, hubs } = buildLayout(store);
  const W = 900, H = 560;
  const rand = mulberry32(20261219);

  // 背景星点
  let stars = '';
  for (let i = 0; i < 64; i++) {
    const x = +(rand() * W).toFixed(1);
    const y = +(rand() * H).toFixed(1);
    const r = +(0.5 + rand() * 1.1).toFixed(2);
    const o = +(0.12 + rand() * 0.32).toFixed(2);
    stars += `<circle cx="${x}" cy="${y}" r="${r}" fill="${i % 5 === 0 ? 'var(--gold)' : 'var(--celadon)'}" opacity="${o}"/>`;
  }

  // 关联线（去重）
  const seen = new Set();
  let edges = '';
  for (const c of store.concepts) {
    const a = pos.get(c.id);
    if (!a) continue;
    for (const rid of c.related || []) {
      const b = pos.get(rid);
      if (!b) continue;
      const key = [c.id, rid].sort().join('|');
      if (seen.has(key)) continue;
      seen.add(key);
      const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
      const dx = b.x - a.x, dy = b.y - a.y;
      const len = Math.hypot(dx, dy) || 1;
      const bend = key.length % 2 === 0 ? 0.14 : -0.14;
      const cx = mx - dy / len * len * bend;
      const cy = my + dx / len * len * bend;
      edges += `<path class="sm-edge" data-a="${esc(c.id)}" data-b="${esc(rid)}" d="M${a.x} ${a.y} Q${cx.toFixed(1)} ${cy.toFixed(1)} ${b.x} ${b.y}"/>`;
    }
  }

  // 簇心
  let hubHtml = '';
  for (const h of hubs) {
    hubHtml += `
      <g class="sm-hub" aria-hidden="true">
        <circle cx="${h.x}" cy="${h.y}" r="34" fill="color-mix(in srgb, ${h.cat.color} 9%, transparent)" stroke="color-mix(in srgb, ${h.cat.color} 34%, transparent)" stroke-width="0.9" stroke-dasharray="1.5 4.5"/>
        <circle cx="${h.x}" cy="${h.y}" r="17" fill="var(--paper)" stroke="${h.cat.color}" stroke-width="1"/>
        <text x="${h.x}" y="${h.y + 1}" text-anchor="middle" dominant-baseline="middle" style="font-family:var(--font-kai);font-size:15px;fill:${h.cat.color}">${h.char}</text>
        <text class="sm-hub-label" x="${h.x}" y="${h.y + 52}" text-anchor="middle">${esc(h.cat.name)} · ${h.count}</text>
      </g>`;
  }

  // 节点
  let nodes = '';
  for (const c of store.concepts) {
    const p = pos.get(c.id);
    if (!p) continue;
    const r = +(6.4 + Math.min(c.pages.length, 3) * 1.15).toFixed(1);
    nodes += `
      <g class="sm-node" data-id="${esc(c.id)}" tabindex="0" role="button" aria-label="查看词条：${esc(c.name)}" style="--vc:${c.categoryObj.color}">
        <title>${esc(c.name)} · ${esc(c.en)}</title>
        <circle cx="${p.x}" cy="${p.y}" r="${r}" fill="${c.categoryObj.color}" fill-opacity="0.88" stroke="var(--paper)" stroke-width="1.6"/>
      </g>`;
  }

  const mapId = `sm-${Math.random().toString(36).slice(2, 7)}`;
  container.innerHTML = `
    <div class="starmap-card card">
      <div class="starmap-scroll">
        <svg class="starmap" viewBox="0 0 ${W} ${H}" role="group" aria-label="词条星图：${store.concepts.length} 个词条，按五个分类聚簇">
          <defs>
            <radialGradient id="${mapId}-mist" cx="50%" cy="45%" r="65%">
              <stop offset="0%" stop-color="var(--celadon)" stop-opacity="0.10"/>
              <stop offset="100%" stop-color="var(--celadon)" stop-opacity="0"/>
            </radialGradient>
          </defs>
          <ellipse cx="${W / 2}" cy="${H / 2}" rx="${W * 0.46}" ry="${H * 0.42}" fill="url(#${mapId}-mist)"/>
          <circle cx="${W / 2}" cy="${H / 2}" r="252" fill="none" stroke="var(--line)" stroke-width="0.7" stroke-dasharray="1 8" opacity="0.8"/>
          <circle cx="${W / 2}" cy="${H / 2}" r="178" fill="none" stroke="var(--line)" stroke-width="0.6" opacity="0.55"/>
          <g class="sm-stars">${stars}</g>
          <g class="sm-edges">${edges}</g>
          <g class="sm-hubs">${hubHtml}</g>
          <g class="sm-nodes">${nodes}</g>
        </svg>
      </div>
      <div class="starmap-bar">
        <span class="starmap-readout" data-readout>${window.matchMedia('(max-width: 720px)').matches ? '左右滑动星图 · 点按星点查看词条' : '悬停或点按星点，查看词条'}</span>
        <span class="starmap-legend">
          ${store.categories.map((c) => `<span><i style="background:${c.color}"></i>${esc(c.name)} ${c.count}</span>`).join('')}
        </span>
      </div>
    </div>
    <p class="star-hint">← 左右滑动查看星图 · 点按星点打开词条 →</p>`;

  const svg = container.querySelector('.starmap');
  const readout = container.querySelector('[data-readout]');
  const baseReadout = window.matchMedia('(max-width: 720px)').matches
    ? '左右滑动星图 · 点按星点查看词条'
    : '悬停或点按星点，查看词条';

  function reset() {
    svg.classList.remove('is-focus');
    svg.querySelectorAll('.is-lit').forEach((el) => el.classList.remove('is-lit'));
    svg.querySelectorAll('.is-hot, .is-self').forEach((el) => el.classList.remove('is-hot', 'is-self'));
    readout.innerHTML = baseReadout;
  }

  function focusNode(node) {
    const id = node.dataset.id;
    const c = store.conceptById.get(id);
    if (!c) return;
    svg.classList.add('is-focus');
    svg.querySelectorAll('.is-lit').forEach((el) => el.classList.remove('is-lit'));
    svg.querySelectorAll('.is-hot, .is-self').forEach((el) => el.classList.remove('is-hot', 'is-self'));
    const neighbors = new Set();
    svg.querySelectorAll('.sm-edge').forEach((edge) => {
      if (edge.dataset.a === id || edge.dataset.b === id) {
        edge.classList.add('is-lit');
        neighbors.add(edge.dataset.a);
        neighbors.add(edge.dataset.b);
      }
    });
    svg.querySelectorAll('.sm-node').forEach((n) => {
      if (n.dataset.id === id) n.classList.add('is-self');
      else if (neighbors.has(n.dataset.id)) n.classList.add('is-hot');
    });
    readout.innerHTML = `<span class="dot" style="--vc:${c.categoryObj.color};background:${c.categoryObj.color}"></span>
      <span>${esc(c.name)}</span>
      <span style="font-family:var(--font-sans);font-size:11px;color:var(--ink-4);letter-spacing:.06em">${esc(c.categoryObj.name)} · ${esc(c.en)}</span>`;
  }

  container.addEventListener('mouseover', (e) => {
    const node = e.target.closest('.sm-node');
    if (node && svg.contains(node)) focusNode(node);
  });
  container.addEventListener('mouseleave', reset);
  container.addEventListener('focusin', (e) => {
    const node = e.target.closest('.sm-node');
    if (node) focusNode(node);
  });
  container.addEventListener('focusout', (e) => {
    if (!svg.contains(e.relatedTarget)) reset();
  });
  container.addEventListener('click', (e) => {
    const node = e.target.closest('.sm-node');
    if (node && onPick) onPick(node.dataset.id);
  });
  container.addEventListener('keydown', (e) => {
    const node = e.target.closest('.sm-node');
    if (node && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      if (onPick) onPick(node.dataset.id);
    }
  });
}
