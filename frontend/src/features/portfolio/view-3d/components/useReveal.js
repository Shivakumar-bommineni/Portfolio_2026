import { useEffect, useRef } from "react";

/** Elements marked data-rise inside the section swing up out of the depth when they come into view, once. */
export default function useReveal() {
  const ref = useRef(null);
  useEffect(() => {
    const items = [...ref.current.querySelectorAll("[data-rise]")];
    if (!("IntersectionObserver" in window)) { items.forEach((el) => el.classList.add("in")); return undefined; }
    const seen = new IntersectionObserver((entries) => entries.forEach((e) => {
      if (!e.isIntersecting) return;
      e.target.classList.add("in");
      seen.unobserve(e.target);
    }), { threshold: 0.12 });
    items.forEach((el, i) => { el.style.setProperty("--d", `${(i % 4) * 90}ms`); seen.observe(el); });
    return () => seen.disconnect();
  });
  return ref;
}

/** Tilts a panel towards the pointer (mouse only). */
export const tilt = {
  onPointerMove: (e) => {
    if (e.pointerType !== "mouse") return;
    const box = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty("--rx", `${((e.clientY - box.top) / box.height - 0.5) * -7}deg`);
    e.currentTarget.style.setProperty("--ry", `${((e.clientX - box.left) / box.width - 0.5) * 9}deg`);
  },
  onPointerLeave: (e) => {
    e.currentTarget.style.setProperty("--rx", "0deg");
    e.currentTarget.style.setProperty("--ry", "0deg");
  },
};
