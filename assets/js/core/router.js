// 墨匣 · 极简哈希路由
import { parseQuery } from './utils.js';

/**
 * 路由表：
 *   #/                 卷首
 *   #/volumes?vol=id   六卷（可带卷目筛选）
 *   #/concepts         词条
 *   #/concept/{id}     词条 + 详情
 *   #/book             全册目录
 *   #/page/{n}         全册 · 逐页展读
 *   #/colophon         校勘
 *   #/about            关于
 */
export function parseHash(hash = window.location.hash) {
  const raw = String(hash || '').replace(/^#/, '') || '/';
  const [pathPart, queryPart = ''] = raw.split('?');
  const segs = pathPart.split('/').filter(Boolean);
  const params = parseQuery(queryPart);

  if (segs.length === 0) return { name: 'home', section: 'home', params };

  switch (segs[0]) {
    case 'volumes':
      return { name: 'volumes', section: 'volumes', params };
    case 'concepts':
      return { name: 'concepts', section: 'concepts', params };
    case 'concept':
      return { name: 'concept', section: 'concepts', id: segs[1] || '', params };
    case 'book':
      return { name: 'book', section: 'book', params };
    case 'page': {
      const no = parseInt(segs[1], 10);
      return { name: 'page', section: 'book', no: Number.isFinite(no) ? no : 1, params };
    }
    case 'colophon':
      return { name: 'colophon', section: 'colophon', params };
    case 'about':
      return { name: 'about', section: 'about', params };
    default:
      return { name: 'notFound', section: 'home', params };
  }
}

export const ROUTE_LABELS = {
  home: '卷首',
  volumes: '六卷',
  concepts: '词条',
  book: '全册',
  colophon: '校勘',
  about: '关于'
};
