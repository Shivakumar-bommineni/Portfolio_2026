import { HelpCircle } from 'lucide-react';
import ListToolbar from '@/components/ui/ListToolbar';
import NoResults from '@/components/ui/NoResults';
import Pagination from '@/components/ui/Pagination';
import useListView, { sortByText } from '@/hooks/useListView';
import QuestionCard from './QuestionCard';

/** All questions, the built-in ones and those from Interview Prep, with search and filters. */
export default function QuestionList({ questions, prep, today, saving, onRate }) {
  const reviews = Object.fromEntries(prep.reviews.map((r) => [r.question_key, r]));
  const items = Object.values(questions);
  const rows = items.map((q) => ({ ...q, rating: reviews[q.key]?.rating || 'new', due: reviews[q.key]?.due_on || '9999' }));
  const weak = { hard: 0, okay: 1, new: 2, easy: 3 };
  const list = useListView(rows, {
    text: (q) => `${q.question} ${q.answer} ${q.topic}`,
    filters: {
      skill: (q, v) => q.skill === v,
      status: (q, v) => (v === 'due' ? q.due <= today : q.rating === v),
      from: (q, v) => (v === 'own') === q.key.startsWith('own:'),
    },
    sorts: [
      { key: 'plan', label: 'Order of the plan', compare: (a, b) => a.order - b.order },
      { key: 'due', label: 'Due first', compare: (a, b) => a.due.localeCompare(b.due) || a.order - b.order },
      { key: 'weak', label: 'Hardest first', compare: (a, b) => weak[a.rating] - weak[b.rating] || a.order - b.order },
      sortByText('question'),
    ],
  });
  const skills = [...new Set(items.map((q) => q.skill))];
  return (
    <>
      <ListToolbar list={list} placeholder="Search questions" noun="question" filters={[
        ['skill', 'Skill', 'All skills', skills.map((s) => [s, s])],
        ['status', 'Progress', 'Any progress', [['due', 'Due for revision'], ['new', 'Not answered yet'], ['hard', 'Hard'], ['okay', 'Okay'], ['easy', 'Easy']]],
        ['from', 'From', 'Built-in and mine', [['plan', 'Built-in'], ['own', 'My questions']]],
      ]} />
      {list.all.length === 0 ? <NoResults icon={HelpCircle} list={list} title="No questions" text="Nothing to show here yet." /> : (
        <>
          <div className="prep-qs">{list.rows.map((q) => <QuestionCard key={q.key} item={q} review={reviews[q.key]} today={today} saving={saving.has(q.key)} onRate={onRate} />)}</div>
          <Pagination page={list.page} pages={list.pages} total={list.all.length} pageSize={list.pageSize} onPage={list.setPage} sizes={list.sizes} onSize={list.setPageSize} />
        </>
      )}
    </>
  );
}
