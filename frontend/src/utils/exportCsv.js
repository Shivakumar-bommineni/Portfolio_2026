import saveFile, { fileDate } from './saveFile';

// A leading = + - @ would run as a formula in Excel, so such text gets a quote in front.
const cell = (value) => {
  const text = Array.isArray(value) ? value.join('; ') : String(value ?? '');
  const safe = typeof value !== 'number' && /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
  return `"${safe.replace(/"/g, '""')}"`;
};

/** Downloads rows as a file Excel can open. columns: [['Title', (row) => row.title], …] */
export default function exportCsv(name, rows, columns) {
  const lines = [columns.map(([head]) => cell(head)), ...rows.map((row) => columns.map(([, get]) => cell(get(row))))];
  saveFile(`${name}-${fileDate()}.csv`, ['\ufeff', lines.map((l) => l.join(',')).join('\r\n')], 'text/csv;charset=utf-8');
}
