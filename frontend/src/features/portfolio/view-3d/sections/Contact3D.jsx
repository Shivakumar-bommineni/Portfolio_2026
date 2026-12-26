import React, { useState } from "react";
import { contactAPI } from "@/services/api";
import { errorText } from "@/utils/apiError";
import EmailInstead from "../../shared/EmailInstead";
import useReveal from "../components/useReveal";

const SCOPES = [
  "Full-Stack Web Application", "AI-Powered Apps & Automation", "Backend APIs & Database Architecture",
  "Business Website / Landing Page", "Enterprise Security & Auth System", "Full-Time Developer Hiring",
];
const EMPTY = { name: "", email: "", scope: SCOPES[0], message: "", website: "" };

export default function Contact3D({ contact = {} }) {
  const ref = useReveal();
  const [form, setForm] = useState(EMPTY);
  const [state, setState] = useState("idle"); // idle | busy | sent
  const [error, setError] = useState("");
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  const send = async (e) => {
    e.preventDefault();
    if (state === "busy") return;
    setState("busy"); setError("");
    try {
      const { name, email, scope, message, website } = form;
      await contactAPI.send({ name, email, website, message: `Scope: ${scope}\n\n${message}` });
      setState("sent"); setForm(EMPTY);
    } catch (err) {
      setError(errorText(err, "The message could not be sent. Please try again."));
      setState("idle");
    }
  };

  return (
    <section id="cyber-contact" className="v3-sec v3-contact" ref={ref}>
      <h2 className="v3-title" data-rise>Let&apos;s talk</h2>
      <p className="v3-lead" data-rise>Have a project or a role in mind? Send a message.</p>
      <div className="v3-contact-grid">
        <ul className="v3-ways" data-rise>
          {contact.email && <li><a href={`mailto:${contact.email}`}><span>Email</span>{contact.email}</a></li>}
          {contact.github && <li><a href={contact.github} target="_blank" rel="noreferrer"><span>GitHub</span>{contact.github.replace(/^https?:\/\/(www\.)?/, "")}</a></li>}
          {contact.linkedin && <li><a href={contact.linkedin} target="_blank" rel="noreferrer"><span>LinkedIn</span>{contact.linkedin.replace(/^https?:\/\/(www\.)?|\/$/g, "")}</a></li>}
        </ul>
        <div className="v3-panel" data-rise>
          {state === "sent" ? (
            <div className="v3-sent" role="status">
              <h3>Message sent</h3>
              <p>Thank you. I will reply by email.</p>
              <button type="button" className="v3-btn" onClick={() => setState("idle")}>Send another</button>
            </div>
          ) : (
            <form onSubmit={send}>
              <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="v3-trap" value={form.website} onChange={set("website")} />
              <label>Your name<input required value={form.name} onChange={set("name")} autoComplete="name" /></label>
              <label>Your email<input required type="email" value={form.email} onChange={set("email")} autoComplete="email" /></label>
              <label className="is-wide">About<select value={form.scope} onChange={set("scope")}>{SCOPES.map((s) => <option key={s}>{s}</option>)}</select></label>
              <label className="is-wide">Message<textarea required rows={5} value={form.message} onChange={set("message")} /></label>
              {error && <div className="v3-error is-wide" role="alert">{error}<EmailInstead email={contact.email} name={form.name} message={form.message} /></div>}
              <button type="submit" className="v3-btn is-warm is-wide" disabled={state === "busy"}>{state === "busy" ? "Sending…" : "Send message"}</button>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
