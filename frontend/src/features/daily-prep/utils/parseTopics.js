/** Reads the content files. The format is explained in content/README.md. */
export function parseTopics(raw) {
  const topics = [];
  let topic = null;
  let put = null; // adds a line to the part being read
  let inCode = false;
  const parts = (line) => line.slice(2).split(' | ').map((s) => s.trim());

  raw.split(/\r?\n/).forEach((line) => {
    if (line.startsWith('```')) inCode = !inCode;
    const mark = inCode ? '' : line.slice(0, 2);
    if (mark === '# ') {
      const [slug, skill, title] = parts(line);
      topic = { slug, skill, title, note: '', questions: [], problem: null, speaking: '' };
      topics.push(topic);
      put = (own => (l) => { own.note += `${l}\n`; })(topic);
    } else if (mark === '? ') {
      const q = { key: `${topic.slug}:${topic.questions.length + 1}`, question: line.slice(2).trim(), answer: '' };
      topic.questions.push(q);
      put = (l) => { q.answer += `${l}\n`; };
    } else if (mark === '! ') {
      const [title, level] = parts(line);
      const problem = { title, level, text: '' };
      topic.problem = problem;
      put = (l) => { problem.text += `${l}\n`; };
    } else if (mark === '> ') topic.speaking = line.slice(2).trim();
    else put?.(line);
  });
  topics.forEach((t) => {
    t.note = t.note.trim();
    t.problem.text = t.problem.text.trim();
    t.questions.forEach((q) => { q.answer = q.answer.trim(); });
  });
  return topics;
}
