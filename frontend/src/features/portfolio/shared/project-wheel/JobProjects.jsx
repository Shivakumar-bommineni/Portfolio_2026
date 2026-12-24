import { ArrowUpRight } from "lucide-react";
import { openProject, projectColor, shortName } from "./openProject";
import { projectIcon } from "./projectIcon";
import "./ProjectWheel.css";

/** Small cards of the projects done in one job; a click turns the project cards to that project. */
export default function JobProjects({ company = "", projects = [], cyber = false, label = "Projects in this job" }) {
  const job = company.toLowerCase();
  const list = projects.map((p, i) => ({ ...p, i })).filter((p) => p.company && job.startsWith(p.company.toLowerCase()));
  if (!list.length) return null;
  return (
    <div className={`jp${cyber ? " is-cyber" : ""}`}>
      <span className="jp-label">{label}</span>
      <div className="jp-grid">
        {list.map((p) => {
          const Icon = projectIcon(p.title);
          return (
            <button type="button" className="jp-card" key={p.title} style={{ "--c": projectColor(p.i) }} onClick={() => openProject(p.title)}>
              <span className="pw-icon"><Icon size={18} aria-hidden="true" /></span>
              <span className="jp-text">
                <b>{shortName(p.title)}</b>
                <small>{(p.tags || []).slice(0, 3).join(" · ")}</small>
              </span>
              <ArrowUpRight size={16} aria-hidden="true" />
            </button>
          );
        })}
      </div>
    </div>
  );
}
