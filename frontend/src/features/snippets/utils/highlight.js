/** The languages, with the same names as in the backend (snippetController.js). */
export const LANGUAGES = [
  ['javascript', 'JavaScript'], ['typescript', 'TypeScript'], ['jsx', 'JSX / TSX'], ['sql', 'SQL'], ['html', 'HTML'],
  ['css', 'CSS'], ['json', 'JSON'], ['bash', 'Terminal'], ['text', 'Plain text'],
];
export const languageName = (key) => LANGUAGES.find(([k]) => k === key)?.[1] || 'Plain text';

const STRING = String.raw`"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'`;
const NUMBER = String.raw`\b(?:0x[\da-f]+|\d[\d_]*(?:\.\d+)?)\b`;
const words = (list) => String.raw`\b(?:${list.trim().split(/\s+/).join('|')})\b`;
const JS_WORDS = words(`async await break case catch class const continue default delete do else export extends finally for from function if import in instanceof
  let new null of return static super switch this throw true false try typeof undefined var void while yield`);
const TS_WORDS = words('interface type enum implements private public protected readonly namespace declare abstract as keyof infer never unknown any string number boolean');
const SQL_WORDS = words(`select from where and or not in is null insert into values update set delete create table alter add drop index unique primary key foreign references
  join left right inner outer full cross on group by order having limit offset union all distinct as case when then else end exists between like ilike asc desc
  begin commit rollback with returning default cascade constraint true false view if using count sum avg min max coalesce`);
const SHELL_WORDS = words('if then else elif fi for in do done while case esac function return export local cd echo sudo npm npx node git docker curl');

const js = (more = '') => [
  ['comment', String.raw`\/\/[^\n]*|\/\*[\s\S]*?(?:\*\/|$)`],
  ['string', `${STRING}|${'`(?:\\\\.|[^`\\\\])*`'}`],
  ['word', more ? `${JS_WORDS}|${more}` : JS_WORDS],
  ['number', NUMBER],
  ['name', String.raw`\b[A-Za-z_$][\w$]*(?=\s*\()`],
];
const RULES = {
  javascript: js(),
  typescript: js(TS_WORDS),
  jsx: [...js(TS_WORDS).slice(0, 2), ['tag', String.raw`<\/?[A-Za-z][\w.]*|\/>`], ...js(TS_WORDS).slice(2)],
  sql: [['comment', String.raw`--[^\n]*|\/\*[\s\S]*?(?:\*\/|$)`], ['string', `'(?:''|[^'])*'`], ['word', SQL_WORDS], ['number', NUMBER], ['name', String.raw`\b[a-z_]\w*(?=\()|\$\d+`]],
  html: [['comment', String.raw`<!--[\s\S]*?(?:-->|$)`], ['tag', String.raw`<!?\/?[A-Za-z][\w-]*|\/?>`], ['string', STRING], ['name', String.raw`\b[\w-]+(?==)`]],
  css: [['comment', String.raw`\/\*[\s\S]*?(?:\*\/|$)`], ['string', STRING], ['word', String.raw`@[\w-]+|!important`], ['name', String.raw`[\w-]+(?=\s*:\s)`], ['number', String.raw`#[\da-f]{3,8}\b|-?\d*\.?\d+(?:[a-z%]+)?\b`]],
  json: [['name', String.raw`"(?:\\.|[^"\\\n])*"(?=\s*:)`], ['string', STRING], ['word', words('true false null')], ['number', NUMBER]],
  bash: [['comment', String.raw`(?<=^|\s)#[^\n]*`], ['string', STRING], ['word', SHELL_WORDS], ['name', String.raw`\$\{?\w+\}?|(?<=\s)--?[\w-]+`], ['number', NUMBER]],
};
const TESTS = Object.fromEntries(Object.entries(RULES).map(([lang, rules]) => [
  lang, new RegExp(rules.map(([kind, source]) => `(?<${kind}>${source})`).join('|'), lang === 'sql' || lang === 'css' ? 'gim' : 'gm'),
]));

/** Splits code into [{ kind, text }]. All the text comes back unchanged, and it is shown as text, never as HTML. */
export const tokenize = (code, language) => {
  const test = TESTS[language];
  if (!test) return [{ kind: '', text: code }];
  const out = [];
  let at = 0;
  for (const m of code.matchAll(test)) {
    if (!m[0]) continue;
    if (m.index > at) out.push({ kind: '', text: code.slice(at, m.index) });
    out.push({ kind: Object.keys(m.groups).find((k) => m.groups[k] !== undefined), text: m[0] });
    at = m.index + m[0].length;
  }
  if (at < code.length) out.push({ kind: '', text: code.slice(at) });
  return out;
};
