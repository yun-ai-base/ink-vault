// 墨匣 · 基础工具
export const pad2 = (n) => String(n).padStart(2, '0');

export function esc(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** 转义并把待校字 □ 标成可辨识的留白 */
export function fmtText(str = '') {
  return esc(str).replace(/□/g, '<span class="blank" title="待校字">□</span>');
}

export function parseQuery(query = '') {
  const out = {};
  new URLSearchParams(query).forEach((v, k) => { out[k] = v; });
  return out;
}

export function storageGet(key, fallback = null) {
  try {
    const v = localStorage.getItem(key);
    return v === null ? fallback : v;
  } catch { return fallback; }
}
export function storageSet(key, value) {
  try { localStorage.setItem(key, value); } catch { /* 私密模式忽略 */ }
}

export function todayKey(d = new Date()) {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

export async function copyText(text) {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch { /* fall through */ }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  } catch { return false; }
}

let toastTimer = null;
export function toast(message) {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = message;
  el.classList.add('is-on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('is-on'), 2000);
}

/** 简单防抖 */
export function debounce(fn, wait = 120) {
  let t;
  return (...args) => {
    clearTimeout(t);
    t = setTimeout(() => fn(...args), wait);
  };
}

/** 文本截断（中文按字符计） */
export function clampText(str = '', n = 48) {
  return str.length > n ? str.slice(0, n) + '…' : str;
}

/** 取对象数组中某字段的计数 */
export function countBy(items, key) {
  const map = {};
  for (const item of items) {
    const k = typeof key === 'function' ? key(item) : item[key];
    map[k] = (map[k] || 0) + 1;
  }
  return map;
}

export function prefersReducedMotion() {
  return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}
