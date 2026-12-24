/** Grey placeholder rows (or cards) while a list loads. */
export default function ListSkeleton({ rows = 4, cards = false, label = 'Loading' }) {
  return (
    <div className={cards ? 'ws-skel ws-card-grid' : 'ws-skel ws-box'} role="status" aria-label={label}>
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className={cards ? 'ws-skel-card' : 'ws-skel-row'}>
          <i className="ws-skel-dot" />
          <span><i style={{ width: `${62 - (i % 3) * 9}%` }} /><i style={{ width: `${88 - (i % 2) * 14}%` }} /></span>
        </div>
      ))}
    </div>
  );
}
