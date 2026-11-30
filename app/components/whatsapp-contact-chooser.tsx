"use client";

import { useEffect } from "react";

type WhatsAppContact = {
  name: string;
  phone: string;
  hrefPhone: string;
  image: string;
  role: string;
};

const contacts: WhatsAppContact[] = [
  {
    name: "Mohamed Ahmed",
    phone: "+201018539889",
    hrefPhone: "201018539889",
    image: "/images/whatsapp/mahmoud-shehata.png",
    role: "AlpNile travel support",
  },
  {
    name: "Mahmoud Shehata",
    phone: "+41 76 508 28 85",
    hrefPhone: "41765082885",
    image: "/images/whatsapp/mohamed-ahmed.jpeg",
    role: "AlpNile operations support",
  },
  {
    name: "Mohamed Kamaly",
    phone: "+201064026826",
    hrefPhone: "201064026826",
    image: "/images/whatsapp/mohamed-kamaly.jpeg",
    role: "AlpNile admin support",
  },
];

type WhatsAppContactChooserProps = {
  open: boolean;
  message: string;
  context?: string;
  onClose: () => void;
};

export function WhatsAppContactChooser({ open, message, context, onClose }: WhatsAppContactChooserProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [onClose, open]);

  if (!open) return null;

  return (
    <div className="whatsapp-contact-overlay" role="presentation" onMouseDown={onClose}>
      <section className="whatsapp-contact-dialog" role="dialog" aria-modal="true" aria-labelledby="whatsapp-contact-title" onMouseDown={(event) => event.stopPropagation()}>
        <div className="whatsapp-contact-head">
          <div>
            <p className="whatsapp-contact-kicker">ALPNILE / DIRECT SUPPORT</p>
            <h2 id="whatsapp-contact-title">Choose who to contact</h2>
            <p>{context ? `Your ${context} details are ready to send.` : "Choose the AlpNile team member you would like to message."}</p>
          </div>
          <button type="button" className="whatsapp-contact-close" onClick={onClose} aria-label="Close WhatsApp contact chooser">×</button>
        </div>

        <div className="whatsapp-contact-grid">
          {contacts.map((contact) => (
            <a
              className="whatsapp-contact-card"
              href={`https://wa.me/${contact.hrefPhone}?text=${encodeURIComponent(message)}`}
              target="_blank"
              rel="noreferrer"
              key={contact.hrefPhone}
              onClick={onClose}
            >
              <img src={contact.image} alt={`${contact.name} profile`} />
              <span className="whatsapp-contact-card-copy">
                <strong>{contact.name}</strong>
                <small>{contact.role}</small>
                <span className="whatsapp-contact-number">{contact.phone}</span>
              </span>
              <span className="whatsapp-contact-arrow" aria-hidden="true">↗</span>
            </a>
          ))}
        </div>

        <button type="button" className="whatsapp-contact-secondary" onClick={onClose}>Continue later</button>
      </section>
    </div>
  );
}
