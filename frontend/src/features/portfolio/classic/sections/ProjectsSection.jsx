import ProjectWheel from "../../shared/project-wheel/ProjectWheel";

export default function ProjectsSection({ projects }) {
  return (
    <ProjectWheel
      id="projects"
      projects={projects}
      header={(
        <div className="sec-head">
          <div className="sec-tag">Projects</div>
          <h2 className="sec-title">Featured Work</h2>
          <p className="sec-sub">Business platforms I work on now, and the projects before them.</p>
        </div>
      )}
    />
  );
}
