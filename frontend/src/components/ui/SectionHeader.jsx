import React from "react";

/**
 * SectionHeader
 * Standardized portfolio section heading with tag, title, and subtitle.
 */
export default function SectionHeader({ tag, title, subtitle, align = "center" }) {
  return (
    <div className="sec-head" style={{ textAlign: align }}>
      {tag && <div className="sec-tag">{tag}</div>}
      <h2 className="sec-title">{title}</h2>
      {subtitle && <p className="sec-sub">{subtitle}</p>}
    </div>
  );
}
