import { useMemo, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import { SKILL_CATS } from "../../config/defaultPortfolio";
import { openProject, shortName } from "../project-wheel/openProject";
import TechLogo, { techColor } from "./TechLogo";
import { extraTech, projectsUsing } from "./skillUse";
import "./SkillsBoard.css";

const LEVELS = ["Beginner", "Intermediate", "Advanced", "Expert"];

function Level({ level }) {
  const n = LEVELS.indexOf(level) + 1;
  return (
    <span className="sk-level">
      {n > 0 && <i aria-hidden="true">{LEVELS.map((l, k) => <em key={l} className={k < n ? "on" : ""} />)}</i>}
      {level}
    </span>
  );
}

/** Skills with logos and a filter. Choosing one shows the projects that used it (matched by the project tags). */
export default function SkillsBoard({ skills = [], projects = [], cyber = false }) {
  const still = useReducedMotion();
  const [cat, setCat] = useState("All");
  const [picked, setPicked] = useState(null);
  const cats = ["All", ...SKILL_CATS.filter((c) => skills.some((s) => s.cat === c))];
  const list = cat === "All" ? skills : skills.filter((s) => s.cat === cat);
  // start with the skill that most projects use
  const top = (a, b) => (projectsUsing(b, projects).length > projectsUsing(a, projects).length ? b : a);
  const cur = list.find((s) => s.name === picked) || (list.length ? list.reduce(top) : undefined);
  const extras = useMemo(() => extraTech(skills, projects), [skills, projects]);
  if (!cur) return null;
  const used = projectsUsing(cur, projects);

  return (
    <div className={`sk${cyber ? " is-cyber" : ""}`}>
      <div className="sk-cats" role="group" aria-label="Skill groups">
        {cats.map((c) => (
          <button type="button" key={c} aria-pressed={c === cat} onClick={() => setCat(c)}>
            {c === cat && <motion.span className="sk-pill" layoutId={cyber ? "sk-pill-3d" : "sk-pill"} transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
            <span>{c}</span><small>{c === "All" ? skills.length : skills.filter((s) => s.cat === c).length}</small>
          </button>
        ))}
      </div>

      <div className="sk-main">
        <div className="sk-grid">
          <AnimatePresence mode="popLayout">
            {list.map((s, i) => (
              <motion.button
                type="button"
                layout={!still}
                key={s.name}
                className="sk-tile"
                style={{ "--c": techColor(s) }}
                aria-pressed={s === cur}
                onClick={() => setPicked(s.name)}
                onPointerMove={(e) => {
                  const r = e.currentTarget.getBoundingClientRect();
                  e.currentTarget.style.setProperty("--x", `${e.clientX - r.left}px`);
                  e.currentTarget.style.setProperty("--y", `${e.clientY - r.top}px`);
                }}
                initial={still ? false : { opacity: 0, y: 26, rotateX: -35 }}
                whileInView={{ opacity: 1, y: 0, rotateX: 0 }}
                exit={still ? undefined : { opacity: 0, scale: 0.85, transition: { duration: 0.16 } }}
                viewport={{ once: true, margin: "0px 0px -40px" }}
                transition={{ duration: 0.45, delay: Math.min(i, 11) * 0.035, ease: [0.16, 1, 0.3, 1] }}
              >
                <span className="sk-logo"><TechLogo skill={s} size={30} /></span>
                <span className="sk-name">{s.name}</span>
                <Level level={s.level} />
              </motion.button>
            ))}
          </AnimatePresence>
        </div>

        <div className="sk-side">
        <div className="sk-detail" style={{ "--c": techColor(cur) }} aria-live="polite">
          <div className="sk-orbit" aria-hidden="true">
            <i /><i />
            <span key={cur.name}><TechLogo skill={cur} size={58} /></span>
          </div>
          <div className="sk-info" key={`${cur.name}-info`}>
            <h3>{cur.name}</h3>
            <p>{[cur.cat, cur.level].filter(Boolean).join(", ")}</p>
            {used.length > 0 && (
              <>
                <span className="sk-label">Used in</span>
                <div className="sk-used">
                  {used.map((p) => <button type="button" key={p.title} onClick={() => openProject(p.title)}>{shortName(p.title)}<ArrowUpRight size={14} aria-hidden="true" /></button>)}
                </div>
              </>
            )}
          </div>
        </div>
      {extras.length > 0 && (
        <div className="sk-extra">
          <span className="sk-label">Also used in my current projects</span>
          <div>
            {extras.map((t) => (
              <button type="button" key={t.name} style={{ "--c": techColor(t) }} onClick={() => openProject(t.title)} title={`See it in ${shortName(t.title)}`}>
                <TechLogo skill={t} size={17} />{t.name}
              </button>
            ))}
          </div>
        </div>
      )}
        </div>
      </div>
    </div>
  );
}
