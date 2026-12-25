import week1 from './week1.md?raw';
import week2 from './week2.md?raw';
import week3 from './week3.md?raw';
import week4 from './week4.md?raw';
import week5 from './week5.md?raw';
import week6 from './week6.md?raw';
import { parseTopics } from '../utils/parseTopics';

export const WEEKS = [
  { title: 'JavaScript', topics: parseTopics(week1) },
  { title: 'TypeScript and React', topics: parseTopics(week2) },
  { title: 'Next.js and CSS', topics: parseTopics(week3) },
  { title: 'Node.js, APIs and security', topics: parseTopics(week4) },
  { title: 'SQL and MongoDB', topics: parseTopics(week5) },
  { title: 'System design and interviews', topics: parseTopics(week6) },
];

export const TOPICS = WEEKS.flatMap((w) => w.topics);
export const SKILLS = [...new Set(TOPICS.map((t) => t.skill))];
/** Every built-in question, with its topic: { key, question, answer, skill, topic, order } */
export const QUESTIONS = TOPICS.flatMap((t) => t.questions.map((q) => ({ ...q, skill: t.skill, topic: t.title, slug: t.slug })))
  .map((q, order) => ({ ...q, order }));
