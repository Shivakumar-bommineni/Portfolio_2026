import { ChevronLeft, ChevronRight } from 'lucide-react';

/** 1 … 4 [5] 6 … 12 */
const pageList = (page, pages) => {
  const near = [1, page - 1, page, page + 1, pages].filter((n) => n >= 1 && n <= pages);
  const list = [...new Set(near)].sort((a, b) => a - b);
  return list.flatMap((n, i) => (i && n - list[i - 1] > 1 ? [`gap${n}`, n] : [n]));
};

/** The bar under a list: rows per page, "1–20 of 340" and the page buttons. Hidden while the list fits the smallest page. */
export default function Pagination({ page, pages, total, pageSize, onPage, sizes, onSize, disabled = false }) {
  if (pages <= 1 && !(sizes && total > sizes[0])) return null;
  return (
    <nav className="ws-pager" aria-label="Pages">
      {onSize && (
        <label className="ws-pager-size">Rows per page
          <select className="filter-select" value={pageSize} onChange={(e) => onSize(Number(e.target.value))} disabled={disabled}>
            {sizes.map((n) => <option key={n} value={n}>{n}</option>)}
          </select>
        </label>
      )}
      <span>{total ? `${(page - 1) * pageSize + 1}–${Math.min(page * pageSize, total)} of ${total.toLocaleString('en-IN')}` : `Page ${page} of ${pages}`}</span>
      <div>
        <button type="button" onClick={() => onPage(page - 1)} disabled={disabled || page <= 1} aria-label="Previous page"><ChevronLeft size={16} /></button>
        {pageList(page, pages).map((n) => (typeof n === 'string'
          ? <i key={n}>…</i>
          : <button key={n} type="button" onClick={() => onPage(n)} disabled={disabled} aria-label={`Page ${n}`} aria-current={n === page ? 'page' : undefined}>{n}</button>))}
        <button type="button" onClick={() => onPage(page + 1)} disabled={disabled || page >= pages} aria-label="Next page"><ChevronRight size={16} /></button>
      </div>
    </nav>
  );
}
