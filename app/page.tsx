"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import Image from "next/image";
import { StyledSelect } from "./components/styled-select";
import { HomeHero, Icon, bookingLocations, type IconName } from "./components/home-hero";
import { legacyCatalog } from "./lib/legacy-catalog";
import { getSubmissionErrorMessage, insertCarBooking, insertInquiry, insertReview, listPublishedReviews, toggleReviewLike } from "./lib/submissions";
import { getAuthSession } from "./lib/auth-client";
import type { AccountProfile } from "./lib/auth-client";
import { AdminDashboardIcon } from "./components/admin-dashboard-icon";
import { WhatsAppContactChooser } from "./components/whatsapp-contact-chooser";
import { SITE_CONTACT } from "./lib/site-config";

type Category = {
  title: string;
  label: string;
  description: string;
  image: string;
  href: string;
  tone: string;
  icon: IconName;
};

type City = {
  name: string;
  region: string;
  description: string;
  image: string;
  href: string;
};

type Review = {
  id?: string;
  name: string;
  city: string;
  rating: number;
  quote: string;
  avatar: string;
  trip: string;
  likes: number;
  liked?: boolean;
  status?: "published" | "pending";
};

type InquiryMode = "trip" | "stay" | "car" | "market" | "contact";

const whatsAppDisplayNumber = SITE_CONTACT.phoneDisplay;
const inquiryModes: { key: InquiryMode; label: string; eyebrow: string; title: string; button: string }[] = [
  { key: "trip", label: "Plan a trip", eyebrow: "TRIP CONCIERGE", title: "Shape the journey around you.", button: "Send trip brief" },
  { key: "stay", label: "Find a stay", eyebrow: "STAY CONCIERGE", title: "Find a place that feels like yours.", button: "Check stay options" },
  { key: "car", label: "Reserve a car", eyebrow: "CAR CONCIERGE", title: "Keep the road open.", button: "Request a car" },
  { key: "market", label: "Shop the market", eyebrow: "ALPNILE MARKET", title: "Take a piece of the story home.", button: "Request a product" },
  { key: "contact", label: "Talk to us", eyebrow: "A HUMAN HELLO", title: "Tell us what you have in mind.", button: "Send message" },
];

const catalogCategoryIcons: Record<string, IconName> = {
  "nile-cruises": "pin",
  spiritual: "spark",
  "luxury-tours": "compass",
  "night-tours": "spark",
  "family-friendly": "home",
  "adventure-trips": "compass",
  historical: "spark",
  "wellness-medical": "home",
  "one-day-trips": "pin",
};
const catalogCategoryTones: Record<string, string> = {
  "nile-cruises": "teal",
  spiritual: "amber",
  "luxury-tours": "violet",
  "night-tours": "blue",
  "family-friendly": "coral",
  "adventure-trips": "sand",
  historical: "amber",
  "wellness-medical": "teal",
  "one-day-trips": "blue",
};
const catalogCategoryImages: Record<string, string> = {
  "nile-cruises": "/catalog/categories/nile-cruises-4k.webp",
  spiritual: "/catalog/categories/spiritual-4k.webp",
  "luxury-tours": "/catalog/categories/luxury-tours-4k.webp",
  "night-tours": "/catalog/categories/night-tours-4k.webp",
  "family-friendly": "/catalog/categories/family-friendly-4k.webp",
  "adventure-trips": "/catalog/categories/adventure-trips-4k.webp",
  historical: "/catalog/categories/historical-4k.webp",
  "wellness-medical": "/catalog/categories/wellness-medical-4k.webp",
  "one-day-trips": "/catalog/categories/one-day-trips-4k.webp",
};
const tripCategories = [
  { key: "all", label: "All routes", detail: "Featured route collection", icon: "compass" as IconName, tone: "teal", image: "/alpnile-destinations-v2.webp", href: "/tours-experiences" },
  ...legacyCatalog.categories.map((category) => ({
    key: category.slug,
    label: category.name,
    detail: `${legacyCatalog.trips.filter((trip) => trip.categories.some((tripCategory) => tripCategory.slug === category.slug)).length} catalog experiences`,
    icon: catalogCategoryIcons[category.slug] ?? ("spark" as IconName),
    tone: catalogCategoryTones[category.slug] ?? "teal",
    image: catalogCategoryImages[category.slug] ?? "/catalog/categories/historical-4k.webp",
    href: `/tours-experiences?category=${encodeURIComponent(category.slug)}`,
  })),
];

const categories: Category[] = [
  { title: "Destinations", label: "Find your Egypt", description: "From Nile capitals to desert oases.", image: "/alpnile-destinations-v2.webp", href: "/destinations", tone: "teal", icon: "compass" },
  { title: "Villas & Homes", label: "Stay with character", description: "Private spaces, heritage homes and river views.", image: "/alpnile-villas-v2.webp", href: "/stays-hotels", tone: "sand", icon: "home" },
  { title: "Experiences", label: "Make the day yours", description: "Sails, temples, food walks and local stories.", image: "/alpnile-experiences-v2.webp", href: "/tours-experiences", tone: "coral", icon: "spark" },
  { title: "Travel Market", label: "Take a piece home", description: "Artisan objects and considered souvenirs.", image: "/alpnile-products-v2.webp", href: "/market", tone: "violet", icon: "bag" },
  { title: "Tourist Cars", label: "Move beautifully", description: "Comfortable cars for a smoother route.", image: "/alpnile-cars-v2.webp", href: "/travel-transport", tone: "blue", icon: "car" },
];

const cities: City[] = [
  { name: "Safaga", region: "Red Sea · Diving", description: "Clear reefs, mineral-rich shores and a quieter Red Sea rhythm.", image: "/alpnile-hero-beach-3d-v2.webp", href: "/destinations?destination=safaga" },
  { name: "Marsa Alam", region: "Red Sea · Nature", description: "Wild coastlines, coral gardens and open horizons beyond the resort road.", image: "/alpnile-destination-sharm-v2.webp", href: "/destinations?destination=marsa-alam" },
  { name: "Luxor", region: "Upper Egypt · Heritage", description: "The world's greatest open-air museum, revealed slowly.", image: "/alpnile-destination-luxor.webp", href: "/destinations?destination=luxor" },
  { name: "Aswan", region: "Upper Egypt · Nile", description: "Feluccas, Nubian colour and the river at its most generous.", image: "/alpnile-tour-nile-sunset.webp", href: "/destinations?destination=aswan" },
  { name: "Cairo", region: "Lower Egypt · Culture", description: "Pyramids, museums and a city that never stops moving.", image: "/alpnile-city-cairo-v2.webp", href: "/destinations?destination=cairo" },
  { name: "Hurghada", region: "Red Sea · Water", description: "Clear water, coral gardens and long evenings by the sea.", image: "/alpnile-destination-hurghada-v2.webp", href: "/destinations?destination=hurghada" },
];

const homes = [
  { name: "Habu Sunset Villa", place: "Habu · Luxor", image: "/images/habu-sunset-villa/responsive/villa-04-desktop.webp", href: "/stays-hotels?stay=habu-sunset-villa" },
  { name: "Riverside Residence Suite", place: "Luxor", image: "/alpnile-hotel-luxor-riverside.webp", href: "/stays-hotels?stay=riverside-suite" },
  { name: "Red Sea Garden Villa", place: "Hurghada", image: "/alpnile-stays-hotels-hero.webp", href: "/stays-hotels?stay=red-sea-garden-villa" },
];

const products = [
  { name: "Brass Nile Compass", detail: "A small object for big journeys", image: "/alpnile-bazaar-compass.webp", href: "/market?product=brass-nile-compass" },
  { name: "The Egypt Field Notes", detail: "A tactile guide for curious days", image: "/alpnile-bazaar-field-notes.webp", href: "/market?product=papyrus-journal" },
  { name: "Pharaonic Keepsake", detail: "Made to carry the story home", image: "/alpnile-bazaar-keepsake.webp", href: "/market?product=alabaster-bastet" },
];

const marketSongEmbedUrl = "https://www.youtube-nocookie.com/embed/qvqa7J9iHsU?autoplay=0&controls=1&playsinline=1&enablejsapi=1&rel=0&modestbranding=1&iv_load_policy=3";

const starterReviews: Review[] = [
  { name: "Maya Richardson", city: "London", rating: 5, quote: "AlpNile made Egypt feel beautifully human. Every transfer, table and quiet moment had been considered.", avatar: "/alpnile-avatar-woman-explorer-v1.webp", trip: "Cairo · Luxor · Aswan", likes: 18 },
  { name: "Omar Haddad", city: "Dubai", rating: 5, quote: "The route was effortless, but never generic. Our guide found the details we would have missed on our own.", avatar: "/alpnile-avatar-man-03.webp", trip: "Heritage & Nile escape", likes: 12 },
  { name: "Sofia Bennett", city: "Toronto", rating: 5, quote: "The villa, the car and the sunset sail all worked as one story. It was the rare trip that felt unrushed.", avatar: "/alpnile-avatar-woman-08.webp", trip: "Slow luxury in Upper Egypt", likes: 9 },
];

function SectionHeading({ eyebrow, title, description, action }: { eyebrow: string; title: string; description: string; action?: { label: string; href: string } }) {
  return (
    <div className="home-redesign-heading">
      <div>
        <p className="home-redesign-eyebrow">{eyebrow}</p>
        <h2>{title}</h2>
        <p className="home-redesign-heading-copy">{description}</p>
      </div>
      {action && <Link className="home-redesign-text-link" href={action.href}>{action.label}<Icon name="arrow" size={15} /></Link>}
    </div>
  );
}

function AuthGate({ title, description, onLogin }: { title: string; description: string; onLogin: () => void }) {
  return (
    <div className="home-auth-gate" role="region" aria-label="Account required">
      <span className="home-auth-gate-mark" aria-hidden="true">𓂀</span>
      <div><p className="home-redesign-eyebrow">Traveler account required</p><h3>{title}</h3><p>{description}</p></div>
      <button type="button" className="home-redesign-primary-button" onClick={onLogin}>Log in to continue <Icon name="arrow" size={15} /></button>
    </div>
  );
}

function AdminWorkspaceSection() {
  return (
    <section className="home-admin-section" aria-labelledby="admin-workspace-title">
      <div className="home-admin-section-orbit" aria-hidden="true" />
      <div className="home-admin-section-copy">
        <p className="home-redesign-eyebrow">AlpNile control room</p>
        <h2 id="admin-workspace-title">The river is moving.<br /><em>Stay in command.</em></h2>
        <p>Guest requests, live conversations, catalogue content and pricing are ready in one focused workspace.</p>
        <Link href="/admin" className="home-redesign-primary-button home-admin-section-link"><AdminDashboardIcon size={20} /> Open admin dashboard <Icon name="arrow" size={15} /></Link>
      </div>
      <div className="home-admin-section-grid" aria-label="Admin workspace areas">
        <span><strong>01</strong><small>Guest inbox</small></span>
        <span><strong>02</strong><small>Requests</small></span>
        <span><strong>03</strong><small>Catalogue</small></span>
        <span><strong>04</strong><small>Rates</small></span>
      </div>
    </section>
  );
}

export default function Home() {
  const [bookingSent, setBookingSent] = useState(false);
  const [bookingOpen, setBookingOpen] = useState(false);
  const [inquiryMode, setInquiryMode] = useState<InquiryMode>("trip");
  const [inquirySent, setInquirySent] = useState(false);
  const [inquirySubmitting, setInquirySubmitting] = useState(false);
  const [inquiryError, setInquiryError] = useState("");
  const [reviews, setReviews] = useState<Review[]>(starterReviews);
  const [reviewSent, setReviewSent] = useState(false);
  const [reviewSubmitting, setReviewSubmitting] = useState(false);
  const [reviewError, setReviewError] = useState("");
  const [bookingSubmitting, setBookingSubmitting] = useState(false);
  const [bookingError, setBookingError] = useState("");
  const [likingReviewIds, setLikingReviewIds] = useState<string[]>([]);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [bookingContact, setBookingContact] = useState({ name: "", phone: "", email: "" });
  const [accountRole, setAccountRole] = useState<AccountProfile["accessRole"]>("traveler");
  const bookingContactUserId = useRef<string | null>(null);
  const [storyAudioOpen, setStoryAudioOpen] = useState(false);
  const storyAudioFrameRef = useRef<HTMLIFrameElement>(null);
  const [authGateMessage, setAuthGateMessage] = useState("");
  const [reviewSlide, setReviewSlide] = useState(0);
  const [whatsappChooserMessage, setWhatsappChooserMessage] = useState("");
  const [whatsappChooserContext, setWhatsappChooserContext] = useState("your AlpNile request");
  const [heroPrefill, setHeroPrefill] = useState({ city: "open", timing: "flexible" });
  const [inquiryDraft, setInquiryDraft] = useState<Record<string, string>>({});
  const [inquiryFormRevision, setInquiryFormRevision] = useState(0);

  useEffect(() => {
    let mounted = true;
    const refresh = () => {
      void getAuthSession().then((session) => {
        if (!mounted) return;
        setIsAuthenticated(Boolean(session));
        const nextUserId = session?.user.id ?? null;
        if (bookingContactUserId.current !== nextUserId) {
          bookingContactUserId.current = nextUserId;
          setBookingContact(session ? { name: session.user.name, phone: session.user.phone, email: session.user.email } : { name: "", phone: "", email: "" });
        }
        setAccountRole(session?.user.accessRole ?? "traveler");
        if (!session) return;
        try {
          const pendingHero = window.sessionStorage.getItem("alpnile-pending-hero-brief");
          if (pendingHero) {
            const brief = JSON.parse(pendingHero) as { mode?: InquiryMode; city?: string; timing?: string };
            const mode = brief.mode === "stay" || brief.mode === "car" ? brief.mode : "trip";
            setHeroPrefill({ city: brief.city || "open", timing: brief.timing || "flexible" });
            setInquiryMode(mode);
            setInquirySent(false);
            setInquiryError("");
            window.sessionStorage.removeItem("alpnile-pending-hero-brief");
            setAuthGateMessage("Your route preferences were restored. Complete the short request below.");
            if (mode === "car") setBookingOpen(true);
            window.setTimeout(() => document.getElementById(mode === "car" ? "car-booking-form" : "concierge")?.scrollIntoView({ behavior: "smooth", block: mode === "car" ? "center" : "start" }), 120);
          }
          const pendingInquiry = window.sessionStorage.getItem("alpnile-pending-inquiry");
          if (pendingInquiry) {
            const draft = JSON.parse(pendingInquiry) as { mode?: InquiryMode; values?: Record<string, string> };
            if (draft.mode) setInquiryMode(draft.mode);
            setInquiryDraft(draft.values ?? {});
            setInquiryFormRevision((current) => current + 1);
            window.sessionStorage.removeItem("alpnile-pending-inquiry");
            setAuthGateMessage("Your request details were restored. You can send them now.");
            window.setTimeout(() => document.getElementById("concierge")?.scrollIntoView({ behavior: "smooth", block: "start" }), 120);
          }
        } catch {
          window.sessionStorage.removeItem("alpnile-pending-hero-brief");
          window.sessionStorage.removeItem("alpnile-pending-inquiry");
        }
      });
    };
    refresh();
    window.addEventListener("alpnile:auth-changed", refresh);
    return () => { mounted = false; window.removeEventListener("alpnile:auth-changed", refresh); };
  }, []);

  const isAdmin = accountRole === "admin";
  const reviewPageCount = Math.max(1, Math.ceil(reviews.length / 3));
  const reviewStart = reviewSlide * 3;
  const visibleReviews = reviews.slice(reviewStart, reviewStart + 3);

  const sendStoryAudioCommand = (command: "playVideo" | "pauseVideo") => {
    storyAudioFrameRef.current?.contentWindow?.postMessage(JSON.stringify({ event: "command", func: command, args: [] }), "*");
  };

  const toggleStoryAudio = () => {
    const nextOpen = !storyAudioOpen;
    setStoryAudioOpen(nextOpen);
    const command = nextOpen ? "playVideo" : "pauseVideo";
    [0, 180, 600].forEach((delay) => window.setTimeout(() => sendStoryAudioCommand(command), delay));
  };

  useEffect(() => {
    setReviewSlide((current) => Math.min(current, reviewPageCount - 1));
  }, [reviewPageCount]);

  useEffect(() => {
    if (reviewPageCount <= 1) return;
    const timer = window.setInterval(() => setReviewSlide((current) => (current + 1) % reviewPageCount), 7000);
    return () => window.clearInterval(timer);
  }, [reviewPageCount]);

  useEffect(() => {
    let active = true;
    void listPublishedReviews().then(({ data }) => {
      if (!active || !data.length) return;
      const loadedReviews = data.map((review) => ({
        id: review.id,
        name: review.full_name,
        city: review.city_country,
        rating: review.rating,
        quote: review.body,
        avatar: review.avatar_url || "/alpnile-profile-avatar.webp",
        trip: review.journey,
        likes: review.like_count ?? 0,
        status: review.status,
      }));
      setReviews((current) => {
        const loadedIds = new Set(loadedReviews.map((review) => review.id).filter((id): id is string => Boolean(id)));
        const localPending = current.filter((review) => review.status === "pending" && (!review.id || !loadedIds.has(review.id)));
        return [...localPending, ...loadedReviews];
      });
      setReviewSlide(0);
    });
    return () => { active = false; };
  }, []);

  const requestLogin = (action: string) => {
    setAuthGateMessage(`Log in to ${action} and keep your route connected to your account.`);
    window.dispatchEvent(new CustomEvent("alpnile:open-account", { detail: { mode: "login" } }));
  };

  const openCarBooking = () => {
    if (!isAuthenticated) {
      requestLogin("reserve a car");
      return;
    }
    setAuthGateMessage("");
    setBookingOpen(true);
    requestAnimationFrame(() => document.getElementById("car-booking-form")?.scrollIntoView({ behavior: "smooth", block: "center" }));
  };

  const resetBookingForm = () => {
    setBookingOpen(false);
    setBookingSent(false);
    setBookingSubmitting(false);
    setBookingError("");
    requestAnimationFrame(() => document.getElementById("car-booking")?.scrollIntoView({ behavior: "smooth", block: "center" }));
  };

  const submitBooking = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!isAuthenticated) {
      requestLogin("reserve a car");
      return;
    }
    setBookingError("");
    setBookingSubmitting(true);
    const form = new FormData(event.currentTarget);
    if (String(form.get("website") ?? "").trim()) { setBookingSubmitting(false); return; }
    const value = (name: string) => String(form.get(name) ?? "").trim();
    const pickupDate = value("pickupDate");
    const returnDate = value("returnDate");
    if (returnDate && pickupDate && returnDate < pickupDate) {
      setBookingError("Return date must be on or after the pick-up date.");
      setBookingSubmitting(false);
      return;
    }
    const extras = form.getAll("extras").map(String).join(", ") || "None";
    const message = [
      "Hello AlpNile, I would like to reserve a tourist car.",
      "",
      `Name: ${value("name")}`,
      `WhatsApp: ${value("phone")}`,
      `Email: ${value("email") || "Not provided"}`,
      `Pick-up: ${value("pickup")} on ${value("pickupDate")} at ${value("pickupTime")}`,
      `Drop-off: ${value("dropoff")}${value("dropoffDetails") ? ` — ${value("dropoffDetails")}` : ""}`,
      `Return: ${value("returnDate") || "One way"}${value("returnTime") ? ` at ${value("returnTime")}` : ""}`,
      `Car: ${value("carType")}`,
      `Passengers: ${value("passengers")} · Driver: ${value("driver")} · Luggage: ${value("luggage")}`,
      `Extras: ${extras}`,
      `Notes: ${value("notes") || "None"}`,
    ].join("\n");
    setBookingSent(true);
    setWhatsappChooserContext("your car booking");
    setWhatsappChooserMessage(message);
    const result = await insertCarBooking({
      full_name: value("name"),
      phone: value("phone"),
      email: value("email") || undefined,
      pickup_label: value("pickup"),
      dropoff_label: value("dropoff"),
      dropoff_details: value("dropoffDetails") || undefined,
      pickup_date: pickupDate,
      pickup_time: value("pickupTime") || undefined,
      return_date: returnDate || undefined,
      return_time: value("returnTime") || undefined,
      passengers: Number(value("passengers").replace(/[^0-9]/g, "")) || 1,
      driver_service: value("driver"),
      luggage: value("luggage"),
      extras: form.getAll("extras").map(String),
      notes: value("notes") || undefined,
    });
    if (result.error) {
      setBookingError(getSubmissionErrorMessage(result.error, "We couldn’t save the request to the archive, but WhatsApp is ready with your details. Send the message to continue."));
    }
    setBookingSubmitting(false);
  };

  const selectInquiryMode = (mode: InquiryMode) => {
    setInquiryMode(mode);
    setInquirySent(false);
    setInquiryError("");
  };

  const resetInquiryForm = (form?: HTMLFormElement | null) => {
    form?.reset();
    setInquiryDraft({});
    setHeroPrefill({ city: "open", timing: "flexible" });
    setInquirySent(false);
    setInquirySubmitting(false);
    setInquiryError("");
  };

  const submitInquiry = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    if (!isAuthenticated) {
      try {
        const values = Object.fromEntries(Array.from(form.entries()).filter(([key]) => key !== "website").map(([key, value]) => [key, String(value)]));
        window.sessionStorage.setItem("alpnile-pending-inquiry", JSON.stringify({ mode: inquiryMode, values }));
      } catch {
        // The login prompt still works when session storage is unavailable.
      }
      requestLogin("use the AlpNile concierge");
      return;
    }
    setInquiryError("");
    setInquirySubmitting(true);
    if (String(form.get("website") ?? "").trim()) { setInquirySubmitting(false); return; }
    const details = Object.fromEntries(Array.from(form.entries()).filter(([key]) => !["name", "email", "phone", "message", "website"].includes(key)));
    const value = (name: string) => String(form.get(name) ?? "").trim();
    const requestLabel = inquiryModes.find((mode) => mode.key === inquiryMode)?.label ?? inquiryMode;
    const result = await insertInquiry({
      request_type: inquiryMode,
      full_name: value("name"),
      email: value("email"),
      phone: value("phone") || undefined,
      message: value("message"),
      details,
    });
    if (result.error) {
      setInquiryError("The request could not be saved to the archive, but WhatsApp will still open with your details.");
    }
    const whatsappLines = Object.entries(details)
      .map(([key, entry]) => `${key.replace(/([A-Z])/g, " $1").replace(/^./, (letter) => letter.toUpperCase())}: ${Array.isArray(entry) ? entry.join(", ") : String(entry)}`)
      .filter((line) => !line.endsWith(": "));
    const whatsappMessage = [
      "Hello AlpNile, I would like help planning my Egypt journey.",
      "",
      `Request type: ${requestLabel}`,
      `Name: ${value("name")}`,
      `Email: ${value("email")}`,
      `WhatsApp: ${value("phone") || "Not provided"}`,
      ...whatsappLines,
      "",
      `Sent from AlpNile · ${whatsAppDisplayNumber}`,
    ].join("\n");
    setInquirySent(true);
    setWhatsappChooserContext("your concierge request");
    setWhatsappChooserMessage(whatsappMessage);
    setInquirySubmitting(false);
  };

  const submitReview = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!isAuthenticated) {
      requestLogin("share a field note");
      return;
    }
    setReviewError("");
    setReviewSubmitting(true);
    const formElement = event.currentTarget;
    const form = new FormData(event.currentTarget);
    if (String(form.get("website") ?? "").trim()) { setReviewSubmitting(false); return; }
    const value = (name: string) => String(form.get(name) ?? "").trim();
    const rating = Number(value("rating")) || 5;
    const review = {
      name: value("name"),
      city: value("city"),
      rating,
      quote: value("review"),
      avatar: rating === 5 ? "/alpnile-avatar-woman-10.webp" : "/alpnile-avatar-man-15.webp",
      trip: value("trip"),
      likes: 0,
    };
    const result = await insertReview({ full_name: review.name, city_country: review.city, rating, journey: review.trip, body: review.quote, avatar_url: review.avatar });
    if (result.error) {
      setReviewError("We could not submit your note. Please try again in a moment.");
      setReviewSubmitting(false);
      return;
    }
    setReviews((current) => [{ ...review, id: result.data?.id, status: "pending" }, ...current]);
    setReviewSlide(0);
    formElement.reset();
    setReviewSent(true);
    setReviewSubmitting(false);
  };

  const likeReview = async (review: Review, index: number) => {
    if (review.status === "pending") return;
    if (!review.id) {
      setReviews((current) => current.map((item, itemIndex) => itemIndex === index ? { ...item, likes: item.likes + (item.liked ? -1 : 1), liked: !item.liked } : item));
      return;
    }
    if (likingReviewIds.includes(review.id)) return;
    setLikingReviewIds((current) => [...current, review.id as string]);
    try {
      const result = await toggleReviewLike(review.id);
      if (result.error) return;
      setReviews((current) => current.map((item, itemIndex) => itemIndex === index ? { ...item, likes: result.count, liked: result.liked } : item));
    } finally {
      setLikingReviewIds((current) => current.filter((id) => id !== review.id));
    }
  };

  const openTripBrief = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const requestedMode = String(form.get("heroIntent") ?? "trip") as "trip" | "stay" | "car";
    const city = String(form.get("heroCity") ?? "open");
    const timing = String(form.get("heroTiming") ?? "flexible");
    if (!isAuthenticated) {
      try {
        window.sessionStorage.setItem("alpnile-pending-hero-brief", JSON.stringify({ mode: requestedMode, city, timing }));
      } catch {
        // Keep the login flow usable when browser storage is unavailable.
      }
      requestLogin("start a service request");
      return;
    }
    setHeroPrefill({ city, timing });
    setInquiryDraft({});
    setInquiryFormRevision((current) => current + 1);
    selectInquiryMode(requestedMode);
    if (requestedMode === "car") {
      setBookingOpen(true);
      requestAnimationFrame(() => document.getElementById("car-booking-form")?.scrollIntoView({ behavior: "smooth", block: "center" }));
      return;
    }
    document.getElementById("concierge")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const activeInquiry = inquiryModes.find((mode) => mode.key === inquiryMode) ?? inquiryModes[0];
  return (
    <main className="home-redesign">
      <HomeHero onSubmit={openTripBrief} secondaryHref="#categories" isAdmin={isAdmin} />

      <div className="home-redesign-body">
        <section className="home-redesign-section home-redesign-categories" id="categories">
          <SectionHeading eyebrow="Choose your way in" title="A complete Egypt, in chapters." description="Move from the big first idea to the details that make a journey feel personal." action={{ label: "See the Smart Guide", href: "/trip-planner" }} />
          <div className="home-category-grid">
            {categories.map((category) => (
              <Link key={category.title} href={category.href} className={"home-category-card home-tone-" + category.tone}>
                <Image className="home-category-image" src={category.image} alt={`${category.title} in Egypt`} fill sizes="(max-width: 760px) 100vw, 50vw" quality={50} />
                <div className="home-category-overlay" />
                <span className="home-category-icon"><Icon name={category.icon} size={19} /></span>
                <div className="home-category-content"><p>{category.label}</p><h3>{category.title}</h3><span>{category.description}</span></div>
                <span className="home-category-arrow"><Icon name="arrow" size={16} /></span>
              </Link>
            ))}
          </div>
        </section>

        {isAdmin ? <AdminWorkspaceSection /> : <section className="home-concierge-section" id="concierge">
          <div className="home-concierge-visual">
            <Image className="home-concierge-image" src={inquiryMode === "contact" ? "/alpnile-contact-studio-v2.webp" : "/alpnile-concierge-v2.webp"} alt="" fill sizes="(max-width: 980px) 100vw, 50vw" quality={50} />
            <div className="home-concierge-visual-overlay" />
            <div className="home-concierge-visual-caption"><span>ALPNILE CONCIERGE</span><strong>One thoughtful<br />conversation.</strong></div>
          </div>
          <div className="home-concierge-panel">
            <div className="home-concierge-intro"><p className="home-redesign-eyebrow">One form · every route</p><h2>{activeInquiry.title}</h2><p>Tell us the shape of the day you want. We will help turn the first idea into a clear next step.</p></div>
            <div className="home-concierge-tabs" role="tablist" aria-label="AlpNile request type">
              {inquiryModes.map((mode) => <button key={mode.key} type="button" role="tab" aria-selected={inquiryMode === mode.key} className={inquiryMode === mode.key ? "active" : ""} onClick={() => selectInquiryMode(mode.key)}>{mode.label}</button>)}
            </div>
            {authGateMessage && <p className="home-auth-gate-message" role="status">{authGateMessage}</p>}
            {isAuthenticated ? <form key={`inquiry-${inquiryFormRevision}`} className="home-concierge-form" onSubmit={submitInquiry}>
              <input name="website" className="form-honeypot" tabIndex={-1} autoComplete="off" aria-hidden="true" />
              <div className="home-concierge-form-head"><span>{activeInquiry.eyebrow}</span><strong>Request details</strong></div>
              <div className="home-concierge-row"><label>Full name<input name="name" type="text" defaultValue={inquiryDraft.name ?? ""} placeholder="Your name" autoComplete="name" required /></label><label>Email address<input name="email" type="email" defaultValue={inquiryDraft.email ?? ""} placeholder="you@example.com" autoComplete="email" required /></label></div>
              {inquiryMode === "trip" && <>
                <div className="home-concierge-row"><label>Where are you curious about?<StyledSelect name="destination" defaultValue={inquiryDraft.destination ?? (heroPrefill.city === "open" ? "luxor" : heroPrefill.city)} ariaLabel="Where are you curious about?"><option value="safaga">Safaga</option><option value="marsa-alam">Marsa Alam</option><option value="luxor">Luxor</option><option value="aswan">Aswan</option><option value="cairo">Cairo</option><option value="hurghada">Hurghada</option><option value="open">I am not sure yet</option></StyledSelect></label><label>Travel window<StyledSelect name="travelWindow" defaultValue={inquiryDraft.travelWindow ?? heroPrefill.timing} ariaLabel="Travel window"><option value="flexible">I am flexible</option><option value="soon">Next 30 days</option><option value="season">This season</option></StyledSelect></label></div>
                <div className="home-concierge-row"><label>Preferred date <span className="home-car-optional">optional</span><input name="travelDate" type="date" defaultValue={inquiryDraft.travelDate ?? ""} /></label><label>Travellers<StyledSelect name="travellers" defaultValue={inquiryDraft.travellers ?? "2"} ariaLabel="Travellers"><option value="1">1 traveller</option><option value="2">2 travellers</option><option value="3-4">3–4 travellers</option><option value="5+">5+ travellers</option></StyledSelect></label></div>
                <div className="home-concierge-row"><label>Travel style<StyledSelect name="travelStyle" defaultValue={inquiryDraft.travelStyle ?? "considered"} ariaLabel="Travel style"><option value="considered">Considered and slow</option><option value="culture">Culture and history</option><option value="adventure">Adventure and outdoors</option><option value="family">Family time</option></StyledSelect></label><span aria-hidden="true" /></div>
              </>}
              {inquiryMode === "stay" && <>
                <div className="home-concierge-row"><label>Preferred city<StyledSelect name="stayCity" defaultValue={inquiryDraft.stayCity ?? (heroPrefill.city === "open" ? "luxor" : heroPrefill.city)} ariaLabel="Preferred city"><option value="safaga">Safaga</option><option value="marsa-alam">Marsa Alam</option><option value="luxor">Luxor</option><option value="aswan">Aswan</option><option value="cairo">Cairo</option><option value="hurghada">Hurghada</option><option value="open">Open to ideas</option></StyledSelect></label><label>Guests<StyledSelect name="guests" defaultValue={inquiryDraft.guests ?? "2"} ariaLabel="Guests"><option value="1">1 guest</option><option value="2">2 guests</option><option value="3-4">3–4 guests</option><option value="5+">5+ guests</option></StyledSelect></label></div>
                <div className="home-concierge-row"><label>Check-in<input name="checkIn" type="date" defaultValue={inquiryDraft.checkIn ?? ""} required /></label><label>Check-out<input name="checkOut" type="date" defaultValue={inquiryDraft.checkOut ?? ""} required /></label></div>
              </>}
              {inquiryMode === "car" && <>
                <div className="home-concierge-row"><label>Pick-up city<StyledSelect name="pickup" defaultValue={inquiryDraft.pickup ?? (heroPrefill.city === "open" ? "cairo" : heroPrefill.city)} ariaLabel="Pick-up city"><option value="safaga">Safaga</option><option value="marsa-alam">Marsa Alam</option><option value="luxor">Luxor</option><option value="aswan">Aswan</option><option value="cairo">Cairo</option><option value="hurghada">Hurghada</option></StyledSelect></label><label>Pick-up date<input name="pickupDate" type="date" defaultValue={inquiryDraft.pickupDate ?? ""} required /></label></div>
                <div className="home-concierge-row"><label>Car type<StyledSelect name="carType" defaultValue={inquiryDraft.carType ?? "comfort"} ariaLabel="Car type"><option value="comfort">Comfort SUV</option><option value="van">Family van</option><option value="premium">Premium sedan</option></StyledSelect></label><label>With driver?<StyledSelect name="driver" defaultValue={inquiryDraft.driver ?? "yes"} ariaLabel="With driver?"><option value="yes">Yes, please</option><option value="no">No, self-drive</option></StyledSelect></label></div>
              </>}
              {inquiryMode === "market" && <>
                <div className="home-concierge-row"><label>What would you like?<StyledSelect name="product" defaultValue={inquiryDraft.product ?? "compass"} ariaLabel="What would you like?"><option value="compass">Brass Nile Compass</option><option value="field-notes">The Egypt Field Notes</option><option value="keepsake">Pharaonic Keepsake</option><option value="custom">Something else</option></StyledSelect></label><label>Quantity<StyledSelect name="quantity" defaultValue={inquiryDraft.quantity ?? "1"} ariaLabel="Quantity"><option value="1">1 item</option><option value="2">2 items</option><option value="3+">3+ items</option></StyledSelect></label></div>
                <div className="home-concierge-row"><label>Delivery country<input name="country" type="text" defaultValue={inquiryDraft.country ?? ""} placeholder="Country" required /></label><label>Preferred contact<StyledSelect name="contactPreference" defaultValue={inquiryDraft.contactPreference ?? "email"} ariaLabel="Preferred contact"><option value="email">Email</option><option value="whatsapp">WhatsApp</option></StyledSelect></label></div>
              </>}
              {inquiryMode === "contact" && <div className="home-concierge-row"><label>Topic<StyledSelect name="topic" defaultValue={inquiryDraft.topic ?? "general"} ariaLabel="Topic"><option value="general">General question</option><option value="trip">Trip planning</option><option value="stay">Villas and homes</option><option value="car">Tourist cars</option><option value="market">Travel products</option></StyledSelect></label><label>Best way to reach you<StyledSelect name="contactMethod" defaultValue={inquiryDraft.contactMethod ?? "email"} ariaLabel="Best way to reach you"><option value="email">Email</option><option value="phone">Phone</option><option value="whatsapp">WhatsApp</option></StyledSelect></label></div>}
              <label className="home-concierge-message">Your note<textarea name="message" rows={3} defaultValue={inquiryDraft.message ?? ""} placeholder={inquiryMode === "contact" ? "Tell us how we can help..." : "Anything else you want us to know?"} required /></label>
              <div className="home-concierge-actions"><button type="submit" disabled={inquirySubmitting} className="home-redesign-primary-button">{inquirySubmitting ? "Preparing WhatsApp…" : inquirySent ? "WhatsApp opened" : activeInquiry.button} <Icon name="arrow" size={16} /></button><button type="button" className="home-form-reset" onClick={(event) => resetInquiryForm(event.currentTarget.form)}>Clear all <span aria-hidden="true">↺</span></button></div>
              {inquirySubmitting && <p className="home-concierge-success" role="status">Saving your request…</p>}
              {inquirySent && <p className="home-concierge-success" role="status">Your request is ready in WhatsApp. Send the message to reach the AlpNile concierge team.</p>}
              {inquiryError && <p className="home-form-error" role="alert">{inquiryError}</p>}
            </form> : <AuthGate title="Your route starts with an account." description="Sign in before sending a request so we can keep your preferences, messages and WhatsApp follow-up together." onLogin={() => requestLogin("use the AlpNile concierge")} />}
          </div>
        </section>}

        <section className="home-redesign-section home-cities-section" id="cities">
          <SectionHeading eyebrow="Six cities · one living route" title="Where will you begin?" description="Each city opens a different door into Egypt — choose the light, rhythm or silence that fits your trip." action={{ label: "Explore all destinations", href: "/destinations" }} />
          <div className="home-city-grid">
            {cities.map((city, index) => (
              <Link key={city.name} href={city.href} className={"home-city-card home-city-card-" + (index + 1)}>
                <Image className="home-city-image" src={city.image} alt={`${city.name}, Egypt`} fill sizes="(max-width: 760px) 100vw, 50vw" quality={50} />
                <div className="home-city-overlay" />
                <div className="home-city-content"><p>{city.region}</p><h3>{city.name}</h3><span>{city.description}</span><b>Discover city <Icon name="arrow" size={14} /></b></div>
                <span className="home-city-index">0{index + 1}</span>
              </Link>
            ))}
          </div>
        </section>

        <section className="home-redesign-section home-trips-section" id="trips">
          <SectionHeading eyebrow="The days you will remember" title="Signature trips, thoughtfully made." description="Not a checklist. A point of view — built around atmosphere, timing and the people who make a place feel real." action={{ label: "See every experience", href: "/tours-experiences" }} />
          <div className="home-trip-category-grid" aria-label="Egypt trip categories">
            {tripCategories.map((category, index) => <Link key={category.key} href={category.href} className={`home-trip-category-card home-tone-${category.tone}`}>
              <span className="home-trip-category-card-image"><Image src={category.image} alt="" fill sizes="(max-width: 760px) 50vw, 25vw" quality={50} /></span>
              <span className="home-trip-category-card-overlay" />
              <span className="home-trip-category-card-top"><span className="home-trip-category-number">{String(index + 1).padStart(2, "0")}</span><span className="home-trip-category-icon"><Icon name={category.icon} size={17} /></span></span>
              <span className="home-trip-category-card-copy"><strong>{category.label}</strong><small>{category.detail}</small></span>
            </Link>)}
          </div>
        </section>

        <section className="home-stay-feature" id="stays">
          <div className="home-stay-feature-media"><Image className="home-stay-feature-image" src="/alpnile-stays-hotels-v2.webp" alt="" fill sizes="(max-width: 980px) 100vw, 50vw" quality={50} /></div>
          <div className="home-stay-feature-copy">
            <p className="home-redesign-eyebrow">Sleep somewhere with a story</p>
            <h2>Stay close<br /><em>to the feeling.</em></h2>
            <p>From heritage residences beside the Nile to private homes made for slow mornings, choose a place that becomes part of the journey.</p>
            <Link className="home-redesign-primary-button" href="/stays-hotels">Find your stay <Icon name="arrow" size={16} /></Link>
            <div className="home-stay-mini-list">{homes.map((home) => <Link key={home.name} href={home.href}><span className="home-stay-mini-image"><Image src={home.image} alt="" fill sizes="41px" quality={50} /></span><span><strong>{home.name}</strong><small>{home.place}</small></span><Icon name="arrow" size={13} /></Link>)}</div>
          </div>
        </section>

        <section className="home-redesign-section home-market-section" id="market">
          <div className="home-market-archive">
          <div className="home-market-archive-bg" aria-hidden="true"><Image className="home-market-archive-bg-image" src="/alpnile-artifacts-3d.webp" alt="" fill sizes="100vw" quality={50} /></div>
            <div className="home-market-archive-panel">
              <div className="home-market-archive-copy">
                <p className="home-market-chapter">01 <i /> 06 CHAPTERS</p>
                <p className="home-redesign-eyebrow">Bring the story home</p>
                <h2>Ancient<br /><em>Egypt.</em></h2>
                <p className="home-market-archive-lede">A civilization of visionaries, builders and believers who transformed the Nile into a legacy for eternity.</p>
                <p className="home-market-key-label">Key dates</p>
                <strong className="home-market-key-date">c. 3100 — 332 BC</strong>
                <button type="button" className="home-market-audio-control" onClick={toggleStoryAudio} aria-expanded={storyAudioOpen} aria-controls="alpnile-story-audio">
                  <span className="home-market-audio-icon">{storyAudioOpen ? "Ⅱ" : "▶"}</span>
                  <span><small>{storyAudioOpen ? "Now playing in AlpNile" : "Listen to the story"}</small><strong>Ancient Egypt · soundtrack</strong></span>
                  <Icon name="arrow" size={15} />
                </button>
                <div className={`home-market-audio-player ${storyAudioOpen ? "is-open" : ""}`} aria-hidden={!storyAudioOpen}>
                  {storyAudioOpen && <iframe ref={storyAudioFrameRef} id="alpnile-story-audio" className="home-market-audio-frame" title="Ancient Egypt soundtrack" src={marketSongEmbedUrl} allow="autoplay; encrypted-media; picture-in-picture" onLoad={() => sendStoryAudioCommand("playVideo")} />}
                </div>
                <Link className="home-redesign-primary-button home-market-archive-cta" href="/market">Explore the market <Icon name="arrow" size={15} /></Link>
              </div>
              <div className="home-market-archive-explore">
                <div className="home-market-explore-head"><div><p className="home-redesign-eyebrow">Objects with a sense of place</p><h3>Explore artifacts</h3></div><Link href="/market">View all <Icon name="arrow" size={13} /></Link></div>
                <div className="home-market-artifact-grid">
                  {products.map((product, index) => <Link key={product.name} href={product.href} className="home-market-artifact-card"><span className="home-market-artifact-number">0{index + 1}</span><div className="home-market-artifact-image"><Image src={product.image} alt="" fill sizes="(max-width: 760px) 100vw, 33vw" quality={50} /></div><span className="home-market-artifact-copy"><strong>{product.name}</strong><small>{product.detail}</small></span><Icon name="arrow" size={13} /></Link>)}
                </div>
                <p className="home-market-archive-note"><span /> Where the river became a kingdom, and stone learned to speak.</p>
              </div>
            </div>
          </div>
        </section>

        <section className="home-reviews-section" id="reviews" aria-labelledby="reviews-title">
          <div className="home-reviews-heading">
            <div>
              <p className="home-redesign-eyebrow">Stories from the route</p>
              <h2 id="reviews-title">The moments guests<br /><em>carry home.</em></h2>
              <p>Real notes from travellers who let the river shape the day around them.</p>
            </div>
            <span className="home-reviews-rating"><strong>4.9</strong><span>★★★★★<small>Trusted by curious travellers</small></span></span>
          </div>
          <div className={`home-reviews-layout ${isAdmin ? "home-reviews-layout-admin" : ""}`}>
            <div className="home-review-carousel" role="region" aria-roledescription="carousel" aria-label="Guest reviews">
              <div className="home-review-grid" key={reviewSlide} aria-live="polite">
              {visibleReviews.map((review, index) => (
                <article className={`home-review-card home-review-card-${index + 1}`} key={review.id ?? `${review.name}-${reviewStart + index}`}>
                  <div className="home-review-card-top"><span className="home-review-stars" aria-label={`${review.rating} out of 5 stars`}>{"★".repeat(review.rating)}</span><span className="home-review-card-actions">{review.status === "pending" && <span className="home-review-pending">Pending review</span>}<button type="button" className={`home-review-like ${review.liked ? "liked" : ""}`} onClick={() => void likeReview(review, reviewStart + index)} disabled={review.status === "pending" || Boolean(review.id && likingReviewIds.includes(review.id))} aria-label={review.status === "pending" ? "Review is awaiting moderation" : `${review.liked ? "Unlike" : "Like"} ${review.name}'s review — ${review.likes} likes`} aria-pressed={review.liked}><span aria-hidden="true">♥</span> {review.likes}</button></span></div>
                  <blockquote>“{review.quote}”</blockquote>
                  <div className="home-review-author"><Image src={review.avatar} alt={`${review.name} avatar`} width={48} height={48} sizes="48px" loading="lazy" /><span><strong>{review.name}</strong><small>{review.city} · {review.trip}</small></span></div>
                </article>
              ))}
              </div>
              {reviewPageCount > 1 && <div className="home-review-carousel-controls">
                <div className="home-review-carousel-count"><strong>{String(reviewSlide + 1).padStart(2, "0")}</strong><span>/ {String(reviewPageCount).padStart(2, "0")}</span><small>Guest notes</small></div>
                <div className="home-review-carousel-actions">
                  <button type="button" className="home-review-carousel-button previous" onClick={() => setReviewSlide((current) => (current - 1 + reviewPageCount) % reviewPageCount)} aria-label="Previous review page"><Icon name="arrow" size={16} /></button>
                  <div className="home-review-carousel-dots" role="tablist" aria-label="Review pages">{Array.from({ length: reviewPageCount }, (_, page) => <button type="button" key={page} role="tab" className={page === reviewSlide ? "active" : ""} aria-selected={page === reviewSlide} aria-label={`Show review page ${page + 1}`} onClick={() => setReviewSlide(page)} />)}</div>
                  <button type="button" className="home-review-carousel-button" onClick={() => setReviewSlide((current) => (current + 1) % reviewPageCount)} aria-label="Next review page"><Icon name="arrow" size={16} /></button>
                </div>
              </div>}
            </div>
            {!isAdmin && (isAuthenticated ? <form className="home-review-form" onSubmit={submitReview}>
              <input name="website" className="form-honeypot" tabIndex={-1} autoComplete="off" aria-hidden="true" />
              <div><p className="home-redesign-eyebrow">Leave a field note</p><h3>Share your<br /><em>Egypt story.</em></h3></div>
              <label>Your name<input name="name" required placeholder="Your name" /></label>
              <div className="home-review-form-row"><label>City / country<input name="city" required placeholder="Cairo, Egypt" /></label><label>Rating<StyledSelect name="rating" defaultValue="5" ariaLabel="Rating"><option value="5">5 · Exceptional</option><option value="4">4 · Beautiful</option><option value="3">3 · Good</option></StyledSelect></label></div>
              <label>Your journey<StyledSelect name="trip" defaultValue="Heritage & Nile escape" ariaLabel="Your journey"><option>Heritage &amp; Nile escape</option><option>Slow luxury in Upper Egypt</option><option>Red Sea days</option><option>Private villa stay</option></StyledSelect></label>
              <label>Your note<textarea name="review" required rows={4} placeholder="What made the journey memorable?" /></label>
              <button className="home-review-submit" type="submit" disabled={reviewSubmitting}>{reviewSubmitting ? "Saving note…" : "Submit for review"} <Icon name="arrow" size={15} /></button>
              {reviewSent && <p className="home-review-success" role="status">Thank you. Your field note is visible to you now and is waiting for AlpNile moderation.</p>}
              {reviewError && <p className="home-form-error" role="alert">{reviewError}</p>}
            </form> : <AuthGate title="Your story belongs to your account." description="Log in to publish a field note and keep your travel memories connected to your AlpNile profile." onLogin={() => requestLogin("share a field note")} />)}
          </div>
        </section>

        {!isAdmin && <section className="home-car-section" id="car-booking">
                  <div className="home-car-background" aria-hidden="true"><Image className="home-car-background-image" src="/alpnile-cars-v2.webp" alt="" fill sizes="100vw" quality={50} /></div>
          <div className="home-car-shade" aria-hidden="true" />
          <div className="home-car-content">
             <div className="home-car-copy"><p className="home-redesign-eyebrow">Your road, your rhythm</p><h2>Move through Egypt<br /><em>with ease.</em></h2><p>Book a comfortable tourist car and keep the day open for the moments that were not on the itinerary.</p><div className="home-car-points"><span><Icon name="car" size={16} /> Comfortable cars</span><span><Icon name="pin" size={16} /> Local route support</span><span><Icon name="spark" size={16} /> Flexible days</span></div><Link className="home-car-transport-link" href="/travel-transport">Explore Travel &amp; Transport</Link></div>
            <div className="home-car-booking-column">
              {!bookingOpen && <div className="home-car-booking-cta"><span className="home-car-booking-section-title">PRIVATE DRIVER · 24/7 SUPPORT</span><strong>Ready when your route is.</strong><p>Tell us where you are going and we will match you with the right car, timing and local support.</p><button type="button" className="home-redesign-primary-button home-whatsapp-button" onClick={openCarBooking}>Open car booking form <Icon name="arrow" size={16} /></button><small>Fast reply via WhatsApp · {whatsAppDisplayNumber}</small></div>}
            {bookingOpen && (isAuthenticated ? <form id="car-booking-form" className="home-car-booking-card" onSubmit={submitBooking}>
              <input name="website" className="form-honeypot" tabIndex={-1} autoComplete="off" aria-hidden="true" />
              <div className="home-car-booking-head"><span>CAR CONCIERGE / 01 · WHATSAPP BOOKING</span><strong>Reserve your ride</strong><p>Share the route and we will confirm the right car, driver and timing with you on WhatsApp.</p></div>
              <div className="home-car-booking-section"><span className="home-car-booking-section-title">Your details</span><div className="home-car-booking-row"><label>Full name<input name="name" type="text" value={bookingContact.name} onChange={(event) => setBookingContact((current) => ({ ...current, name: event.target.value }))} autoComplete="name" placeholder="Your full name" required /></label><label>WhatsApp number<input name="phone" type="tel" value={bookingContact.phone} onChange={(event) => setBookingContact((current) => ({ ...current, phone: event.target.value }))} autoComplete="tel" placeholder="+20 100 000 0000" required /></label></div><label>Email address <span className="home-car-optional">optional</span><input name="email" type="email" value={bookingContact.email} onChange={(event) => setBookingContact((current) => ({ ...current, email: event.target.value }))} autoComplete="email" placeholder="you@example.com" /></label></div>
              <div className="home-car-booking-section"><span className="home-car-booking-section-title">Route & timing</span><div className="home-car-booking-row"><label>Pick-up location<StyledSelect name="pickup" defaultValue="cairo" ariaLabel="Pick-up location" required>{bookingLocations.map(([value, label]) => <option key={value} value={label}>{label}</option>)}</StyledSelect></label><label>Drop-off location<StyledSelect name="dropoff" defaultValue="luxor" ariaLabel="Drop-off location" required>{bookingLocations.map(([value, label]) => <option key={value} value={label}>{label}</option>)}<option value="custom">Different location</option></StyledSelect></label></div><label>Drop-off details <span className="home-car-optional">hotel, airport or address</span><input name="dropoffDetails" type="text" placeholder="Hotel name or exact address" /></label><div className="home-car-booking-row home-car-booking-row-three"><label>Pick-up date<input name="pickupDate" type="date" required /></label><label>Pick-up time<input name="pickupTime" type="time" required /></label><label>Return date <span className="home-car-optional">optional</span><input name="returnDate" type="date" /></label></div><label>Return time <span className="home-car-optional">optional</span><input name="returnTime" type="time" /></label></div>
              <div className="home-car-booking-section"><span className="home-car-booking-section-title">Ride preferences</span><div className="home-car-booking-row"><label>Car type<StyledSelect name="carType" defaultValue="Comfort SUV" ariaLabel="Car type"><option>Comfort SUV</option><option>Family van</option><option>Premium sedan</option><option>Luxury minibus</option></StyledSelect></label><label>Passengers<StyledSelect name="passengers" defaultValue="2 passengers" ariaLabel="Passengers"><option>1 passenger</option><option>2 passengers</option><option>3–4 passengers</option><option>5–7 passengers</option><option>8+ passengers</option></StyledSelect></label></div><div className="home-car-booking-row"><label>Driver<StyledSelect name="driver" defaultValue="Private driver" ariaLabel="Driver"><option>Private driver</option><option>Airport meet &amp; greet</option><option>Self-drive request</option></StyledSelect></label><label>Luggage<StyledSelect name="luggage" defaultValue="1–2 bags" ariaLabel="Luggage"><option>No luggage</option><option>1–2 bags</option><option>3–5 bags</option><option>Large luggage</option></StyledSelect></label></div><fieldset className="home-car-extras"><legend>Helpful extras</legend><label><input type="checkbox" name="extras" value="Child seat" /> Child seat</label><label><input type="checkbox" name="extras" value="Wi-Fi" /> Wi-Fi</label><label><input type="checkbox" name="extras" value="Bilingual guide" /> Bilingual guide</label></fieldset><label>Notes <span className="home-car-optional">optional</span><textarea name="notes" rows={2} placeholder="Flight number, accessibility needs or anything else..." /></label></div>
              <div className="home-car-booking-actions"><button type="submit" disabled={bookingSubmitting} className="home-redesign-primary-button home-whatsapp-button"><span className="home-whatsapp-mark">◌</span>{bookingSubmitting ? "Saving request…" : bookingSent ? "Choose a WhatsApp admin" : "Continue in WhatsApp"} <Icon name="arrow" size={16} /></button><button type="button" className="home-form-reset" onClick={resetBookingForm}>Clear form &amp; close <span aria-hidden="true">↺</span></button></div>
              {bookingSent && <p className="home-car-success" role="status">Your booking details are ready in WhatsApp. Send the message to complete the request.</p>}
              {bookingError && <p className="home-form-error" role="alert">{bookingError}</p>}
            </form> : <AuthGate title="Reserve your ride with a traveler account." description="Log in before booking so your route details and WhatsApp confirmation stay connected to you." onLogin={() => requestLogin("reserve a car")} />)}
            </div>
          </div>
        </section>}

      </div>
      <WhatsAppContactChooser open={Boolean(whatsappChooserMessage)} message={whatsappChooserMessage} context={whatsappChooserContext} onClose={() => setWhatsappChooserMessage("")} />
    </main>
  );
}
