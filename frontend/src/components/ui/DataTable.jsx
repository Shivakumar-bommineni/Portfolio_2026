/**
 * A numbered list with columns; on small screens every row becomes a card.
 *   list     from hooks/useListView.js (its rows, page and page size give the S.No)
 *   columns  [{ key, head, cell: (row) => …, width }]; the first one is the title. `width` as in CSS, without it the column takes the rest
 *   actions  (row) => the buttons at the end of the row
 *   onOpen   optional: a click anywhere on the row. The title cell should have its own button or link for the keyboard
 */
export default function DataTable({ label, list, columns, actions, onOpen }) {
  const first = (list.page - 1) * list.pageSize + 1;
  const open = (e, row) => { if (!e.target.closest('a, button') && !window.getSelection()?.toString()) onOpen(row); };
  return (
    <div className="ws-box tbl">
      <table aria-label={label}>
        <colgroup>
          <col style={{ width: 72 }} />
          {columns.map((c) => <col key={c.key} style={{ width: c.width }} />)}
          <col style={{ width: 132 }} />
        </colgroup>
        <thead><tr><th scope="col">S.No</th>{columns.map((c) => <th key={c.key} scope="col">{c.head}</th>)}<th scope="col" className="tbl-end">Actions</th></tr></thead>
        <tbody>
          {list.rows.map((row, i) => (
            <tr key={row.id} className={onOpen ? 'is-link' : ''} onClick={onOpen && ((e) => open(e, row))} style={{ animationDelay: `${Math.min(i, 12) * 25}ms` }}>
              <td className="tbl-no"><span>{first + i}</span></td>
              {columns.map((c, n) => <td key={c.key} className={n === 0 ? 'tbl-title' : `tbl-${c.key}`}>{c.cell(row)}</td>)}
              <td className="tbl-end"><div className="tbl-actions">{actions(row)}</div></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export const Dash = () => <span className="tbl-none" aria-label="Empty">—</span>;

/** The first tags, and how many more there are. */
export function TagCell({ tags, max = 2 }) {
  if (!tags?.length) return <Dash />;
  return (
    <div className="note-tags">
      {tags.slice(0, max).map((t) => <span key={t} className="note-tag">{t}</span>)}
      {tags.length > max && <span className="note-tag" title={tags.slice(max).join(', ')}>+{tags.length - max}</span>}
    </div>
  );
}

export const DateCell = ({ value }) => (
  <time dateTime={value}>{new Date(value).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</time>
);
