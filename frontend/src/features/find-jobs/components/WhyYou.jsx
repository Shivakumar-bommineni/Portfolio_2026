import { useEffect, useState } from 'react';
import { portfolioAPI } from '@/services/api';
import { withLatestContent } from '@/features/portfolio/config/contentUpdate';
import { DEFAULT_CONFIG } from '@/features/portfolio/config/defaultPortfolio';
import { skillsUsed } from '../utils/tailor';

/** What the job asks that the owner has, what it does not show, and which portfolio projects prove it. */
export default function WhyYou({ job }) {
  const [projects, setProjects] = useState([]);
  useEffect(() => {
    let live = true;
    const show = (saved) => live && setProjects(withLatestContent(saved)?.projects || DEFAULT_CONFIG.projects);
    portfolioAPI.get().then((res) => show(res.data.config)).catch(() => show(null));
    return () => { live = false; };
  }, []);

  const proof = projects.filter(Boolean)
    .map((p) => ({ title: p.title, used: skillsUsed([p.tags, p.points, p.desc], job.matched) }))
    .filter((p) => p.used.length).sort((a, b) => b.used.length - a.used.length).slice(0, 3);
  return (
    <>
      <h3>Why this job</h3>
      <p className="fj-source">You have {job.matched.length} of the {job.asked.length} skills it names ({job.percent}%).</p>
      {proof.length > 0 && (
        <>
          <p className="fj-source">Projects to talk about:</p>
          <ul className="fj-asks">{proof.map((p) => <li key={p.title}><b>{p.title}</b>: {p.used.join(', ')}</li>)}</ul>
        </>
      )}
      {job.missing.length > 0 && <p className="fj-source">Not on your resume or portfolio: <b>{job.missing.join(', ')}</b>. Do not claim these unless you have used them.</p>}
    </>
  );
}
