export const isEmail = (text) => /^[^\s@,;?&]+@[^\s@,;?&]+\.[^\s@,;?&]+$/.test(text.trim());

/** Opens the person's own mail app with the message written. A mail link cannot attach a file. */
export const applicationMail = ({ to, role, company, profile, answers }) => {
  const d = profile.details;
  const body = [
    'Hello,',
    `I would like to apply for the ${role} position${company ? ` at ${company}` : ''}. My resume is attached.`,
    [`Experience: ${profile.years} years`, `Skills: ${profile.skills.join(', ')}`, answers.notice && `Notice period: ${answers.notice}`].filter(Boolean).join('\n'),
    ['Regards,', d.name, d.phone, d.email, d.linkedin, d.website || d.github].filter(Boolean).join('\n'),
  ].join('\n\n');
  return `mailto:${encodeURIComponent(to.trim()).replace('%40', '@')}?subject=${encodeURIComponent(`Application for ${role} - ${d.name}`)}&body=${encodeURIComponent(body)}`;
};
