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
export const roleName = (key) => ROLES.find((r) => r[0] === key)?.[1] || 'Software';
export const askedText = (job) => (job.min_years === null ? 'Not stated' : `${job.min_years}+ years`);

export const verdictOf = (job) => {
  if (job.fits) return { label: 'Fits you', tone: '#10b981' };
  if (job.stretch) return { label: 'Worth a try', tone: '#f59e0b' };
  if (job.senior || job.min_years > 2) return { label: 'Asks more', tone: '#64748b' };
  return { label: 'Other skills', tone: '#64748b' };
};
