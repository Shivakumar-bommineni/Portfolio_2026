import { useState } from 'react';
import { Download, Eye, Percent, Users } from 'lucide-react';
import BarList from '@/components/charts/BarList';
import ColumnChart from '@/components/charts/ColumnChart';
import LoadError from '@/components/feedback/LoadError';
import ListSkeleton from '@/components/ui/ListSkeleton';
import StatTile from '@/components/ui/StatTile';
import DashCard, { CardEmpty } from '@/features/dashboard/components/DashCard';
import useLoader from '@/hooks/useLoader';
import DashSidebar from '@/layouts/sidebar/DashSidebar';
import DashTopbar from '@/layouts/topbar/DashTopbar';
import { siteAPI } from '@/services/api';
import { dayText } from '@/utils/taskDates';
import SiteStatus from './components/SiteStatus';
import './InsightsPage.css';

const PERIODS = [[7, '7 days'], [30, '30 days'], [90, '90 days']];
const short = (key) => dayText(key, { day: 'numeric', month: 'short' });
const total = (days, key) => days.reduce((sum, d) => sum + d[key], 0);

/** One column per day, or per week for 90 days. */
const columns = (days) => {
  const step = days.length > 31 ? 7 : 1;
  const groups = [];
  for (let end = days.length; end > 0; end -= step) groups.unshift(days.slice(Math.max(0, end - step), end));
  const gap = Math.ceil(groups.length / 7);
  return groups.map((g, i) => ({
    key: g[0].day, label: (groups.length - 1 - i) % gap ? '' : short(g.at(-1).day), title: g.length > 1 ? `${short(g[0].day)} – ${short(g.at(-1).day)}` : short(g[0].day),
    value: total(g, 'people'), details: `${total(g, 'views')} views, ${total(g, 'resumes')} resume downloads`,
  }));
};

export default function InsightsPage() {
  const [days, setDays] = useState(30);
  const [data, setData] = useState(null);
  const { loading, error, reload } = useLoader(() => siteAPI.visits(days), (res) => setData(res.data), [days]);

  const people = data ? total(data.days, 'people') : 0;
  const resumes = data ? total(data.days, 'resumes') : 0;
  const unknown = !data;
  const bars = (rows) => { const all = rows.reduce((sum, r) => sum + r.people, 0); return rows.map((r) => ({ key: r.name, label: r.name, value: r.people, max: rows[0].people, text: `${r.people} (${Math.round((r.people / all) * 100)}%)` })); };

  return (
    <div className="dash-layout">
      <DashSidebar active="insights" />
      <div className="dash-main">
        <DashTopbar title="Visitors & Status" subtitle="Who finds your portfolio, and whether it is running" />
        <div className="dash-content">
          {error ? <LoadError error={error} onRetry={reload} what="your visitor numbers" /> : (
            <>
              <div className="ws-seg ins-seg" role="group" aria-label="Period">
                {PERIODS.map(([n, label]) => <button key={n} type="button" aria-pressed={days === n} onClick={() => setDays(n)}>{label}</button>)}
              </div>
              <div className="ws-stats">
                <StatTile unknown={unknown} icon={Users} color="#3b82f6" num={people} label="Visitors" />
                <StatTile unknown={unknown} icon={Eye} color="#8b5cf6" num={data ? total(data.days, 'views') : 0} label="Views" />
                <StatTile unknown={unknown} icon={Download} color="#10b981" num={resumes} label="Resume downloads" />
                <StatTile unknown={unknown} icon={Percent} color="#f59e0b" num={people ? Math.min(100, Math.round((resumes / people) * 100)) : 0} suffix="%" label="Downloads per visitor" />
              </div>
              {!data ? <ListSkeleton rows={4} label="Loading visitor numbers" /> : (
                <div className={`ins-grid${loading ? ' is-loading' : ''}`}>
                  <DashCard title="Visitors" note={data.ever.since ? `Counted since ${dayText(data.ever.since)}` : 'Counting starts with the next visitor'}>
                    <ColumnChart key={days} data={columns(data.days)} label="Visitors" unit="visitors" />
                  </DashCard>
                  <DashCard title="Where they come from">
                    {data.sources.length ? <BarList rows={bars(data.sources)} /> : <CardEmpty>No visitors in this period.</CardEmpty>}
                  </DashCard>
                  <DashCard title="Device">
                    {data.devices.length ? <BarList rows={bars(data.devices)} /> : <CardEmpty>No visitors in this period.</CardEmpty>}
                  </DashCard>
                </div>
              )}
              <p className="ins-note">Your own visits are not counted in a browser where you signed in. Share your link with <code>?from=linkedin</code> or <code>?from=naukri</code> at the end to see which post brought people.</p>
            </>
          )}
          <SiteStatus />
        </div>
      </div>
    </div>
  );
}
