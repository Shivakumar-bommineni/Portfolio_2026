/** One box of the page: icon, title, state, then its content. */
export default function SecCard({ icon: Icon, tone, title, state, children }) {
  return (
    <section className="ws-box safe-card">
      <header className="safe-head">
        <span className="ws-tile" style={{ '--tone': tone }} aria-hidden="true"><Icon size={19} /></span>
        <h2>{title}</h2>
        {state}
      </header>
      <div className="safe-body">{children}</div>
    </section>
  );
}
