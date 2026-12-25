const { BadValue, ownedList, text, choice, tags } = require('../utils/ownedList');

// The same names as in the frontend (features/snippets/utils/highlight.js)
const LANGUAGES = ['javascript', 'typescript', 'jsx', 'sql', 'html', 'css', 'json', 'bash', 'text'];

const MAX_CODE = 50000;

/** Like text(), but the spaces at the start of the first line stay. */
const readCode = (value) => {
  const code = typeof value === 'string' ? value.replace(/\r\n/g, '\n').replace(/^(?:[ \t]*\n)+/, '').trimEnd() : '';
  if (!code) throw new BadValue('Code is required.');
  if (code.length > MAX_CODE) throw new BadValue(`Code is too long (${MAX_CODE} characters at most).`);
  return code;
};

module.exports = ownedList({
  table: 'snippets',
  one: 'snippet',
  many: 'snippets',
  order: 'updated_at DESC',
  fields: {
    title: text('Title', 200, { required: true }),
    language: choice('Language', LANGUAGES),
    code: { read: readCode },
    notes: text('Notes', 5000),
    tags: tags(),
  },
});
