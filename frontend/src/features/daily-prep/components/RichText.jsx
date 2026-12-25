import { Fragment } from 'react';

const inline = (text) => text.split(/(`[^`]+`|\*\*[^*]+\*\*)/).map((part, i) => {
  if (part.length > 2 && part.startsWith('`') && part.endsWith('`')) return <code key={i}>{part.slice(1, -1)}</code>;
  if (part.length > 4 && part.startsWith('**') && part.endsWith('**')) return <strong key={i}>{inline(part.slice(2, -2))}</strong>;
  return <Fragment key={i}>{part}</Fragment>;
});

const LIST = /^\s*(?:[-*]|\d+[.)])\s+/;

const toBlocks = (text) => {
  const blocks = [];
  let code = null;
  let last = null; // the block that the next line may still belong to
  String(text || '').split(/\r?\n/).forEach((line) => {
    if (line.trim().startsWith('```')) {
      if (code) code = null; else { code = { type: 'code', lines: [] }; blocks.push(code); }
      last = null;
    } else if (code) code.lines.push(line);
    else if (!line.trim()) last = null;
    else {
      const type = LIST.test(line) ? (/^\s*\d/.test(line) ? 'ol' : 'ul') : /^#{1,4}\s/.test(line) ? 'h' : 'p';
      if (last?.type !== type || type === 'h') { last = { type, lines: [] }; blocks.push(last); }
      last.lines.push(type === 'h' ? line.replace(/^#+\s/, '') : line.replace(LIST, ''));
    }
  });
  return blocks;
};

/** Shows notes and answers: **bold**, `code`, lists, headings and ``` code blocks. Everything else is plain text. */
export default function RichText({ text }) {
  return (
    <div className="prep-text">
      {toBlocks(text).map((b, i) => {
        if (b.type === 'code') return <pre key={i} tabIndex={0}><code>{b.lines.join('\n')}</code></pre>;
        if (b.type === 'h') return <h4 key={i}>{inline(b.lines[0])}</h4>;
        if (b.type === 'p') return <p key={i}>{b.lines.map((l, n) => <Fragment key={n}>{n > 0 && <br />}{inline(l)}</Fragment>)}</p>;
        const List = b.type;
        return <List key={i}>{b.lines.map((l, n) => <li key={n}>{inline(l)}</li>)}</List>;
      })}
    </div>
  );
}
