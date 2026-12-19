// 墨匣 · 内联图标（线性、克制）
const P = {
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.6-3.6"/>',
  moon: '<path d="M20.2 14.6A8.4 8.4 0 0 1 9.4 3.8a8.4 8.4 0 1 0 10.8 10.8Z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.2M12 19.3v2.2M4.6 4.6l1.6 1.6M17.8 17.8l1.6 1.6M2.5 12h2.2M19.3 12h2.2M4.6 19.4l1.6-1.6M17.8 6.2l1.6-1.6"/>',
  github: '<path d="M9 19c-4.3 1.5-4.3-2.2-6-2.7m12 5.2v-3.4a3 3 0 0 0-.8-2.3c2.7-.3 5.5-1.3 5.5-6a4.7 4.7 0 0 0-1.3-3.2 4.4 4.4 0 0 0-.1-3.3s-1-.3-3.4 1.3a11.6 11.6 0 0 0-6.2 0C6.3 3.2 5.2 3.5 5.2 3.5a4.4 4.4 0 0 0-.1 3.3A4.7 4.7 0 0 0 3.8 10c0 4.7 2.8 5.7 5.5 6a3 3 0 0 0-.8 2.3V21"/>',
  arrowRight: '<path d="M4.5 12h15M13 5.5l6.5 6.5-6.5 6.5"/>',
  arrowLeft: '<path d="M19.5 12h-15M11 5.5 4.5 12l6.5 6.5"/>',
  arrowUpRight: '<path d="M7 17 17 7M8 7h9v9"/>',
  chevronRight: '<path d="m9 5.5 6.5 6.5L9 18.5"/>',
  chevronLeft: '<path d="M15 5.5 8.5 12 15 18.5"/>',
  close: '<path d="M5 5l14 14M19 5 5 19"/>',
  copy: '<rect x="8.5" y="8.5" width="11" height="11" rx="2"/><path d="M15.5 8.5V6.2A1.7 1.7 0 0 0 13.8 4.5H6.2A1.7 1.7 0 0 0 4.5 6.2v7.6a1.7 1.7 0 0 0 1.7 1.7h2.3"/>',
  shuffle: '<path d="M3.5 7h2.8c4.8 0 6 10 10.9 10h3.3M17.5 14l3 3-3 3M3.5 17h2.8c1.5 0 2.7-1 3.7-2.3M14.4 8.8c.8-.9 1.6-1.8 2.8-1.8h3.3M17.5 4l3 3-3 3"/>',
  link: '<path d="M10 13.8a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1.3 1.3"/><path d="M14 10.2a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1.3-1.3"/>',
  book: '<path d="M4 5.2A2.2 2.2 0 0 1 6.2 3H20v15.5H6.2A2.2 2.2 0 0 0 4 20.7V5.2Z"/><path d="M4 20.7A2.2 2.2 0 0 1 6.2 18.5H20V21H6.2A2.2 2.2 0 0 1 4 20.7Z"/>',
  quote: '<path d="M9.5 7.5c-2.6.8-4.2 2.8-4.2 5.5v3.5h4.4v-4.4H7.2c.1-1.4.9-2.4 2.3-3V7.5ZM18.5 7.5c-2.6.8-4.2 2.8-4.2 5.5v3.5h4.4v-4.4h-2.5c.1-1.4.9-2.4 2.3-3V7.5Z"/>',
  compass: '<circle cx="12" cy="12" r="8.6"/><path d="m15.6 8.4-2 5.2-5.2 2 2-5.2 5.2-2Z"/>',
  check: '<path d="m4.5 12.5 4.8 4.8L19.5 6.8"/>',
  list: '<path d="M8.5 6.5h11M8.5 12h11M8.5 17.5h11M4.2 6.5h.1M4.2 12h.1M4.2 17.5h.1"/>',
  scroll: '<path d="M6 4h12v16H6z"/><path d="M9 8h6M9 12h6M9 16h4"/>'
};

export function icon(name, cls = '') {
  const body = P[name] || '';
  return `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
}

export function iconNames() { return Object.keys(P); }
