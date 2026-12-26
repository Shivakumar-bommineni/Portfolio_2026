import React, { useRef } from "react";
import { MapPin } from "lucide-react";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { isCurrent, jobYears } from "../../config/experienceTime";
import { ArrowRight, GithubIcon, LinkedInIcon, MailIcon } from "../../shared/PortfolioIcons";
import ResumeDownloadButton from "../../shared/ResumeDownloadButton";
import RotatingRoles from "../components/RotatingRoles";
import HeroWindow from "../components/HeroWindow";
import "../styles/Hero.css";

export default function HeroSection({ hero, skills = [], contact, scrollTo, experience = [], projects = [] }) {
  const root = useRef(null);
  const still = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: root, offset: ["start start", "end start"] });
  const tilt = useTransform(scrollYProgress, [0, 1], [0, still ? 0 : 26]);
  const size = useTransform(scrollYProgress, [0, 1], [1, still ? 1 : 0.86]);
  const drop = useTransform(scrollYProgress, [0, 1], [0, still ? 0 : 90]);

  const [first, ...rest] = (hero.name || "Shivakumar Bommineni").trim().split(/\s+/);
  const job = experience.find(isCurrent);
  const city = job?.location?.split(/[,·]/)[0].trim();
  const all = projects.map((p, index) => ({ ...p, index })).filter((p) => p.title);
  const current = all.filter((p) => p.company && job?.company?.toLowerCase().startsWith(p.company.toLowerCase()));
  const shown = (current.length ? current : all).slice(0, 4);

  const facts = [
    [`${jobYears(experience) || 1}+`, "Years Experience"],
    [projects.length, "Projects"],
    [skills.length, "Technologies"],
  ];
  const links = [
    [contact.github, "GitHub", <GithubIcon />],
    [contact.linkedin, "LinkedIn", <LinkedInIcon />],
    [contact.email && `mailto:${contact.email}`, "Email", <MailIcon />],
  ].filter(([url]) => url);

  const lean = (e) => {
    if (e.pointerType !== "mouse" || still) return;
    const r = root.current.getBoundingClientRect();
    root.current.style.setProperty("--px", ((e.clientX - r.left) / r.width - 0.5).toFixed(3));
    root.current.style.setProperty("--py", ((e.clientY - r.top) / r.height - 0.5).toFixed(3));
  };

  return (
    <section id="hero" ref={root} className="hx" onPointerMove={lean}>
      <div className="hero-grid-pattern" aria-hidden="true" />
      <div className={`hx-in${shown.length ? "" : " is-single"}`}>
        <div className="hx-copy">
          <p className="hx-status">
            {hero.eyebrow && <span className="hx-open"><i aria-hidden="true" />{hero.eyebrow}</span>}
            {city && <span><MapPin size={16} aria-hidden="true" />{city}</span>}
          </p>
          <h1>
            <span><b>{first}</b></span>{" "}
            {rest.length > 0 && <span><b className="is-grad">{rest.join(" ")}</b></span>}
          </h1>
          <p className="hx-role">{hero.title}</p>
          <RotatingRoles />
          <p className="hx-bio">{hero.bio}</p>

          <div className="hx-ctas">
            <button type="button" className="btn btn-primary" onClick={() => scrollTo("projects")}>View My Work <ArrowRight /></button>
            <ResumeDownloadButton className="btn btn-hero-outline" />
            <button type="button" className="hx-talk" onClick={() => scrollTo("contact")}>Let's Talk</button>
          </div>

          <div className="hx-base">
            <dl className="hx-facts">{facts.map(([n, label]) => <div key={label}><dd>{n}</dd><dt>{label}</dt></div>)}</dl>
            <div className="hx-links">{links.map(([url, label, icon]) => <a key={label} href={url} target="_blank" rel="noreferrer" aria-label={label} title={label}>{icon}</a>)}</div>
          </div>
        </div>

        {shown.length > 0 && (
          <motion.div className="hx-stage" style={{ rotateX: tilt, scale: size, y: drop }}>
            <HeroWindow hero={hero} projects={shown} label={current.length ? "Current projects" : "My projects"} />
          </motion.div>
        )}
      </div>
    </section>
  );
}
