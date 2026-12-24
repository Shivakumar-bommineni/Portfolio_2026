import React from "react";

/** When the form can't be sent: open the visitor's own mail app with what they already typed. */
export default function EmailInstead({ email, name, message }) {
  if (!email) return null;
  const href = `mailto:${email}?subject=${encodeURIComponent(`Portfolio message from ${name || "a visitor"}`)}&body=${encodeURIComponent(message || "")}`;
  return (
    <a href={href} style={{ display: "inline-block", marginTop: ".4rem", color: "inherit", fontWeight: 700, textDecoration: "underline" }}>
      Send it by email instead
    </a>
  );
}
