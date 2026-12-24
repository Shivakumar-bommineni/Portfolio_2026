import { SectionHeader } from "@/components/ui";
import SkillsBoard from "../../shared/skills/SkillsBoard";

export default function SkillsSection({ skills, projects }) {
  return (
    <section className="section" id="skills">
      <div className="container">
        <SectionHeader
          tag="Tech Stack"
          title="Skills & Tools"
          subtitle="Choose a skill to see the projects where I used it."
        />
        <SkillsBoard skills={skills} projects={projects} />
      </div>
    </section>
  );
}
