import React, { useMemo, useState } from "react";
import AgentRelay from "../components/agent-relay/AgentRelay";

const COLORS = ["#46bfa6", "#a689ff", "#fc995c", "#4f8cff", "#f06a8d", "#e5b93c"];
const FRONT = /react|next|vue|nuxt|recharts|webgl|angular|html|css|pwa|javascript|typescript|tailwind|redux|vite|ui/i;
const BACK = /node|express|rest|api|socket|jwt|auth|whatsapp|qr|graphql|rbac|signalr|socket|\.net/i;
const DATA = /sql|postgres|drizzle|entity framework|mongo|redis|hostinger|aws|docker|firebase|s3|vercel|render|cloud|hosting/i;

function classify(tags = []) {
  const g = { client: [], api: [], data: [], other: [] };
  tags.forEach((t) => {
    if (DATA.test(t)) g.data.push(t);
    else if (BACK.test(t) && !/^pwa$/i.test(t)) g.api.push(t);
    else if (FRONT.test(t)) g.client.push(t);
    else g.other.push(t);
  });
  return g;
}

const shortName = (t = "") => t.split(/\s[–-]\s|\s\(|\swith\s/i)[0].trim();

/**
 * "How each project is built": pick a project with the AgentRelay switch and the architecture
 * diagram redraws — client → API → data — with flowing links. Built from each project's tags.
 */
export default function ProjectFlow({ projects = [] }) {
  const items = useMemo(
    () => projects.map((p, i) => ({ ...p, id: String(p.num || i), color: COLORS[i % COLORS.length] })),
    [projects]
  );
  const [sel, setSel] = useState(null);
  if (!items.length) return null;
  const cur = items.find((p) => p.id === sel) || items[0];
  const g = classify(cur.tags);
  const nodes = [
    g.client.length && { key: "client", title: "Client", sub: "What users see", tags: g.client },
    g.api.length && { key: "api", title: "API layer", sub: "Business logic", tags: g.api },
    g.data.length && { key: "data", title: "Data & hosting", sub: "Storage · deploy", tags: g.data },
  ].filter(Boolean);
  const hasLink = (u) => u && u !== "#";

  return (
    <section className="section" id="how-built" style={{ background: "var(--bg)" }}>
      <div className="container">
        <div className="sec-head">
          <div className="sec-tag">Under The Hood</div>
          <h2 className="sec-title">How each project is built</h2>
          <p className="sec-sub">Pick a project to see how the pieces connect, from the interface to the data.</p>
        </div>

        <div className="pfx-grid">
          <div className="pfx-picker">
            <AgentRelay
              width={400}
              spacing={10}
              label="Project"
              duration={760}
              value={cur.id}
              onChange={setSel}
              agents={items.map((p) => ({
                id: p.id,
                name: shortName(p.title),
                task: (p.tags || []).slice(0, 3).join(" · "),
                color: p.color,
              }))}
            />
          </div>

          <div className="pfx-panel" key={cur.id} style={{ "--pfx": cur.color }}>
            <div className="pfx-flow">
              {nodes.map((n, i) => (
                <React.Fragment key={n.key}>
                  {i > 0 && <span className="pfx-link" style={{ "--i": i }} aria-hidden="true" />}
                  <div className="pfx-node" style={{ "--i": i }}>
                    <div className="pfx-node-title">{n.title}</div>
                    <div className="pfx-node-sub">{n.sub}</div>
                    <div className="pfx-chips">{n.tags.map((t) => <span key={t}>{t}</span>)}</div>
                  </div>
                </React.Fragment>
              ))}
            </div>
            <p className="pfx-desc">{cur.desc}</p>
            {(g.other.length > 0 || hasLink(cur.github) || hasLink(cur.live)) && (
              <div className="pfx-foot">
                {g.other.map((t) => <span key={t} className="pfx-tag">{t}</span>)}
                {hasLink(cur.github) && <a href={cur.github} target="_blank" rel="noreferrer">Code ↗</a>}
                {hasLink(cur.live) && <a href={cur.live} target="_blank" rel="noreferrer">Live ↗</a>}
              </div>
            )}
          </div>
        </div>
      </div>

      <style>{`
        .pfx-grid { display: grid; grid-template-columns: auto 1fr; gap: 3rem; align-items: center; }
        .pfx-picker { max-width: 100%; overflow: hidden; padding: 6px 4px 22px; }
        .pfx-panel { border: 1px solid var(--border); background: var(--surface); border-radius: var(--radius-lg, 18px); padding: 1.5rem; min-width: 0; }
        .pfx-flow { display: flex; align-items: stretch; gap: 0; }
        .pfx-node { flex: 1 1 0; min-width: 0; padding: 1rem; border-radius: 14px; border: 1.5px solid color-mix(in srgb, var(--pfx) 60%, transparent);
          background: color-mix(in srgb, var(--pfx) 9%, var(--bg)); animation: pfxIn .5s cubic-bezier(.2,.8,.2,1) both; animation-delay: calc(var(--i) * .16s); }
        .pfx-node-title { font-weight: 800; font-size: .92rem; }
        .pfx-node-sub { font-size: .7rem; color: var(--text-muted); font-family: ui-monospace, monospace; margin: 2px 0 .6rem; }
        .pfx-chips { display: flex; flex-wrap: wrap; gap: .35rem; }
        .pfx-chips span, .pfx-tag { font-size: .72rem; font-weight: 600; padding: .22rem .55rem; border-radius: 99px;
          background: color-mix(in srgb, var(--pfx) 16%, transparent); color: var(--text); }
        .pfx-link { flex: 0 0 56px; align-self: center; height: 3px; border-radius: 3px; opacity: 0;
          background: repeating-linear-gradient(90deg, var(--pfx) 0 7px, transparent 7px 14px); background-size: 14px 3px;
          animation: pfxFade .3s ease both, pfxFlow .7s linear infinite; animation-delay: calc(var(--i) * .16s + .25s), 0s; }
        .pfx-desc { margin: 1.1rem 0 0; font-size: .92rem; line-height: 1.7; color: var(--text-sec); }
        .pfx-foot { display: flex; flex-wrap: wrap; gap: .5rem; align-items: center; margin-top: 1rem; }
        .pfx-foot a { font-size: .8rem; font-weight: 700; color: var(--pfx); text-decoration: none; margin-left: .4rem; }
        @keyframes pfxIn { from { opacity: 0; transform: translateY(14px) scale(.96); } to { opacity: 1; transform: none; } }
        @keyframes pfxFade { to { opacity: 1; } }
        @keyframes pfxFlow { to { background-position: 14px 0; } }
        @media (max-width: 1000px) { .pfx-grid { grid-template-columns: 1fr; gap: 1.5rem; } .pfx-picker { display: flex; justify-content: center; } }
        @media (max-width: 640px) {
          .pfx-flow { flex-direction: column; }
          .pfx-link { flex: 0 0 34px; width: 3px; height: 34px; background: repeating-linear-gradient(180deg, var(--pfx) 0 7px, transparent 7px 14px); background-size: 3px 14px; animation-name: pfxFade, pfxFlowV; }
          @keyframes pfxFlowV { to { background-position: 0 14px; } }
        }
        @media (prefers-reduced-motion: reduce) { .pfx-node, .pfx-link { animation: none; opacity: 1; } }
      `}</style>
    </section>
  );
}
