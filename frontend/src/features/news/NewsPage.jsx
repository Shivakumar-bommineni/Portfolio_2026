import { useState } from 'react';
import { BookmarkPlus, Check, ExternalLink, Newspaper } from 'lucide-react';
import LoadError from '@/components/feedback/LoadError';
import ListSkeleton from '@/components/ui/ListSkeleton';
import ListToolbar from '@/components/ui/ListToolbar';
import NoResults from '@/components/ui/NoResults';
import Pagination from '@/components/ui/Pagination';
import useListView from '@/hooks/useListView';
import useLoader from '@/hooks/useLoader';
import DashSidebar from '@/layouts/sidebar/DashSidebar';
import DashTopbar from '@/layouts/topbar/DashTopbar';
import { newsAPI, notesAPI } from '@/services/api';
import { saveErrorText } from '@/utils/apiError';
import { timeAgo } from '@/utils/timeAgo';
import { toast } from '@/utils/toast';
import './NewsPage.css';

const TONES = { React: '#06b6d4', 'Next.js': '#64748b', 'Node.js': '#10b981', PostgreSQL: '#3b82f6' };
const byDate = (a, b) => (b.date || '').localeCompare(a.date || '');

export default function NewsPage() {
  const [news, setNews] = useState({ items: [], sources: [], missing: [] });
  const [saved, setSaved] = useState(() => new Set()); // links that are in a note
  const [saving, setSaving] = useState('');
  const { loading, error, reload } = useLoader(
    () => Promise.all([newsAPI.get(), notesAPI.getAll().catch(() => null)]),
    ([res, notes]) => {
      const texts = (notes?.data.notes || []).filter((n) => n.tags?.includes('news')).map((n) => n.content || '');
      setNews(res.data);
      setSaved(new Set(res.data.items.map((i) => i.link).filter((link) => texts.some((t) => t.split(/\s+/).includes(link)))));
    },
  );
  const list = useListView(news.items, {
    text: (n) => `${n.title} ${n.summary} ${n.source}`,
    filters: { source: (n, v) => n.source === v },
    sorts: [{ key: 'newest', label: 'Newest first', compare: byDate }, { key: 'oldest', label: 'Oldest first', compare: (a, b) => byDate(b, a) }],
  });

  const save = async (item) => {
    setSaving(item.link);
    try {
      await notesAPI.create({ title: `${item.source}: ${item.title}`.slice(0, 250), content: [item.summary, item.link].filter(Boolean).join('\n\n'), tags: ['news', item.source.toLowerCase()] });
      setSaved((old) => new Set(old).add(item.link));
      toast('Saved to your notes.', 'success');
    } catch (err) { toast(saveErrorText(err, 'save the note')); }
    setSaving('');
  };

  return (
    <div className="dash-layout">
      <DashSidebar active="news" />
      <div className="dash-main">
        <DashTopbar title="What's New" subtitle="Official news of React, Next.js, Node.js and PostgreSQL" />
        <div className="dash-content">
          {!error && <ListToolbar list={list} placeholder="Search the news" noun="article" filters={[['source', 'Source', 'All sources', news.sources.map((s) => [s, s])]]} />}
          {news.missing.length > 0 && <p className="news-missing" role="status">{news.missing.join(', ')} could not be reached right now.</p>}
          {loading && !news.items.length ? <ListSkeleton cards rows={6} label="Loading news" /> : error ? <LoadError error={error} onRetry={reload} what="the news" /> : list.all.length === 0 ? (
            <NoResults icon={Newspaper} list={list} title="No news right now" text="The official blogs could not be read. Try again in a few minutes." action={{ label: 'Try again', onClick: reload }} />
          ) : (
            <>
              <ul className="news-grid">
                {list.rows.map((n) => (
                  <li key={n.link} className="ws-box news-card" style={{ '--tone': TONES[n.source] || '#3b82f6' }}>
                    <div className="news-meta"><span className="ws-chip">{n.source}</span>{n.date && <time dateTime={n.date}>{timeAgo(n.date)}</time>}</div>
                    <h2><a href={n.link} target="_blank" rel="noreferrer">{n.title}</a></h2>
                    {n.summary && <p className="ws-clamp is-3">{n.summary}</p>}
                    <div className="news-actions">
                      <a className="ws-text-btn" href={n.link} target="_blank" rel="noreferrer"><ExternalLink size={15} /> Read</a>
                      {saved.has(n.link) ? <span className="news-saved"><Check size={15} /> In your notes</span>
                        : <button type="button" className="ws-text-btn" onClick={() => save(n)} disabled={saving === n.link}><BookmarkPlus size={15} /> {saving === n.link ? 'Saving…' : 'Save to notes'}</button>}
                    </div>
                  </li>
                ))}
              </ul>
              <Pagination page={list.page} pages={list.pages} total={list.all.length} pageSize={list.pageSize} onPage={list.setPage} sizes={list.sizes} onSize={list.setPageSize} />
            </>
          )}
        </div>
      </div>
    </div>
  );
}
