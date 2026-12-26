/** The same search on the big job sites. They give no list to other programs, so they open in their own page. */
export const siteSearches = (role, city, years) => {
  const q = encodeURIComponent(role);
  const slug = (text) => text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const place = encodeURIComponent(city);
  return [
    ['LinkedIn', `https://www.linkedin.com/jobs/search/?keywords=${q}&location=${place}&f_E=2%2C3`],
    ['Naukri', `https://www.naukri.com/${slug(role)}-jobs-in-${slug(city)}?experience=${Math.floor(years)}`],
    ['Indeed', `https://in.indeed.com/jobs?q=${q}&l=${place}`],
    ['Google', `https://www.google.com/about/careers/applications/jobs/results?q=${q}&location=${place}`],
    ['Microsoft', `https://apply.careers.microsoft.com/careers?query=${q}&location=${place}`],
  ];
};

export const ROLES = [['frontend', 'Frontend'], ['backend', 'Backend'], ['fullstack', 'Full stack'], ['software', 'Software']];
export const MODES = {
  remote: { label: 'Remote', short: 'Remote', tone: '#10b981' },
  hybrid: { label: 'Hybrid', short: 'Hybrid', tone: '#8b5cf6' },
  office: { label: 'Office location', short: 'Office', tone: '#3b82f6' },
};

export const REGIONS = {
  india: { label: 'India', warn: '' },
  remote: { label: 'Remote, open anywhere', warn: '' },
  remote_limited: { label: 'Remote, country limited', warn: 'Remote, but it may be only for people in certain countries. Read the job page before applying.' },
  abroad: { label: 'Other countries', warn: 'This job is outside India. You would need permission to work there, or the company must sponsor it.' },
};

const SOURCES = { greenhouse: 'Greenhouse', lever: 'Lever', ashby: 'Ashby', smartrecruiters: 'SmartRecruiters' };
/** Where the opening was read from. */
export const sourceName = (job) => (job.source === 'himalayas' ? 'Himalayas (remote job search)' : `${job.company ? `${job.company}'s careers list on ` : ''}${SOURCES[job.source] || job.source}`);

export const roleName = (key) => ROLES.find((r) => r[0] === key)?.[1] || 'Software';
export const askedText = (job) => (job.min_years === null ? 'Not stated' : `${job.min_years}+ years`);

export const verdictOf = (job) => {
  if (job.fits) return { label: 'Fits you', tone: '#10b981' };
  if (job.stretch) return { label: 'Worth a try', tone: '#f59e0b' };
  if (job.region === 'abroad' || job.region === 'remote_limited') return { label: 'Outside India', tone: '#64748b' };
  if (job.senior || job.min_years > 2) return { label: 'Asks more', tone: '#64748b' };
  return { label: 'Other skills', tone: '#64748b' };
};
