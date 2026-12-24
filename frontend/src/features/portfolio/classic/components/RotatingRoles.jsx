import React, { useEffect, useState } from "react";

const ROLES = ["React & Next.js screens", "Node.js & ASP.NET Core APIs", "PostgreSQL databases", "HR and recruitment systems", "learning platforms"];

/** Typewriter that cycles through what the developer builds. Static text for reduced motion. */
export default function RotatingRoles({ roles = ROLES }) {
  const reduce = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const [i, setI] = useState(0);
  const [txt, setTxt] = useState(reduce ? roles[0] : "");
  const [del, setDel] = useState(false);

  useEffect(() => {
    if (reduce) return undefined;
    const full = roles[i % roles.length];
    const t = setTimeout(
      () => {
        if (!del) {
          setTxt(full.slice(0, txt.length + 1));
          if (txt.length + 1 === full.length) setTimeout(() => setDel(true), 1200);
        } else {
          setTxt(full.slice(0, txt.length - 1));
          if (txt.length - 1 === 0) {
            setDel(false);
            setI((n) => n + 1);
          }
        }
      },
      del ? 30 : 65
    );
    return () => clearTimeout(t);
  }, [txt, del, i, roles, reduce]);

  return (
    <div className="pf-roles" aria-label={`I build ${roles.join(", ")}`}>
      <span aria-hidden="true">I build</span>
      <b aria-hidden="true">{txt}</b>
      {!reduce && <i className="caret" aria-hidden="true" />}
    </div>
  );
}
