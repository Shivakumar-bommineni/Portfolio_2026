import { useState } from 'react';
import { Code2, Pencil, Trash2 } from 'lucide-react';
import LoadError from '@/components/feedback/LoadError';
import { TagCell } from '@/components/ui/DataTable';
import ListSkeleton from '@/components/ui/ListSkeleton';
import ListToolbar from '@/components/ui/ListToolbar';
import NoResults from '@/components/ui/NoResults';
import Pagination from '@/components/ui/Pagination';
import useListView, { SORT_NEWEST, SORT_OLDEST, sortByText } from '@/hooks/useListView';
import useLoader from '@/hooks/useLoader';
import useOpenItem from '@/hooks/useOpenItem';
import DashSidebar from '@/layouts/sidebar/DashSidebar';
import DashTopbar from '@/layouts/topbar/DashTopbar';
import { snippetAPI } from '@/services/api';
import deleteItem from '@/utils/deleteItem';
import CodeBlock from './components/CodeBlock';
import SnippetForm from './components/SnippetForm';
import { LANGUAGES } from './utils/highlight';
import './SnippetsPage.css';

export default function SnippetsPage() {
  const [snippets, setSnippets] = useState([]);
  const [form, setForm] = useState(null); // 'new' or a snippet
  const { loading, error, reload } = useLoader(() => snippetAPI.getAll(), (res) => setSnippets(res.data.snippets || []));
  const list = useListView(snippets, {
    text: (s) => `${s.title} ${s.notes} ${s.code} ${(s.tags || []).join(' ')}`,
    filters: { language: (s, v) => s.language === v, tag: (s, v) => (s.tags || []).includes(v) },
    sorts: [SORT_NEWEST, SORT_OLDEST, sortByText('title', 'Title A–Z')],
    sizes: [10, 20, 50],
  });
  useOpenItem(snippets, setForm);
  const used = LANGUAGES.filter(([key]) => snippets.some((s) => s.language === key));
  const tags = [...new Set(snippets.flatMap((s) => s.tags || []))].sort();

  const put = (s) => setSnippets((all) => (all.some((x) => x.id === s.id) ? all.map((x) => (x.id === s.id ? s : x)) : [s, ...all]));
  const remove = async (s) => {
    if (!(await deleteItem(`Delete “${s.title}”?`, () => snippetAPI.delete(s.id)))) return;
    setSnippets((all) => all.filter((x) => x.id !== s.id));
    setForm(null);
  };

  return (
    <div className="dash-layout">
      <DashSidebar active="snippets" />
      <div className="dash-main">
        <DashTopbar title="Code Snippets" subtitle="Code you use again and again" add={{ label: 'Add Snippet', onClick: () => setForm('new') }} />
        <div className="dash-content">
          {!error && <ListToolbar list={list} placeholder="Search titles, notes and code" noun="snippet" filters={[['language', 'Language', 'All languages', used], ['tag', 'Tag', 'All tags', tags.map((t) => [t, t])]]} />}
          {loading && !snippets.length ? <ListSkeleton cards rows={4} label="Loading snippets" /> : error ? <LoadError error={error} onRetry={reload} what="your snippets" /> : list.all.length === 0 ? (
            <NoResults icon={Code2} list={list} title="No snippets yet" text="Keep the code you look up often, ready to copy." action={{ label: 'Add snippet', onClick: () => setForm('new') }} />
          ) : (
            <>
              <ul className="snip-grid">
                {list.rows.map((s) => (
                  <li key={s.id} className="ws-box snip">
                    <header>
                      <h2 className="ws-cut">{s.title}</h2>
                      <button type="button" className="ws-icon-btn" onClick={() => setForm(s)} aria-label={`Edit ${s.title}`} title="Edit"><Pencil size={15} /></button>
                      <button type="button" className="ws-icon-btn is-danger" onClick={() => remove(s)} aria-label={`Delete ${s.title}`} title="Delete"><Trash2 size={15} /></button>
                    </header>
                    {s.notes && <p className="ws-clamp">{s.notes}</p>}
                    <CodeBlock code={s.code} language={s.language} label={`Code of ${s.title}`} />
                    {s.tags?.length > 0 && <TagCell tags={s.tags} max={4} />}
                  </li>
                ))}
              </ul>
              <Pagination page={list.page} pages={list.pages} total={list.all.length} pageSize={list.pageSize} onPage={list.setPage} sizes={list.sizes} onSize={list.setPageSize} />
            </>
          )}
        </div>
      </div>
      {form && <SnippetForm key={form.id || 'new'} snippet={form === 'new' ? null : form} onClose={() => setForm(null)} onSaved={(s) => { put(s); setForm(null); }} onDelete={() => remove(form)} />}
    </div>
  );
}
