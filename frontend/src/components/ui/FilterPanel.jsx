import { useState } from 'react';
import { ListFilter, Search, SlidersHorizontal, X } from 'lucide-react';
import useMediaQuery, { PHONE } from '@/hooks/useMediaQuery';
import Sheet from './Sheet';

function SelectBox({ filter, label = false }) {
  const { name, all, options, value, onChange } = filter;
  const select = (
    <select className={`filter-select${all && value ? ' is-set' : ''}`} value={value} onChange={(e) => onChange(e.target.value)} aria-label={label ? undefined : name}>
      {all && <option value="">{all}</option>}
      {options.map(([key, text]) => <option key={key} value={key}>{text}</option>)}
    </select>
  );
  return label ? <label className="flt-field"><span>{name}</span>{select}</label> : select;
}

/**
 * The filter box above every list: a title line with the number of results, one row with search and filters, and the
 * filters in use as chips that remove themselves. On phones the filters open in a bottom sheet.
 *   search   { value, onChange, placeholder }
 *   filters  [{ name: 'Status', all: 'Any status', options: [['active', 'Active']], value, onChange }]
 *   sort     { value, onChange, options }
 *   result   e.g. "24 notes";  actions  extra buttons in the title line;  onClear  removes search and filters
 */
export default function FilterPanel({ search, filters = [], sort, result, actions, onClear }) {
  const phone = useMediaQuery(PHONE);
  const [sheet, setSheet] = useState(false);
  const usable = filters.filter((f) => f.options.length > 0);
  const used = usable.filter((f) => f.value);
  const chips = [
    ...(search?.value.trim() ? [{ key: 'search', text: `“${search.value.trim()}”`, remove: () => search.onChange('') }] : []),
    ...used.map((f) => ({ key: f.name, text: `${f.name}: ${f.options.find(([key]) => key === f.value)?.[1] || f.value}`, remove: () => f.onChange('') })),
  ];
  const sortBox = sort && { name: 'Sort by', options: sort.options, value: sort.value, onChange: sort.onChange };
  const hasMore = usable.length > 0 || sortBox;

  return (
    <div className="ws-box flt" role="group" aria-label="Search and filters">
      <div className="flt-head">
        <ListFilter size={16} aria-hidden="true" /><strong>{search ? 'Search and filters' : 'Filters'}</strong>
        <span className="flt-end"><span role="status">{result}</span>{actions}</span>
      </div>
      <div className="flt-row">
        {search && (
          <label className="ws-search">
            <Search size={16} aria-hidden="true" />
            <input type="search" value={search.value} onChange={(e) => search.onChange(e.target.value)} placeholder={search.placeholder} aria-label={search.placeholder} />
          </label>
        )}
        {phone ? hasMore && (
          <button type="button" className="flt-more" onClick={() => setSheet(true)} aria-haspopup="dialog" aria-label={used.length ? `Filters, ${used.length} in use` : 'Filters'}>
            <SlidersHorizontal size={17} /> Filters{used.length > 0 && <em>{used.length}</em>}
          </button>
        ) : (
          <>
            {usable.map((f) => <SelectBox key={f.name} filter={f} />)}
            {sortBox && <SelectBox filter={sortBox} />}
          </>
        )}
      </div>
      {chips.length > 0 && (
        <div className="flt-chips">
          <span>{chips.length} applied</span>
          {chips.map((c) => <button key={c.key} type="button" onClick={c.remove} aria-label={`Remove filter ${c.text}`}><span className="ws-cut">{c.text}</span><X size={13} aria-hidden="true" /></button>)}
          <button type="button" className="ws-text-btn" onClick={onClear}>Clear all</button>
        </div>
      )}
      {phone && (
        <Sheet open={sheet} onClose={() => setSheet(false)} title="Filters"
          footer={<><button type="button" className="btn btn-secondary" onClick={onClear} disabled={!chips.length}>Clear all</button><button type="button" className="btn btn-primary" onClick={() => setSheet(false)}>Show {result}</button></>} className="flt-sheet">
          {usable.map((f) => <SelectBox key={f.name} filter={f} label />)}
          {sortBox && <SelectBox filter={sortBox} label />}
        </Sheet>
      )}
    </div>
  );
}
