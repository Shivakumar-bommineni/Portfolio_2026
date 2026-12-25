import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';

const byDate = (key) => (a, b) => new Date(b[key] || 0) - new Date(a[key] || 0);
export const SORT_NEWEST = { key: 'newest', label: 'Newest first', compare: byDate('created_at') };
export const SORT_OLDEST = { key: 'oldest', label: 'Oldest first', compare: (a, b) => byDate('created_at')(b, a) };
export const sortByText = (field, label = 'Name A–Z') => ({ key: 'az', label, compare: (a, b) => String(a[field] || '').localeCompare(String(b[field] || '')) });

/**
 * Search, filters, sorting and pages of a list that is already loaded. Filters, sorting and the page are kept in the
 * address (?status=active&page=2), so cards elsewhere can link straight to a filtered list and Back works.
 *   const list = useListView(items, {
 *     text: (n) => `${n.title} ${n.tags}`,                     what the search looks at
 *     filters: { status: (n, value) => n.status === value },   one test per filter
 *     sorts: [SORT_NEWEST, sortByText('title')],               the first one is the default
 *   });
 *   list.rows (this page), list.all (everything that matches), list.get('status'), list.set('status', 'active'), list.clear()
 */
export default function useListView(items, { text, filters = {}, sorts = [SORT_NEWEST], sizes = [12, 24, 48] }) {
  const [params, setParams] = useSearchParams();
  const [search, setSearchText] = useState('');
  // ?q=… starts a search, then leaves the address
  const asked = params.get('q');
  useEffect(() => {
    if (!asked) return;
    setSearchText(asked);
    setParams((old) => { const next = new URLSearchParams(old); next.delete('q'); next.delete('page'); return next; }, { replace: true });
  }, [asked, setParams]);
  const [pageSize, setSize] = useState(sizes[0]);
  const sort = sorts.find((s) => s.key === params.get('sort')) || sorts[0];
  const query = search.trim().toLowerCase();
  const active = Object.keys(filters).filter((k) => params.get(k));
  const filterKey = active.map((k) => `${k}=${params.get(k)}`).join('&');

  const all = useMemo(
    () => items
      .filter((item) => (!query || text(item).toLowerCase().includes(query)) && active.every((k) => filters[k](item, params.get(k))))
      .sort(sort.compare),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [items, query, filterKey, sort.key],
  );

  const change = (edit) => setParams((old) => { const next = new URLSearchParams(old); edit(next); return next; }, { replace: true });
  const put = (next, key, value) => (value ? next.set(key, value) : next.delete(key));

  const pages = Math.max(1, Math.ceil(all.length / pageSize));
  const page = Math.min(Math.max(1, parseInt(params.get('page'), 10) || 1), pages);

  return {
    all,
    rows: all.slice((page - 1) * pageSize, page * pageSize),
    page, pages, pageSize, sizes,
    setPageSize: (n) => { setSize(n); change((next) => next.delete('page')); },
    setPage: (n) => { change((next) => put(next, 'page', n > 1 ? String(n) : '')); window.scrollTo({ top: 0, behavior: 'smooth' }); },
    search,
    setSearch: (value) => { setSearchText(value); if (params.get('page')) change((next) => next.delete('page')); },
    get: (key) => params.get(key) || '',
    set: (key, value) => change((next) => { put(next, key, value); next.delete('page'); }),
    /** Sets one filter and removes the others, for cards that show one part of the list. */
    only: (key, value) => change((next) => { Object.keys(filters).forEach((k) => next.delete(k)); put(next, key, value); next.delete('page'); }),
    sorts, sort: sort.key,
    setSort: (key) => change((next) => { put(next, 'sort', key === sorts[0].key ? '' : key); next.delete('page'); }),
    isFiltered: Boolean(query) || active.length > 0,
    clear: () => { setSearchText(''); change((next) => { Object.keys(filters).forEach((k) => next.delete(k)); next.delete('page'); }); },
  };
}
