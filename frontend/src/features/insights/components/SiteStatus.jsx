import { useCallback, useEffect, useState } from 'react';
import { Database, GitBranch, Globe, Mail, RefreshCw, Server } from 'lucide-react';
import DashCard, { CardEmpty } from '@/features/dashboard/components/DashCard';
import { siteAPI } from '@/services/api';
import { isGone } from '@/utils/apiError';
import { timeAgo } from '@/utils/timeAgo';

const GITHUB_USER = 'shivakumar-bommineni';
const TONES = { ok: '#10b981', warn: '#f59e0b', bad: '#ef4444', wait: '#64748b' };

const describe = (e) => {
  const p = e.payload || {};
  switch (e.type) {
    case 'PushEvent': return `Pushed to ${String(p.ref || '').replace('refs/heads/', '') || 'a branch'}`;
    case 'CreateEvent': return p.ref ? `Created ${p.ref_type} ${p.ref}` : 'Created the repository';
    case 'DeleteEvent': return `Deleted ${p.ref_type} ${p.ref}`;
    case 'PullRequestEvent': return `Pull request ${p.action}`;
    case 'IssuesEvent': return `Issue ${p.action}`;
    case 'WatchEvent': return 'Starred';
    case 'ForkEvent': return 'Forked';
    case 'ReleaseEvent': return 'Published a release';
    default: return e.type.replace(/Event$/, '').replace(/([a-z])([A-Z])/g, '$1 $2');
  }
};

/** Is everything running? Asked from this browser, so it shows what a visitor would get. */
export default function SiteStatus() {
  const [state, setState] = useState({ checking: true });
  const [github, setGithub] = useState({ events: [] });

  const check = useCallback(async () => {
    setState((old) => ({ ...old, checking: true }));
    const start = performance.now();
    const [site, server] = await Promise.allSettled([
      fetch(`/?check=${Date.now()}`, { method: 'HEAD', cache: 'no-store' }).then((r) => { if (!r.ok) throw new Error(String(r.status)); }),
      siteAPI.status().then((r) => ({ ...r.data, ms: Math.round(performance.now() - start) })),
    ]);
    setState({ checking: false, site: site.status === 'fulfilled', server: server.value, old: isGone(server.reason) });
  }, []);
  const loadGithub = useCallback(async () => {
    try {
      const res = await fetch(`https://api.github.com/users/${GITHUB_USER}/events/public?per_page=6`);
      if (!res.ok) throw new Error(String(res.status));
      const events = await res.json();
      setGithub({ loaded: true, events: events.map((e) => ({ id: e.id, repo: e.repo.name.split('/').pop(), url: `https://github.com/${e.repo.name}`, at: e.created_at, text: describe(e) })) });
    } catch { setGithub((old) => ({ ...old, loaded: true, failed: true })); }
  }, []);
  useEffect(() => { check(); loadGithub(); }, [check, loadGithub]);

  const { server, checking } = state;
  const first = checking && state.site === undefined;
  const rows = [
    { icon: Globe, name: 'Portfolio', tone: first ? 'wait' : state.site ? 'ok' : 'bad', text: first ? 'Checking…' : state.site ? 'Online' : 'Not reachable from here' },
    { icon: Server, name: 'Backend', tone: first ? 'wait' : server || state.old ? 'ok' : 'bad', text: first ? 'Checking…' : server ? `Online, answered in ${server.ms} ms` : state.old ? 'Online, an older version' : 'No answer',
      note: server && `Running since ${timeAgo(server.startedAt)}${server.commit ? `, version ${server.commit}` : ''}` },
    { icon: Database, name: 'Database', tone: first || !server ? 'wait' : server.database ? 'ok' : 'bad', text: first ? 'Checking…' : !server ? 'Unknown' : server.database ? `Online, answered in ${server.databaseMs} ms` : 'No answer' },
    { icon: Mail, name: 'Email', tone: first || !server ? 'wait' : server.email ? 'ok' : 'warn', text: first ? 'Checking…' : !server ? 'Unknown' : server.email ? 'Settings are filled in' : 'Not set up: messages only show in the inbox' },
  ];

  return (
    <div className="ins-columns">
      <DashCard title="Site status" tools={<button type="button" className="ws-text-btn" onClick={check} disabled={checking}><RefreshCw size={15} className={checking ? 'ws-spin' : ''} /> Check again</button>}>
        <ul className="ins-status">
          {rows.map((r) => (
            <li key={r.name}>
              <span className="ws-tile" style={{ '--tone': TONES[r.tone] }} aria-hidden="true"><r.icon size={17} /></span>
              <span><b>{r.name}</b><small>{r.text}</small>{r.note && <small>{r.note}</small>}</span>
            </li>
          ))}
        </ul>
      </DashCard>
      <DashCard title="GitHub activity" note="Your latest public activity">
        {github.failed && !github.events.length ? <CardEmpty>GitHub could not be read right now.</CardEmpty> : !github.events.length ? <CardEmpty>{github.loaded ? 'No public activity in the last 90 days.' : 'Loading…'}</CardEmpty> : (
          <ul className="ins-status">
            {github.events.map((e) => (
              <li key={e.id}>
                <span className="ws-tile" style={{ '--tone': '#3b82f6' }} aria-hidden="true"><GitBranch size={17} /></span>
                <span><b><a href={e.url} target="_blank" rel="noreferrer">{e.repo}</a></b><small>{e.text} · {timeAgo(e.at)}</small></span>
              </li>
            ))}
          </ul>
        )}
      </DashCard>
    </div>
  );
}
