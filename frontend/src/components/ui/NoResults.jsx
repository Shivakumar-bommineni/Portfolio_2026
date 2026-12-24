/** Shown when a list is empty, or when nothing matches the search and filters. */
export default function NoResults({ icon: Icon, list, title, text, action }) {
  const filtered = list?.isFiltered;
  return (
    <div className="ws-box ws-empty">
      <span className="ws-tile" style={{ '--tone': '#3b82f6' }}><Icon size={20} /></span>
      <b>{filtered ? 'Nothing matches' : title}</b>
      <p>{filtered ? 'Try another word, or clear the filters.' : text}</p>
      {filtered
        ? <button type="button" className="btn btn-secondary btn-sm" onClick={list.clear}>Clear filters</button>
        : action && <button type="button" className="btn btn-primary btn-sm" onClick={action.onClick}>{action.label}</button>}
    </div>
  );
}
