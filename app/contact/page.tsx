"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { StyledSelect } from "../components/styled-select";
import { insertInquiry } from "../lib/submissions";
import { getAuthSession } from "../lib/auth-client";
import { SITE_CONTACT } from "../lib/site-config";

const contactChannels = [
  { kicker: "Email", value: SITE_CONTACT.email, detail: "A thoughtful reply within one working day.", href: `mailto:${SITE_CONTACT.email}`, icon: "✉" },
  { kicker: "Call", value: SITE_CONTACT.phoneDisplay, detail: "Daily · 09:00–18:00 EET", href: `tel:${SITE_CONTACT.phoneTel}`, icon: "⌁" },
  { kicker: "Instagram", value: "@alpnile", detail: "Stories, places and small moments from the river.", href: "https://www.instagram.com/alpnile/", icon: "◎" },
  { kicker: "Facebook", value: "AlpNile Egypt", detail: "Official updates, journeys and community news.", href: "https://www.facebook.com/profile.php?id=61596060581090", icon: "f" },
];

export default function ContactPage() {
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    void getAuthSession().then((session) => setIsAdmin(session?.user.accessRole === "admin"));
  }, []);

  const submitForm = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    const form = new FormData(event.currentTarget);
    if (String(form.get("website") ?? "").trim()) { setSubmitting(false); return; }
    const result = await insertInquiry({
      request_type: "contact",
      full_name: String(form.get("name") ?? "").trim(),
      email: String(form.get("email") ?? "").trim(),
      message: String(form.get("message") ?? "").trim(),
      details: { journey: String(form.get("journey") ?? "") },
      source: "contact-page",
    });
    if (result.error) {
      setError("We could not send your note right now. Please try again.");
      setSubmitting(false);
      return;
    }
    setSubmitted(true);
    setSubmitting(false);
  };

  return (
    <main className="info-page contact-page">
      <section className="contact-content-section info-section" aria-labelledby="contact-form-title">
        <div className="contact-side-column">
          <p className="info-eyebrow">WAYS IN</p>
          <h2>Choose the<br /><em>easy door.</em></h2>
          <p className="contact-side-copy">No hard sell, no scripted itinerary. Just a good first conversation about where you want the river to take you.</p>
          <div className="contact-channel-list">
            {contactChannels.map((channel) => {
              const content = <><span className="contact-channel-icon" aria-hidden="true">{channel.icon}</span><span className="contact-channel-copy"><small>{channel.kicker}</small>{channel.kicker === "Call" ? <span className="contact-channel-phone-list">{SITE_CONTACT.phoneNumbers.map((phone) => <a key={phone.tel} href={`tel:${phone.tel}`}>{phone.display}</a>)}</span> : <strong>{channel.value}</strong>}<span>{channel.detail}</span></span><span className="contact-channel-arrow" aria-hidden="true">↗</span></>;
              return channel.kicker === "Call" ? <div key={channel.kicker} className="contact-channel-card">{content}</div> : <a key={channel.kicker} className="contact-channel-card" href={channel.href} target={channel.href.startsWith("http") ? "_blank" : undefined} rel={channel.href.startsWith("http") ? "noreferrer" : undefined}>{content}</a>;
            })}
          </div>
        </div>

        <div className="contact-form-card">
          <div className="contact-form-heading"><p className="info-eyebrow">START A CONVERSATION</p><h2 id="contact-form-title">What are you<br /><em>imagining?</em></h2></div>
          {submitted ? (
            <div className="contact-success" role="status">
              <span className="contact-success-mark" aria-hidden="true">✓</span>
              <h3>Your note is on its way.</h3>
              <p>Thank you for reaching out. We’ll be in touch soon with a thoughtful next step.</p>
              <button type="button" className="info-secondary-action" onClick={() => setSubmitted(false)}>Send another note</button>
            </div>
          ) : isAdmin ? (
            <div className="admin-public-gate"><span className="admin-public-gate-icon">✦</span><p className="info-eyebrow">ALPNILE CONTROL ROOM</p><h3>Guest contact is closed in admin view.</h3><p>Manage requests, customer files and support conversations from the dedicated operations workspace.</p><Link href="/admin" className="info-primary-action">Open control room ↗</Link></div>
          ) : (
            <form className="contact-form" onSubmit={submitForm}>
              <input name="website" className="form-honeypot" tabIndex={-1} autoComplete="off" aria-hidden="true" />
              <div className="contact-form-grid">
                <label><span>Your name</span><input name="name" required placeholder="How should we call you?" /></label>
                <label><span>Email address</span><input type="email" name="email" required placeholder="you@example.com" /></label>
              </div>
              <label><span>What are you planning?</span><StyledSelect name="journey" defaultValue="" ariaLabel="What are you planning?" required><option value="">Select a starting point</option><option>My first Egypt journey</option><option>A return to a favourite place</option><option>A slower, more local trip</option><option>I’m still finding the feeling</option></StyledSelect></label>
              <label><span>Your note</span><textarea name="message" required placeholder="Dates, places, questions — tell us a little about the journey in your head." rows={5} /></label>
              <div className="contact-form-submit-row"><p>We usually reply within one working day.</p><button className="info-primary-action" type="submit" disabled={submitting}>{submitting ? "Saving your note…" : "Send your note"} <span aria-hidden="true">↗</span></button></div>
              {error && <p className="home-form-error" role="alert">{error}</p>}
            </form>
          )}
        </div>
      </section>

      <section className="contact-bottom-section info-section" aria-labelledby="contact-bottom-title">
        <div className="contact-bottom-art" aria-label="3D pharaonic travel concierge avatar"><div className="contact-bottom-sun" /><div className="contact-bottom-line contact-bottom-line-one" /><div className="contact-bottom-line contact-bottom-line-two" /><img className="contact-bottom-avatar" src="/alpnile-avatar-man-01.webp" alt="3D pharaonic travel concierge avatar" /><span>CAIRO</span><span>LUXOR</span><span>ASWAN</span></div>
        <div><p className="info-eyebrow">WHEN YOU’RE READY</p><h2 id="contact-bottom-title">The river<br /><em>will be here.</em></h2><Link href="/destinations" className="text-link">Browse the destinations <span aria-hidden="true">→</span></Link></div>
      </section>
    </main>
  );
}
