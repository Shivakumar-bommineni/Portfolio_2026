import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';

export const PERIODS = [['1', 'Last 24 hours'], ['7', 'Last 7 days'], ['30', 'Last 30 days'], ['90', 'Last 90 days']];

/**
 * Search, filters and pages of a list the server filters and cuts into pages, so it stays quick with thousands of rows.
 * Filters are kept in the address (?type=alerts), the search goes out a moment after the last key.
 *   const list = useServerList(['type', 'since'], 20);
 *   list.query → what to send;  put it with list.queryKey in useLoader's deps
 */
export default function useServerList(filterKeys, defaultSize) {
  const [params, setParams] = useSearchParams();
  const [page, setPage] = useState(1);
  const [size, setSize] = useState(defaultSize);
  const [typed, setTyped] = useState('');
  const [search, setSearch] = useState('');
  const used = filterKeys.filter((k) => params.get(k));
  const filters = Object.fromEntries(used.map((k) => [k, params.get(k)]));
  const filterKey = JSON.stringify(filters);

  useEffect(() => {
    const timer = setTimeout(() => { if (typed.trim() !== search) { setSearch(typed.trim()); setPage(1); } }, 350);
    return () => clearTimeout(timer);
  }, [typed, search]);
  useEffect(() => setPage(1), [filterKey]);

  const change = (edit) => { setPage(1); setParams((old) => { const next = new URLSearchParams(old); edit(next); return next; }, { replace: true }); };
  const query = { page, ...filters, ...(search && { search }) };
  return {
    page, setPage, size, query,
    queryKey: `${size}|${JSON.stringify(query)}`,
    setSize: (n) => { setSize(n); setPage(1); },
    search: typed, setSearch: setTyped,
    get: (key) => params.get(key) || '',
    set: (key, value) => change((next) => (value ? next.set(key, value) : next.delete(key))),
    isFiltered: Boolean(search) || used.length > 0,
    clear: () => { setTyped(''); setSearch(''); change((next) => filterKeys.forEach((k) => next.delete(k))); },
  };
}
