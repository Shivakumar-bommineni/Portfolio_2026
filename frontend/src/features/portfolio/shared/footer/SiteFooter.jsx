import React, { useEffect, useRef, useState } from "react";
import { ArrowUp, Check, Copy } from "lucide-react";
import { GithubIcon, LinkedInIcon, MailIcon } from "../PortfolioIcons";
import ResumeDownloadButton from "../ResumeDownloadButton";
import { openProject, projectColor, shortName } from "../project-wheel/openProject";
import { isCurrent } from "../../config/experienceTime";
import "./SiteFooter.css";

/* shown in the large word while the pointer is on it; add or reorder roles here */
const ROLES = ["Full Stack Developer", "Front End Developer", "Back End Developer"];
const ROLE_MS = 2000;

const webLink = (url) => /^https?:\/\//i.test(url || "");

/**
 * Footer of both portfolio views: who I am, page links, current projects and ways to reach me,
 * with the first name in large outlined letters that turn into my roles on hover.
 *
 * links: [[label, section id]]   otherView: { label, onClick }
 */
export default function SiteFooter({ hero = {}, contact = {}, experience = [], projects = [], links, otherView, scrollTo, cyber = false }) {
  const root = useRef(null);
  const end = useRef(null);
  const [shown, setShown] = useState(false);
  const [copied, setCopied] = useState(false);
  const [role, setRole] = useState(-1); // -1 shows the name
  const [hovering, setHovering] = useState(false);
  const pointer = useRef("mouse");

  const name = hero.name || "Shivakumar Bommineni";
  const word = name.trim().split(/\s+/)[0].toUpperCase();
  const year = new Date().getFullYear();
  const job = experience.find(isCurrent);
  const all = projects.map((p, i) => ({ ...p, color: projectColor(i) })).filter((p) => p.title);
  const current = all.filter((p) => p.company && job?.company?.toLowerCase().startsWith(p.company.toLowerCase()));
  const list = (current.length ? current : all).slice(0, 4);

  useEffect(() => {
    if (!("IntersectionObserver" in window)) { setShown(true); return undefined; }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setShown(true); io.disconnect(); } }, { threshold: 0.12 });
    io.observe(root.current);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!("IntersectionObserver" in window)) return undefined;
    const page = document.documentElement;
    const io = new IntersectionObserver(([e]) => page.classList.toggle("pf-at-end", e.isIntersecting));
    io.observe(end.current);
    return () => { io.disconnect(); page.classList.remove("pf-at-end"); };
  }, []);

  useEffect(() => {
    if (!copied) return undefined;
    const t = setTimeout(() => setCopied(false), 2200);
    return () => clearTimeout(t);
  }, [copied]);

  useEffect(() => {
    if (!hovering || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return undefined;
    const t = setInterval(() => setRole((r) => (r + 1) % ROLES.length), ROLE_MS);
    return () => clearInterval(t);
  }, [hovering]);

  const enter = (e) => { if (e.pointerType === "mouse") { setRole(0); setHovering(true); } };
  const leave = (e) => { if (e.pointerType === "mouse") { setRole(-1); setHovering(false); } };
  /* touch screens have no hover, so each tap moves to the next word */
  const tap = () => { if (pointer.current !== "mouse") setRole((r) => (r + 1 >= ROLES.length ? -1 : r + 1)); };

  const copyEmail = async () => {
    try { await navigator.clipboard.writeText(contact.email); setCopied(true); } catch { window.location.href = `mailto:${contact.email}`; }
  };

  const light = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty("--mx", `${e.clientX - r.left}px`);
    e.currentTarget.style.setProperty("--my", `${e.clientY - r.top}px`);
  };

  return (
    <footer ref={root} className={`sf${cyber ? " is-cyber" : ""}${shown ? " is-shown" : ""}`}>
      <div className="sf-in">
        <div className="sf-grid">
          <div className="sf-me">
            <div className="sf-brand">
              <span className="sb-mark"><span className="sb-mark-text">{hero.avatarText || "SB"}</span></span>
              <div>
                <strong>{name}</strong>
                {hero.title && <span>{hero.title}</span>}
              </div>
            </div>
            {job && <p>Building business software at {job.company}, from the screens to the database.</p>}
            <div className="sf-actions">
              {hero.eyebrow && <span className="sf-open"><i aria-hidden="true" />{hero.eyebrow}</span>}
              <ResumeDownloadButton className="sf-resume" />
            </div>
          </div>

          <nav aria-label="Footer">
            <h2>Explore</h2>
            <ul>{links.map(([label, id]) => <li key={id}><button type="button" className="sf-link" onClick={() => scrollTo(id)}>{label}</button></li>)}</ul>
          </nav>

          {list.length > 0 && (
            <div>
              <h2>{current.length ? "Current projects" : "Projects"}</h2>
              <ul>{list.map((p) => (
                <li key={p.title}><button type="button" className="sf-link has-dot" style={{ "--c": p.color }} onClick={() => openProject(p.title)}>{shortName(p.title)}</button></li>
              ))}</ul>
            </div>
          )}

          <div className="sf-reach">
            <h2>Get in touch</h2>
            {contact.email && (
              <div className="sf-mail" style={{ "--len": contact.email.length }}>
                <a href={`mailto:${contact.email}`}><MailIcon /><span>{contact.email}</span></a>
                <button type="button" onClick={copyEmail} aria-label="Copy email address" title="Copy email address">{copied ? <Check size={17} /> : <Copy size={17} />}</button>
                <span className="sf-said" role="status">{copied ? "Email address copied" : ""}</span>
              </div>
            )}
            <div className="sf-social">
              {webLink(contact.github) && <a href={contact.github} target="_blank" rel="noreferrer"><GithubIcon />GitHub</a>}
              {webLink(contact.linkedin) && <a href={contact.linkedin} target="_blank" rel="noreferrer"><LinkedInIcon />LinkedIn</a>}
            </div>
          </div>
        </div>

        <div className="sf-word" aria-hidden="true" onPointerMove={light} onPointerEnter={enter} onPointerLeave={leave}
          onPointerDown={(e) => { pointer.current = e.pointerType; }} onClick={tap}>
          {[word, ...ROLES.map((r) => r.toUpperCase())].map((text, w) => (
            <div key={text} className={`sf-set${w ? " is-role" : ""}${w === role + 1 ? " is-on" : ""}`} style={{ "--n": text.length }}>
              {["sf-line", "sf-fill"].map((c) => (
                <div key={c} className={c}>{[...text].map((ch, i) => <span key={i} style={{ "--i": i }}>{ch === " " ? "\u00a0" : ch}</span>)}</div>
              ))}
            </div>
          ))}
        </div>

        <div className="sf-end" ref={end}>
          <span>© {year} {name}. Built with React, Node.js and PostgreSQL.</span>
          <div>
            <button type="button" className="sf-link" onClick={otherView.onClick}>{otherView.label}</button>
            <button type="button" className="sf-up" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}>Back to top<ArrowUp size={16} aria-hidden="true" /></button>
          </div>
        </div>
      </div>
    </footer>
  );
}
