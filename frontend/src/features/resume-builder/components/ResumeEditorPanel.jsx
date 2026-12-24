import React, { useState } from 'react';
import { FLabel, FInput, FAutoText, G2 } from './FormControls';
import { PlusIcon, TrashIcon } from './ResumeIcons';

/* ── small building blocks ─────────────────────────────────────────── */
const iconBtn = {
  border: '1px solid var(--border)', background: 'var(--surface)', color: 'var(--text-sec)',
  borderRadius: 6, width: 26, height: 26, cursor: 'pointer', display: 'inline-grid', placeItems: 'center',
  fontSize: '.72rem', fontWeight: 800, flexShrink: 0,
};
const dangerBtn = { ...iconBtn, color: 'var(--error)' };
const linkBtn = {
  border: 'none', background: 'none', color: 'var(--primary)', cursor: 'pointer',
  fontSize: '.74rem', fontWeight: 800, padding: '.15rem .25rem', fontFamily: 'inherit',
};

function Section({ icon, title, count, defaultOpen = false, action, children }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div style={{ border: '1px solid var(--border)', borderRadius: 12, background: 'var(--surface)', marginBottom: '.75rem', overflow: 'hidden' }}>
      <div
        style={{ display: 'flex', alignItems: 'center', gap: '.6rem', padding: '.7rem .9rem', cursor: 'pointer', background: open ? 'var(--grad-soft)' : 'transparent' }}
        onClick={() => setOpen((o) => !o)}
      >
        <span aria-hidden="true">{icon}</span>
        <span style={{ fontWeight: 800, fontSize: '.86rem', flex: 1 }}>{title}</span>
        {count != null && (
          <span style={{ fontSize: '.68rem', fontWeight: 800, color: 'var(--primary)', background: 'var(--primary-lt)', borderRadius: 999, padding: '.1rem .5rem' }}>{count}</span>
        )}
        {action && <span onClick={(e) => e.stopPropagation()}>{action}</span>}
        <span style={{ color: 'var(--text-muted)', transform: open ? 'rotate(90deg)' : 'none', transition: 'transform .2s' }}>▸</span>
      </div>
      {open && <div style={{ padding: '.9rem', borderTop: '1px solid var(--border)' }}>{children}</div>}
    </div>
  );
}

const AddBtn = ({ onClick, children }) => (
  <button className="btn btn-outline btn-sm" onClick={onClick} style={{ padding: '.25rem .6rem', fontSize: '.74rem' }}>
    <PlusIcon /> {children}
  </button>
);

/** Editable list of text lines (bullets) with move / delete controls. */
function BulletList({ items, onChange, placeholder = 'Bullet…' }) {
  const set = (i, v) => onChange(items.map((b, k) => (k === i ? v : b)));
  const move = (i, d) => {
    const j = i + d;
    if (j < 0 || j >= items.length) return;
    const n = [...items];
    [n[i], n[j]] = [n[j], n[i]];
    onChange(n);
  };
  return (
    <div>
      {items.map((b, i) => (
        <div key={i} style={{ display: 'flex', gap: '.35rem', marginBottom: '.4rem', alignItems: 'flex-start' }}>
          <span style={{ color: 'var(--text-muted)', marginTop: '.45rem', fontSize: '.8rem' }}>•</span>
          <FAutoText value={b} onChange={(e) => set(i, e.target.value)} placeholder={placeholder} />
          <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
            <button style={iconBtn} title="Move up" onClick={() => move(i, -1)} aria-label="Move bullet up">↑</button>
            <button style={iconBtn} title="Move down" onClick={() => move(i, 1)} aria-label="Move bullet down">↓</button>
          </div>
          <button style={dangerBtn} title="Delete bullet" aria-label="Delete bullet" onClick={() => onChange(items.filter((_, k) => k !== i))}>
            <TrashIcon />
          </button>
        </div>
      ))}
      <button style={linkBtn} onClick={() => onChange([...items, ''])}>+ Add bullet</button>
    </div>
  );
}

const card = { background: 'var(--bg-alt)', border: '1px solid var(--border)', borderRadius: 10, padding: '.8rem', marginBottom: '.7rem' };
const cardHead = (label, onDelete, extra) => (
  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '.55rem', gap: '.5rem' }}>
    <span style={{ fontWeight: 800, fontSize: '.78rem' }}>{label}</span>
    <span style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
      {extra}
      <button style={dangerBtn} onClick={onDelete} title="Remove" aria-label={`Remove ${label}`}><TrashIcon /></button>
    </span>
  </div>
);

/* ── panel ─────────────────────────────────────────────────────────── */
export default function ResumeEditorPanel({ resume, setResume }) {
  // Immutable-update helper: clone, mutate the clone, store.
  const update = (fn) =>
    setResume((r) => {
      const n = structuredClone(r);
      fn(n);
      return n;
    });
  const field = (section, key) => (e) => update((n) => { n[section][key] = e.target.value; });
  const swap = (list, i, d) => {
    const j = i + d;
    if (j < 0 || j >= list.length) return;
    [list[i], list[j]] = [list[j], list[i]];
  };

  const H = resume.header;

  return (
    <div style={{ padding: '1rem' }}>
      <Section icon="👤" title="Header & Contact" defaultOpen>
        <G2>
          <div><FLabel>Full Name</FLabel><FInput value={H.name} onChange={field('header', 'name')} placeholder="Your Name" /></div>
          <div><FLabel>Job Title</FLabel><FInput value={H.title} onChange={field('header', 'title')} placeholder="Full Stack Developer" /></div>
          <div><FLabel>Email</FLabel><FInput value={H.email} onChange={field('header', 'email')} placeholder="you@example.com" /></div>
          <div><FLabel>Phone</FLabel><FInput value={H.phone} onChange={field('header', 'phone')} placeholder="+91 …" /></div>
          <div style={{ gridColumn: 'span 2' }}><FLabel>Location</FLabel><FInput value={H.location} onChange={field('header', 'location')} placeholder="Hyderabad, India (Open to relocation)" /></div>
          <div style={{ gridColumn: 'span 2' }}><FLabel>LinkedIn</FLabel><FInput value={H.linkedin} onChange={field('header', 'linkedin')} placeholder="linkedin.com/in/…" /></div>
          <div><FLabel>GitHub</FLabel><FInput value={H.github} onChange={field('header', 'github')} placeholder="github.com/…" /></div>
          <div><FLabel>Website</FLabel><FInput value={H.website} onChange={field('header', 'website')} placeholder="https://…" /></div>
        </G2>
      </Section>

      <Section icon="📝" title="Professional Summary" defaultOpen>
        <FAutoText minRows={5} value={resume.summary} onChange={(e) => update((n) => { n.summary = e.target.value; })} placeholder="Brief summary of your expertise…" />
        <div style={{ fontSize: '.7rem', color: 'var(--text-muted)', marginTop: '.3rem' }}>{resume.summary.length} characters</div>
      </Section>

      <Section
        icon="🛠️" title="Technical Skills" count={resume.skills.length}
        action={<AddBtn onClick={() => update((n) => { n.skills.push({ label: '', value: '' }); })}>Add</AddBtn>}
      >
        {resume.skills.map((s, i) => (
          <div key={i} style={{ ...card, padding: '.6rem' }}>
            <div style={{ display: 'flex', gap: '.4rem', marginBottom: '.4rem' }}>
              <FInput value={s.label} onChange={(e) => update((n) => { n.skills[i].label = e.target.value; })} placeholder="Category (e.g. Backend)" />
              <button style={iconBtn} aria-label="Move skill row up" onClick={() => update((n) => swap(n.skills, i, -1))}>↑</button>
              <button style={iconBtn} aria-label="Move skill row down" onClick={() => update((n) => swap(n.skills, i, 1))}>↓</button>
              <button style={dangerBtn} aria-label="Delete skill row" onClick={() => update((n) => { n.skills.splice(i, 1); })}><TrashIcon /></button>
            </div>
            <FAutoText value={s.value} onChange={(e) => update((n) => { n.skills[i].value = e.target.value; })} placeholder="Comma-separated skills" minRows={1} />
          </div>
        ))}
      </Section>

      <Section
        icon="💼" title="Professional Experience" count={resume.experience.length} defaultOpen
        action={<AddBtn onClick={() => update((n) => { n.experience.push({ role: '', company: '', location: '', startDate: '', endDate: '', bullets: [], projects: [] }); })}>Role</AddBtn>}
      >
        {resume.experience.map((exp, i) => (
          <div key={i} style={card}>
            {cardHead(`Role #${i + 1}${exp.company ? ` · ${exp.company}` : ''}`, () => update((n) => { n.experience.splice(i, 1); }), (
              <>
                <button style={iconBtn} aria-label="Move role up" onClick={() => update((n) => swap(n.experience, i, -1))}>↑</button>
                <button style={iconBtn} aria-label="Move role down" onClick={() => update((n) => swap(n.experience, i, 1))}>↓</button>
              </>
            ))}
            <G2>
              <div><FLabel>Role</FLabel><FInput value={exp.role} onChange={(e) => update((n) => { n.experience[i].role = e.target.value; })} placeholder="Full Stack Developer" /></div>
              <div><FLabel>Company</FLabel><FInput value={exp.company} onChange={(e) => update((n) => { n.experience[i].company = e.target.value; })} placeholder="Company" /></div>
              <div><FLabel>Start</FLabel><FInput value={exp.startDate} onChange={(e) => update((n) => { n.experience[i].startDate = e.target.value; })} placeholder="APR 2025" /></div>
              <div><FLabel>End</FLabel><FInput value={exp.endDate} onChange={(e) => update((n) => { n.experience[i].endDate = e.target.value; })} placeholder="Present" /></div>
              <div style={{ gridColumn: 'span 2' }}><FLabel>Location (optional)</FLabel><FInput value={exp.location} onChange={(e) => update((n) => { n.experience[i].location = e.target.value; })} placeholder="Hyderabad" /></div>
            </G2>

            <FLabel>Role bullets</FLabel>
            <BulletList items={exp.bullets} onChange={(b) => update((n) => { n.experience[i].bullets = b; })} placeholder="What you did, with impact…" />

            <div style={{ marginTop: '.8rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <FLabel>Projects under this role</FLabel>
              <button style={linkBtn} onClick={() => update((n) => { n.experience[i].projects.push({ title: '', intro: '', bullets: [] }); })}>+ Add project</button>
            </div>
            {exp.projects.map((p, j) => (
              <div key={j} style={{ ...card, background: 'var(--surface)', marginBottom: '.55rem' }}>
                {cardHead(`Project ${j + 1}`, () => update((n) => { n.experience[i].projects.splice(j, 1); }))}
                <div style={{ marginBottom: '.5rem' }}>
                  <FLabel>Project title</FLabel>
                  <FAutoText minRows={1} value={p.title} onChange={(e) => update((n) => { n.experience[i].projects[j].title = e.target.value; })} placeholder="Internal Project: …" />
                </div>
                <div style={{ marginBottom: '.5rem' }}>
                  <FLabel>Intro / tech line (optional)</FLabel>
                  <FAutoText minRows={1} value={p.intro} onChange={(e) => update((n) => { n.experience[i].projects[j].intro = e.target.value; })} placeholder="Built with React, Node.js…" />
                </div>
                <FLabel>Bullets</FLabel>
                <BulletList items={p.bullets} onChange={(b) => update((n) => { n.experience[i].projects[j].bullets = b; })} />
              </div>
            ))}
          </div>
        ))}
      </Section>

      <Section
        icon="🎓" title="Education" count={resume.education.length}
        action={<AddBtn onClick={() => update((n) => { n.education.push({ degree: '', school: '', startDate: '', endDate: '', grade: '' }); })}>Add</AddBtn>}
      >
        {resume.education.map((edu, i) => (
          <div key={i} style={card}>
            {cardHead(`Degree #${i + 1}`, () => update((n) => { n.education.splice(i, 1); }))}
            <G2>
              <div style={{ gridColumn: 'span 2' }}><FLabel>Degree</FLabel><FInput value={edu.degree} onChange={(e) => update((n) => { n.education[i].degree = e.target.value; })} placeholder="Master of Computer Applications (MCA)" /></div>
              <div style={{ gridColumn: 'span 2' }}><FLabel>College / University</FLabel><FInput value={edu.school} onChange={(e) => update((n) => { n.education[i].school = e.target.value; })} placeholder="University, City" /></div>
              <div><FLabel>Start</FLabel><FInput value={edu.startDate} onChange={(e) => update((n) => { n.education[i].startDate = e.target.value; })} placeholder="2021" /></div>
              <div><FLabel>End</FLabel><FInput value={edu.endDate} onChange={(e) => update((n) => { n.education[i].endDate = e.target.value; })} placeholder="2023" /></div>
              <div style={{ gridColumn: 'span 2' }}><FLabel>Grade (shown after the college)</FLabel><FInput value={edu.grade} onChange={(e) => update((n) => { n.education[i].grade = e.target.value; })} placeholder="CGPA: 9.8" /></div>
            </G2>
          </div>
        ))}
      </Section>

      <Section
        icon="🏅" title="Certifications" count={resume.certifications.length}
        action={<AddBtn onClick={() => update((n) => { n.certifications.push(''); })}>Add</AddBtn>}
      >
        {resume.certifications.map((c, i) => (
          <div key={i} style={{ display: 'flex', gap: '.4rem', marginBottom: '.5rem' }}>
            <FInput value={c} onChange={(e) => update((n) => { n.certifications[i] = e.target.value; })} placeholder="Certification – Issuer" />
            <button style={dangerBtn} aria-label="Delete certification" onClick={() => update((n) => { n.certifications.splice(i, 1); })}><TrashIcon /></button>
          </div>
        ))}
      </Section>

      <Section
        icon="🚀" title="Extra Projects (optional)" count={resume.projects.length}
        action={<AddBtn onClick={() => update((n) => { n.projects.push({ name: '', desc: '', tech: '', link: '' }); })}>Add</AddBtn>}
      >
        {resume.projects.length === 0 && (
          <div style={{ fontSize: '.78rem', color: 'var(--text-muted)' }}>Not shown on the resume until you add one.</div>
        )}
        {resume.projects.map((p, i) => (
          <div key={i} style={card}>
            {cardHead(`Project #${i + 1}`, () => update((n) => { n.projects.splice(i, 1); }))}
            <G2>
              <div><FLabel>Name</FLabel><FInput value={p.name} onChange={(e) => update((n) => { n.projects[i].name = e.target.value; })} placeholder="Project title" /></div>
              <div><FLabel>Link</FLabel><FInput value={p.link} onChange={(e) => update((n) => { n.projects[i].link = e.target.value; })} placeholder="github.com/…" /></div>
            </G2>
            <div style={{ marginBottom: '.5rem' }}><FLabel>Tech</FLabel><FInput value={p.tech} onChange={(e) => update((n) => { n.projects[i].tech = e.target.value; })} placeholder="React, Node.js" /></div>
            <FLabel>Description</FLabel>
            <FAutoText value={p.desc} onChange={(e) => update((n) => { n.projects[i].desc = e.target.value; })} />
          </div>
        ))}
      </Section>
    </div>
  );
}
