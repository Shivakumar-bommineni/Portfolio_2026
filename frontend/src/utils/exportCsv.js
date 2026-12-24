// A leading = + - @ would run as a formula in Excel, so such text gets a quote in front.
const cell = (value) => {
  const text = Array.isArray(value) ? value.join('; ') : String(value ?? '');
  const safe = typeof value !== 'number' && /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
  return `"${safe.replace(/"/g, '""')}"`;
};

/** Downloads rows as a file Excel can open. columns: [['Title', (row) => row.title], …] */
export default function exportCsv(name, rows, columns) {
  const lines = [columns.map(([head]) => cell(head)), ...rows.map((row) => columns.map(([, get]) => cell(get(row))))];
  const url = URL.createObjectURL(new Blob(['\ufeff', lines.map((l) => l.join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' }));
  const link = Object.assign(document.createElement('a'), { href: url, download: `${name}-${new Date().toLocaleDateString('en-CA')}.csv` });
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
