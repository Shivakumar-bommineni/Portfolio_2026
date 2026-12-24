import { useMemo, useState } from 'react';
import ColumnChart from '@/components/charts/ColumnChart';
import DashCard from './DashCard';
import { RANGES, addedOverTime } from '../utils/dashboardData';

/** "Added over time": everything saved in the workspace per day, week or month; as a chart or a table. */
export default function AddedChart({ data }) {
  const [range, setRange] = useState('12w');
  const [table, setTable] = useState(false);
  const points = useMemo(() => addedOverTime(data, range), [data, range]);
  const total = points.reduce((sum, p) => sum + p.value, 0);
  return (
    <DashCard wide title="Added over time" note={`${total} new item${total === 1 ? '' : 's'} across your lists`}
      tools={(
        <div className="dsh-tools">
          <div className="ws-seg" role="group" aria-label="Period">
            {RANGES.map(([key, text]) => <button key={key} type="button" aria-pressed={range === key} onClick={() => setRange(key)}>{text}</button>)}
          </div>
          <button type="button" className="ws-text-btn" onClick={() => setTable(!table)} aria-pressed={table}>{table ? 'Chart' : 'Table'}</button>
        </div>
      )}>
      {table ? (
        <div className="log-table dsh-table">
          <table>
            <thead><tr><th>Period</th><th>Added</th><th>What</th></tr></thead>
            <tbody>{[...points].reverse().map((p) => <tr key={p.key}><td>{p.title}</td><td className="is-num">{p.value}</td><td>{p.details || '—'}</td></tr>)}</tbody>
          </table>
        </div>
      ) : <ColumnChart key={range} data={points} label="Items added over time" />}
    </DashCard>
  );
}
