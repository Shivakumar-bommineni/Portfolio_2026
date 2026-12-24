import { Download } from 'lucide-react';
import FilterPanel from './FilterPanel';

/**
 * The filter box of a list that uses hooks/useListView.js.
 *   filters  [[key in the address, name, text for "all", [[value, label], …]], …]
 *   onExport adds the "Export" button (utils/exportCsv.js)
 */
export default function ListToolbar({ list, placeholder, noun, plural = `${noun}s`, filters = [], onExport }) {
  const count = list.all.length;
  return (
    <FilterPanel
      search={{ value: list.search, onChange: list.setSearch, placeholder }}
      filters={filters.map(([key, name, all, options]) => ({ name, all, options, value: list.get(key), onChange: (v) => list.set(key, v) }))}
      sort={{ value: list.sort, onChange: list.setSort, options: list.sorts.map((s) => [s.key, s.label]) }}
      result={`${count} ${count === 1 ? noun : plural}`}
      onClear={list.clear}
      actions={onExport && <button type="button" className="ws-text-btn" onClick={onExport} disabled={!count} title="Download this list for Excel"><Download size={15} /> Export</button>}
    />
  );
}
