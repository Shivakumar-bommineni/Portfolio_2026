/**
 * Builds an A4 PDF (real, selectable text — ATS friendly) from a v2 resume object.
 * Layout mirrors the on-screen preview / Word resume. jsPDF is loaded on demand.
 */

const M = 36;            // page margin (pt)
const BODY = 9.6;        // body font size
const LH = 1.34;         // line-height factor
const HEAD = 10.8;

// jsPDF's built-in fonts are WinAnsi: keep common typography, drop anything else
const safe = (t) =>
  String(t ?? '')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\u2192/g, '->')
    .replace(/[^\x09\x0A\x0D\x20-\x7E\xA0-\xFF\u2013\u2014\u2022\u2026]/g, '');

const href = (v) => (/^(https?:|mailto:)/i.test(v) ? v : `https://${v}`);

export const resumeFileName = (resume) =>
  `${(resume?.header?.name || 'Resume').trim().replace(/[^A-Za-z0-9]+/g, '_')}_Resume.pdf`;

export async function buildResumePdf(resume) {
  const { jsPDF } = await import('jspdf');
  const doc = new jsPDF({ unit: 'pt', format: 'a4', compress: true });
  const PW = doc.internal.pageSize.getWidth();
  const PH = doc.internal.pageSize.getHeight();
  const W = PW - M * 2;
  let y = M;

  const H = resume.header || {};
  doc.setProperties({ title: `${H.name || 'Resume'} - Resume`, author: H.name || '', subject: H.title || '' });

  const font = (style = 'normal', size = BODY) => {
    doc.setFont('helvetica', style);
    doc.setFontSize(size);
  };
  const lh = (size = BODY) => size * LH;
  const ensure = (h) => {
    if (y + h > PH - M) {
      doc.addPage();
      y = M;
    }
  };
  const width = (t, style, size) => {
    font(style, size);
    return doc.getTextWidth(t);
  };

  /** Greedy word-wrap. `widths[i]` = available width for line i (last value repeats). */
  const wrap = (text, style, size, widths) => {
    font(style, size);
    const words = safe(text).split(/\s+/).filter(Boolean);
    const lines = [];
    let cur = '';
    const limit = () => (Array.isArray(widths) ? widths[Math.min(lines.length, widths.length - 1)] : widths);
    words.forEach((w) => {
      const test = cur ? `${cur} ${w}` : w;
      if (doc.getTextWidth(test) <= limit() || !cur) cur = test;
      else {
        lines.push(cur);
        cur = w;
      }
    });
    if (cur) lines.push(cur);
    return lines;
  };

  const paragraph = (text, { style = 'normal', size = BODY, x = M, w = W, gap = 0 } = {}) => {
    const lines = wrap(text, style, size, w);
    lines.forEach((ln) => {
      ensure(lh(size));
      font(style, size);
      doc.text(ln, x, y + size);
      y += lh(size);
    });
    y += gap;
  };

  const bulletList = (items, x = M + 4) => {
    items.filter((b) => b && b.trim()).forEach((b) => {
      const lines = wrap(b, 'normal', BODY, W - (x - M) - 12);
      ensure(lh() * Math.min(lines.length, 2));
      font('normal', BODY);
      doc.text('\u2022', x, y + BODY);
      lines.forEach((ln) => {
        ensure(lh());
        font('normal', BODY);
        doc.text(ln, x + 12, y + BODY);
        y += lh();
      });
      y += 1.5;
    });
  };

  const section = (title) => {
    ensure(HEAD * LH + 40); // keep heading with the content that follows
    y += 8;
    font('bold', HEAD);
    doc.text(safe(title).toUpperCase(), M, y + HEAD);
    y += HEAD + 3;
    doc.setLineWidth(0.8);
    doc.setDrawColor(17, 17, 17);
    doc.line(M, y, PW - M, y);
    y += 5;
  };

  /** Row with bold text on the left and right-aligned dates (wraps the left side if needed). */
  const row = (left, right, size = 10) => {
    const rw = right ? width(safe(right), 'bold', size - 0.4) : 0;
    const lines = wrap(left, 'bold', size, W - rw - 12);
    lines.forEach((ln, i) => {
      ensure(lh(size));
      font('bold', size);
      doc.text(ln, M, y + size);
      if (i === 0 && right) {
        font('bold', size - 0.4);
        doc.text(safe(right), PW - M, y + size, { align: 'right' });
      }
      y += lh(size);
    });
  };

  const centered = (segments, size = BODY) => {
    const parts = segments.filter((s) => s.text);
    if (!parts.length) return;
    const sep = ' | ';
    const total = parts.reduce((n, s, i) => n + width(safe(s.text), 'normal', size) + (i ? width(sep, 'normal', size) : 0), 0);
    ensure(lh(size));
    let x = M + Math.max(0, (W - total) / 2);
    parts.forEach((s, i) => {
      if (i) {
        font('normal', size);
        doc.text(sep, x, y + size);
        x += width(sep, 'normal', size);
      }
      font('normal', size);
      const t = safe(s.text);
      if (s.url) doc.textWithLink(t, x, y + size, { url: s.url });
      else doc.text(t, x, y + size);
      x += width(t, 'normal', size);
    });
    y += lh(size);
  };

  /* ── header ── */
  font('bold', 19);
  doc.text(safe(H.name || 'Your Name').toUpperCase(), PW / 2, y + 19, { align: 'center', charSpace: 0.6 });
  y += 19 * 1.2;
  if (H.title) {
    font('normal', 11);
    doc.text(safe(H.title), PW / 2, y + 11, { align: 'center' });
    y += 11 * 1.3;
  }
  centered([
    { text: H.location },
    { text: H.phone },
    { text: H.email, url: H.email ? `mailto:${H.email}` : undefined },
  ], 9.4);
  centered([H.linkedin, H.github, H.website].filter(Boolean).map((u) => ({ text: u, url: href(u) })), 9.4);

  /* ── summary ── */
  if (resume.summary) {
    section('Professional Summary');
    const lines = wrap(resume.summary, 'normal', BODY, W);
    lines.forEach((ln, i) => {
      ensure(lh());
      font('normal', BODY);
      // justify every line except the last
      if (i < lines.length - 1 && ln.includes(' ')) doc.text(ln, M, y + BODY, { align: 'justify', maxWidth: W });
      else doc.text(ln, M, y + BODY);
      y += lh();
    });
  }

  /* ── skills ── */
  const skills = (resume.skills || []).filter((r) => r.label || r.value);
  if (skills.length) {
    section('Technical Skills');
    skills.forEach((r) => {
      const label = r.label ? `${safe(r.label)}: ` : '';
      const lw = width(label, 'bold', BODY);
      const lines = wrap(r.value, 'normal', BODY, [W - lw, W]);
      ensure(lh() * Math.min(lines.length, 2));
      font('bold', BODY);
      doc.text(label, M, y + BODY);
      lines.forEach((ln, i) => {
        ensure(lh());
        font('normal', BODY);
        doc.text(ln, i === 0 ? M + lw + 2 : M, y + BODY);
        y += lh();
      });
      y += 1;
    });
  }

  /* ── experience ── */
  const roles = (resume.experience || []).filter((e) => e.company || e.role);
  if (roles.length) {
    section('Professional Experience');
    roles.forEach((e, ri) => {
      if (ri) y += 5;
      ensure(60);
      row([e.role, e.company, e.location].filter(Boolean).join(' | '), [e.startDate, e.endDate].filter(Boolean).join(' \u2013 '), 10.4);
      y += 2;
      bulletList(e.bullets || []);
      (e.projects || []).forEach((p) => {
        if (p.title) {
          ensure(lh() * 3);
          y += 3;
          paragraph(p.title, { style: 'bold', size: BODY + 0.2 });
        }
        if (p.intro) paragraph(p.intro);
        bulletList(p.bullets || []);
      });
    });
  }

  /* ── extra projects ── */
  const projects = (resume.projects || []).filter((p) => p.name);
  if (projects.length) {
    section('Projects');
    projects.forEach((p) => {
      paragraph(`${p.name}${p.link ? ` - ${p.link}` : ''}`, { style: 'bold' });
      if (p.desc) paragraph(p.desc);
      if (p.tech) paragraph(`Tech: ${p.tech}`, { style: 'italic' });
      y += 3;
    });
  }

  /* ── education ── */
  const edu = (resume.education || []).filter((e) => e.degree || e.school);
  if (edu.length) {
    section('Education');
    edu.forEach((e) => {
      ensure(lh() * 3);
      row(e.degree, [e.startDate, e.endDate].filter(Boolean).join(' \u2013 '), 10.2);
      paragraph([e.school, e.grade].filter(Boolean).join(' | '), { gap: 3 });
    });
  }

  /* ── certifications ── */
  const certs = (resume.certifications || []).filter((c) => c && c.trim());
  if (certs.length) {
    section('Certifications');
    certs.forEach((c) => paragraph(c));
  }

  return doc;
}

/** Generates the PDF and triggers a browser download. */
export async function downloadResumePdf(resume) {
  const doc = await buildResumePdf(resume);
  doc.save(resumeFileName(resume));
}
