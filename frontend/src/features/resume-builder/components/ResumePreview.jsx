import React from 'react';

/**
 * Resume sheet styles. Kept as one string so the on-screen preview and the print/PDF
 * document render identically. Mirrors the owner's Word resume: Calibri, centered header,
 * bold uppercase section titles with a rule, bold role line with right-aligned dates.
 */
export const RESUME_CSS = `
.rs-sheet{box-sizing:border-box;width:794px;min-height:1123px;padding:48px 48px 52px;background:#fff;color:#111;
  font-family:Calibri,Carlito,"Segoe UI",Arial,sans-serif;font-size:13.2px;line-height:1.42;text-align:left}
.rs-sheet *{box-sizing:border-box}
.rs-name{text-align:center;font-size:24px;font-weight:700;letter-spacing:.6px;text-transform:uppercase;line-height:1.15}
.rs-title{text-align:center;font-size:14px;margin-top:2px}
.rs-contact{text-align:center;font-size:12.5px;margin-top:2px}
.rs-contact a{color:inherit;text-decoration:none}
.rs-sep{margin:0 .45em;color:#555}
.rs-sec{margin-top:13px;font-size:14.5px;font-weight:700;text-transform:uppercase;letter-spacing:.3px;border-bottom:1.2px solid #111;padding-bottom:1px;margin-bottom:5px;break-after:avoid;page-break-after:avoid}
.rs-summary{text-align:justify;margin:0}
.rs-skill{margin:0 0 1.5px}.rs-skill b{font-weight:700}
.rs-row{display:flex;justify-content:space-between;align-items:baseline;gap:14px;break-after:avoid;page-break-after:avoid}
.rs-row .l{font-weight:700;font-size:13.8px}.rs-row .r{font-weight:700;white-space:nowrap;font-size:13px}
.rs-role{margin-top:7px}.rs-role:first-of-type{margin-top:2px}
.rs-ptitle{font-weight:700;margin-top:6px;break-after:avoid;page-break-after:avoid}
.rs-intro{margin:1px 0 0}
.rs-sheet ul{margin:2px 0 0;padding-left:20px}
.rs-sheet li{margin:0 0 1.5px;text-align:justify;break-inside:avoid;page-break-inside:avoid}
.rs-edu{margin-top:4px;break-inside:avoid;page-break-inside:avoid}
.rs-sub{margin:0}
.rs-proj{margin-top:4px;break-inside:avoid}
.rs-proj .n{font-weight:700}.rs-proj .t{font-style:italic;color:#333}
`;

const href = (v) => (/^(https?:|mailto:)/i.test(v) ? v : `https://${v}`);

export default function ResumePreview({ resume, previewRef }) {
  const H = resume.header || {};
  const line1 = [H.location, H.phone, H.email].filter(Boolean);
  const line2 = [H.linkedin, H.github, H.website].filter(Boolean);

  const Sep = () => <span className="rs-sep">|</span>;
  const links = (items) =>
    items.map((c, i) => (
      <React.Fragment key={i}>
        {i > 0 && <Sep />}
        <a href={href(c)}>{c}</a>
      </React.Fragment>
    ));

  const bulletList = (bullets) => {
    const items = (bullets || []).filter((b) => b && b.trim());
    return items.length ? (
      <ul>
        {items.map((b, i) => (
          <li key={i}>{b}</li>
        ))}
      </ul>
    ) : null;
  };

  const roles = (resume.experience || []).filter((e) => e.company || e.role);
  const edu = (resume.education || []).filter((e) => e.degree || e.school);
  const skills = (resume.skills || []).filter((s) => s.label || s.value);
  const certs = (resume.certifications || []).filter((c) => c && c.trim());
  const projects = (resume.projects || []).filter((p) => p.name);

  return (
    <div ref={previewRef} id="resume-preview" className="rs-sheet">
      <div className="rs-name">{H.name || 'Your Name'}</div>
      {H.title && <div className="rs-title">{H.title}</div>}
      {line1.length > 0 && (
        <div className="rs-contact">
          {line1.map((c, i) => (
            <React.Fragment key={i}>
              {i > 0 && <Sep />}
              {c === H.email ? <a href={`mailto:${c}`}>{c}</a> : c}
            </React.Fragment>
          ))}
        </div>
      )}
      {line2.length > 0 && <div className="rs-contact">{links(line2)}</div>}

      {resume.summary && (
        <>
          <div className="rs-sec">Professional Summary</div>
          <p className="rs-summary">{resume.summary}</p>
        </>
      )}

      {skills.length > 0 && (
        <>
          <div className="rs-sec">Technical Skills</div>
          {skills.map((s, i) => (
            <p className="rs-skill" key={i}>
              <b>{s.label}{s.label ? ': ' : ''}</b>
              {s.value}
            </p>
          ))}
        </>
      )}

      {roles.length > 0 && (
        <>
          <div className="rs-sec">Professional Experience</div>
          {roles.map((e, i) => {
            const left = [e.role, e.company, e.location].filter(Boolean).join(' | ');
            const dates = [e.startDate, e.endDate].filter(Boolean).join(' – ');
            return (
              <div className="rs-role" key={i}>
                <div className="rs-row">
                  <span className="l">{left}</span>
                  <span className="r">{dates}</span>
                </div>
                {bulletList(e.bullets)}
                {(e.projects || []).filter((p) => p.title || p.intro || (p.bullets || []).some(Boolean)).map((p, j) => (
                  <div key={j}>
                    {p.title && <div className="rs-ptitle">{p.title}</div>}
                    {p.intro && <p className="rs-intro">{p.intro}</p>}
                    {bulletList(p.bullets)}
                  </div>
                ))}
              </div>
            );
          })}
        </>
      )}

      {projects.length > 0 && (
        <>
          <div className="rs-sec">Projects</div>
          {projects.map((p, i) => (
            <div className="rs-proj" key={i}>
              <span className="n">{p.name}</span>
              {p.link && <> — <a href={href(p.link)} style={{ color: 'inherit' }}>{p.link}</a></>}
              {p.desc && <div>{p.desc}</div>}
              {p.tech && <div className="t">Tech: {p.tech}</div>}
            </div>
          ))}
        </>
      )}

      {edu.length > 0 && (
        <>
          <div className="rs-sec">Education</div>
          {edu.map((e, i) => (
            <div className="rs-edu" key={i}>
              <div className="rs-row">
                <span className="l">{e.degree}</span>
                <span className="r">{[e.startDate, e.endDate].filter(Boolean).join(' – ')}</span>
              </div>
              <p className="rs-sub">{[e.school, e.grade].filter(Boolean).join(' | ')}</p>
            </div>
          ))}
        </>
      )}

      {certs.length > 0 && (
        <>
          <div className="rs-sec">Certifications</div>
          {certs.map((c, i) => (
            <p className="rs-sub" key={i}>{c}</p>
          ))}
        </>
      )}
    </div>
  );
}
