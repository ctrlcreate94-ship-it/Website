import React, { useEffect, useLayoutEffect, useRef, useState } from "react";

const BASE_URL = import.meta.env.BASE_URL;
const INSTAGRAM_URL = "https://www.instagram.com/parivaarphotography/";
const FACEBOOK_URL = "https://www.facebook.com/ParivaarPhotography";
const PHONE_NUMBER = "081 486 8063";
const PHONE_LINK = "tel:+27814868063";
const WHATSAPP_LINK = "https://wa.me/27814868063";
const EMAIL_ADDRESS = "photography@parivaar.co.za";
const CONTACT_API_URL = import.meta.env.VITE_CONTACT_API_URL || (import.meta.env.DEV ? "/api" : "https://www.parivaar.co.za/api");
const EMAIL_LINK = `mailto:${EMAIL_ADDRESS}`;
const PORTFOLIO_API_URL = import.meta.env.DEV
  ? "/api/portfolio"
  : `${CONTACT_API_URL.replace(/\/$/, "")}/portfolio`;
const PAGE_TRANSITION_KEY = "parivaar-page-transition";
const PAGE_TRANSITION_MS = 850;
const PAGE_ORDER = ["home", "portfolio", "reviews", "photography", "prints", "catering", "diary", "contact"];

function pageFromPath(pathname) {
  if (pathname.endsWith("/portfolio.html")) return "portfolio";
  if (pathname.endsWith("/reviews.html")) return "reviews";
  if (pathname.endsWith("/packages.html")) return "photography";
  if (pathname.endsWith("/prints.html")) return "prints";
  if (pathname.endsWith("/catering.html")) return "catering";
  if (pathname.endsWith("/the-dharma-diary.html")) return "diary";
  if (pathname.endsWith("/contact.html")) return "contact";
  return "home";
}

const portfolioProjects = [
  {
    id: "public-portfolio",
    title: "Selected moments",
    category: "Public portfolio",
    description: "A collection of celebrations and moments worth remembering.",
    images: [],
  },
];

const services = [
  {
    number: "01",
    title: "Event photography",
    description:
      "Thoughtful images of the people, atmosphere and details that make your event yours.",
    audience: "For people planning a celebration or gathering.",
    planning: "Discuss timing, coverage and final deliverables before booking.",
  },
  {
    number: "02",
    title: "Event videography",
    description:
      "Moving images to help you revisit the feeling and story of your event.",
    audience: "For people who want to remember more than a still frame can hold.",
    planning: "Talk through the moments you want captured and the finished film.",
  },
];

export function ArrowIcon({ diagonal = false }) {
  return (
    <svg
      aria-hidden="true"
      className={diagonal ? "arrow-icon arrow-icon--diagonal" : "arrow-icon"}
      viewBox="0 0 20 20"
      fill="none"
    >
      <path d="M3.5 10h12m-5-5 5 5-5 5" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}

function Brand({ footer = false }) {
  return (
    <a className={`brand${footer ? " brand--footer" : ""}`} href={BASE_URL} aria-label="Parivaar Photography, home">
      <img className="brand__logo" src={`${BASE_URL}images/ParivaarLogo-transparent.png`} alt="" fetchpriority="high" />
    </a>
  );
}

function SplashScreen() {
  return (
    <div className="splash-screen" role="status" aria-label="Loading Parivaar Photography">
      <div className="splash-screen__mark">
        <span className="splash-screen__ring" aria-hidden="true" />
        <img className="splash-screen__logo" src={`${BASE_URL}images/ParivaarLogo-transparent.png`} alt="" />
      </div>
    </div>
  );
}

function PageTransition() {
  const [phase, setPhase] = useState(() => {
    try {
      return window.sessionStorage.getItem(PAGE_TRANSITION_KEY) ? "entering" : "idle";
    } catch {
      return "idle";
    }
  });
  const [direction, setDirection] = useState(() => {
    try {
      const saved = JSON.parse(window.sessionStorage.getItem(PAGE_TRANSITION_KEY) || "null");
      return saved?.direction === "left" ? "left" : "right";
    } catch {
      return "right";
    }
  });
  const leaving = useRef(false);

  useLayoutEffect(() => {
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const duration = reducedMotion ? 0 : PAGE_TRANSITION_MS;
    // Keep the incoming page covered while React mounts, preventing a white flash between documents.
    window.__parivaarTransitionStyle?.remove();
    delete window.__parivaarTransitionStyle;
    let enterTimer;
    if (phase === "entering") {
      try { window.sessionStorage.removeItem(PAGE_TRANSITION_KEY); } catch { /* Storage can be unavailable in private browsing. */ }
      enterTimer = window.setTimeout(() => setPhase("idle"), duration);
    }

    const handleNavigation = (event) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || leaving.current) return;
      const anchor = event.target instanceof Element ? event.target.closest("a[href]") : null;
      if (!anchor || anchor.hasAttribute("download") || anchor.target === "_blank") return;
      // Logo clicks return through the site's landing screen without the page slide.
      if (anchor.classList.contains("brand")) return;

      const destination = new URL(anchor.href, window.location.href);
      if (destination.origin !== window.location.origin || (destination.pathname === window.location.pathname && destination.search === window.location.search)) return;
      event.preventDefault();
      leaving.current = true;
      if (!duration) {
        window.location.assign(destination.href);
        return;
      }
      const currentIndex = PAGE_ORDER.indexOf(pageFromPath(window.location.pathname));
      const destinationIndex = PAGE_ORDER.indexOf(pageFromPath(destination.pathname));
      const nextDirection = destinationIndex >= currentIndex ? "right" : "left";
      setDirection(nextDirection);
      try { window.sessionStorage.setItem(PAGE_TRANSITION_KEY, JSON.stringify({ direction: nextDirection })); } catch { /* Continue navigation without the enter animation. */ }
      setPhase("leaving");
      window.setTimeout(() => window.location.assign(destination.href), duration);
    };

    document.addEventListener("click", handleNavigation);
    return () => {
      window.clearTimeout(enterTimer);
      document.removeEventListener("click", handleNavigation);
    };
  }, []);

  return (
    <div
      className={`page-transition-curtain${phase === "idle" ? "" : ` is-${phase}`} is-${direction}`}
      aria-hidden="true"
    >
      <img className="page-transition-curtain__logo" src={`${BASE_URL}images/ParivaarLogo-transparent.png`} alt="" />
    </div>
  );
}

function Header({ page = "home" }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [portalNoticeOpen, setPortalNoticeOpen] = useState(false);

  const closeMenu = () => setMenuOpen(false);

  useEffect(() => {
    if (!menuOpen) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === "Escape") closeMenu();
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [menuOpen]);

  useEffect(() => {
    if (!portalNoticeOpen) return undefined;
    const handlePortalKey = (event) => {
      if (event.key === "Escape") setPortalNoticeOpen(false);
    };
    document.addEventListener("keydown", handlePortalKey);
    return () => document.removeEventListener("keydown", handlePortalKey);
  }, [portalNoticeOpen]);

  const pageLinks = [
    { id: "home", label: "Home", href: page === "home" ? "#home" : `${BASE_URL}#home` },
    { id: "portfolio", label: "Portfolio", file: "portfolio.html", anchor: "portfolio" },
    { id: "reviews", label: "Reviews", file: "reviews.html", anchor: "reviews" },
    { id: "photography", label: "Photography", file: "packages.html", anchor: "packages" },
    { id: "prints", label: "Prints", file: "prints.html", anchor: "prints" },
    { id: "catering", label: "Catering", file: "catering.html", anchor: "catering" },
    { id: "diary", label: "The Dharma Diary", file: "the-dharma-diary.html", anchor: "diary" },
    { id: "contact", label: "Contact", file: "contact.html", anchor: "contact" },
  ];
  const contactHref = page === "contact" ? "#contact" : `${BASE_URL}contact.html`;

  return (
    <>
      <PageTransition />
      {portalNoticeOpen && (
        <div className="portal-notice-backdrop" onMouseDown={(event) => event.target === event.currentTarget && setPortalNoticeOpen(false)}>
          <section className="portal-notice" role="dialog" aria-modal="true" aria-labelledby="portal-notice-title">
            <p className="eyebrow">PARIVAAR CLOUD</p>
            <h2 id="portal-notice-title">Admin portal coming soon</h2>
            <p>The connection to the Parivaar Cloud server will be added here.</p>
            <button className="button" type="button" autoFocus onClick={() => setPortalNoticeOpen(false)}>Close</button>
          </section>
        </div>
      )}
      <header className="site-header" id="site-top">
      <div className="header-inner">
        <Brand />
        <button
          className="menu-toggle"
          type="button"
          aria-expanded={menuOpen}
          aria-controls="primary-navigation"
          onClick={() => setMenuOpen((open) => !open)}
        >
          <span>{menuOpen ? "Close" : "Menu"}</span>
          <span className={`menu-toggle__icon${menuOpen ? " is-open" : ""}`} aria-hidden="true">
            <i />
            <i />
          </span>
        </button>
        <nav
          className={`main-nav${menuOpen ? " main-nav--open" : ""}`}
          id="primary-navigation"
          aria-label="Main navigation"
          onClick={(event) => {
            if (event.target === event.currentTarget) closeMenu();
          }}
        >
          {pageLinks.map((item) => <a href={item.id === "home" ? item.href : `${BASE_URL}${item.file}${page === item.id ? `#${item.anchor}` : ""}`} onClick={closeMenu} key={item.id}>{item.label}</a>)}
          <a className="button button--small main-nav__enquire" href={contactHref} onClick={closeMenu}>Enquire now <ArrowIcon diagonal /></a>
        </nav>
        <a className="button button--small header-cta" href={contactHref}>
          Enquire now <ArrowIcon diagonal />
        </a>
        <button className="button button--small header-portal" type="button" onClick={() => setPortalNoticeOpen(true)}>Admin Portal</button>
      </div>
      </header>
    </>
  );
}

function PhotoPlaceholder({ item, hero = false }) {
  return (
    <div
      className={`photo-placeholder photo-placeholder--${item.tone} photo-placeholder--${item.shape}${hero ? " photo-placeholder--hero" : ""}`}
      role={item.image ? undefined : "img"}
      aria-label={item.image ? undefined : `Portfolio image placeholder: ${item.label}`}
    >
      <span className="photo-placeholder__sun" aria-hidden="true" />
      <span className="photo-placeholder__landscape" aria-hidden="true" />
      <span className="photo-placeholder__caption">
        <span className="photo-placeholder__caption-title">{item.label}</span>
        <span className="photo-placeholder__caption-note">Approved photo goes here</span>
      </span>
    </div>
  );
}

export function usePublishedPortfolioImages(enabled = true) {
  const [publishedImages, setPublishedImages] = useState([]);

  useEffect(() => {
    if (!enabled) return undefined;
    let active = true;
    const loadImages = async () => {
      try {
        const response = await fetch(PORTFOLIO_API_URL, { cache: "no-store" });
        if (!response.ok) throw new Error("The public portfolio could not be loaded.");
        const images = await response.json();
        if (!active || !Array.isArray(images)) return;

        const mediaOrigin = import.meta.env.DEV
          ? window.location.origin
          : new URL(CONTACT_API_URL, window.location.origin).origin;
        setPublishedImages(images.map((image) => ({
          ...image,
          image: new URL(image.image, mediaOrigin).href,
        })));
      } catch {
        if (active) setPublishedImages([]);
      }
    };

    const refreshWhenVisible = () => {
      if (document.visibilityState === "visible") void loadImages();
    };
    void loadImages();
    const refreshTimer = window.setInterval(loadImages, 30000);
    window.addEventListener("focus", refreshWhenVisible);
    document.addEventListener("visibilitychange", refreshWhenVisible);

    return () => {
      active = false;
      window.clearInterval(refreshTimer);
      window.removeEventListener("focus", refreshWhenVisible);
      document.removeEventListener("visibilitychange", refreshWhenVisible);
    };
  }, [enabled]);

  return publishedImages;
}

function PortfolioCard({ item, index }) {
  return (
    <figure className={`portfolio-card portfolio-card--${index + 1}`}>
      <a
        className="portfolio-card__link"
        href={item.image}
        target="_blank"
        rel="noreferrer"
        aria-label={`View ${item.label}`}
      >
        <img
          className="portfolio-card__image"
          src={item.image}
          alt={item.alt}
          loading="lazy"
          decoding="async"
        />
      </a>
      <figcaption className="portfolio-card__caption">
        <span>{item.label}</span>
        <span className="portfolio-card__index">0{index + 1}</span>
      </figcaption>
    </figure>
  );
}

function Hero() {
  const heroImage = `${BASE_URL}images/ImagesToUse/IMG4.jpeg`;
  const heroItem = {
    label: "Newlyweds in traditional Indian attire",
    alt: "Newlyweds in traditional Indian attire sharing a joyful moment outdoors beneath leafy trees.",
    image: heroImage,
    tone: "olive",
    shape: "arch",
  };

  return (
    <section className="hero section-wrap" id="home" aria-labelledby="hero-title">
      <div className="hero__copy">
        <p className="eyebrow"><span className="eyebrow__line" />Family celebrations</p>
        <h1 id="hero-title">Every celebration,<br /><em>a living heirloom.</em></h1>
        <p className="hero__intro">
          From the first ceremony to the final dance, we preserve the colour, warmth and togetherness of your story.
        </p>
        <a className="button" href={`${BASE_URL}contact.html`}>
          Plan your celebration <ArrowIcon />
        </a>
        <span className="hero__note">Rooted in tradition. Yours in every frame.</span>
      </div>
      <div className="hero__visual">
        {heroItem.image ? (
          <img
            className="hero__image"
            src={heroItem.image}
            alt={heroItem.alt}
            fetchpriority="high"
            decoding="async"
          />
        ) : (
          <PhotoPlaceholder item={heroItem} hero />
        )}
        <div className="hero__stamp" aria-hidden="true">
          <span>Stories</span>
          <span>in every</span>
          <span>frame</span>
        </div>
        <span className="hero__visual-index" aria-hidden="true">01 / 09</span>
      </div>
      <a className="hero__scroll" href="#portfolio">
        <span>Scroll to explore</span><span className="hero__scroll-line" aria-hidden="true" />
      </a>
    </section>
  );
}

function Portfolio({ compact = false, images }) {
  const fetchedImages = usePublishedPortfolioImages(images === undefined);
  const publishedImages = images ?? fetchedImages;

  const projects = portfolioProjects.map((project) => ({
    ...project,
    images: publishedImages,
  }));

  return (
    <>
      {(compact ? projects.slice(0, 1) : projects).map((project, projectIndex) => {
        const items = compact ? project.images.slice(0, 3) : project.images;

        return (
          <section
            className="portfolio section-wrap section-space"
            id={projectIndex === 0 ? "portfolio" : undefined}
            aria-labelledby={`${project.id}-title`}
            key={project.id}
          >
            <div className="section-heading">
              <div>
                <p className="eyebrow"><span className="eyebrow__line" /> {project.category}</p>
                <h2 id={`${project.id}-title`}>{project.title}</h2>
              </div>
              {project.description && <p className="section-heading__aside">{project.description}</p>}
            </div>
            <div className="portfolio-grid">
              {items.length ? items.map((item, index) => (
                <PortfolioCard item={item} index={index} key={item.id} />
              )) : (
                <p className="portfolio-empty-message">New photos will appear here when they are added to the server’s public portfolio folder.</p>
              )}
            </div>
            {compact && (
              <div className="portfolio__bottom">
                <span>01 — {String(items.length).padStart(2, "0")}</span>
                <a className="text-link" href={`${BASE_URL}portfolio.html`}>
                  Explore the full portfolio <ArrowIcon diagonal />
                </a>
              </div>
            )}
          </section>
        );
      })}
    </>
  );
}

function About() {
  return (
    <section className="about section-space" id="about" aria-labelledby="about-title">
      <div className="about__inner section-wrap">
        <div className="about__eyebrow">
          <p className="eyebrow"><span className="eyebrow__line" /> A little about us</p>
        </div>
        <div className="about__portrait">
          <img src={`${BASE_URL}images/about-wedding-hands.jpg`} alt="Close-up of the couple’s hands with wedding jewelry and henna during the ceremony" loading="lazy" />
        </div>
        <div className="about__body">
          <h2 id="about-title">Celebrations with<br />soul, captured with <em>care.</em></h2>
          <p>
            Parivaar Photography tells South African celebrations with an eye for
            Indian colour, intergenerational connection and the beautiful in-between moments.
          </p>
          <p className="about__placeholder">
            We photograph the quiet aarti, a burst of laughter, the embrace after the vows
            and every detail you put your heart into.
          </p>
          <a className="text-link" href={INSTAGRAM_URL} target="_blank" rel="noreferrer">
            Get to know our work <ArrowIcon diagonal />
          </a>
        </div>
        <div className="about__ornament" aria-hidden="true">
          <span>present</span>
          <span>in the</span>
          <span>moment</span>
        </div>
      </div>
    </section>
  );
}

function Services() {
  return (
    <section className="services section-wrap section-space" id="services" aria-labelledby="services-title">
      <div className="services__intro">
        <p className="eyebrow"><span className="eyebrow__line" /> Our craft</p>
        <h2 id="services-title">Every ritual.<br /><em>Every emotion.</em></h2>
        <p>
          Ceremony coverage, family portraits and celebration films, thoughtfully planned
          around the rhythm of your occasion.
        </p>
      </div>
      <div className="services-list">
        {services.map((service) => (
          <article className="service-item" key={service.number}>
            <span className="service-item__number">{service.number}</span>
            <div className="service-item__content">
              <h3>{service.title}</h3>
              <p>{service.description}</p>
              <p className="service-item__detail"><strong>A good fit:</strong> {service.audience}</p>
              <p className="service-item__detail"><strong>Planning:</strong> {service.planning}</p>
            </div>
            <a className="service-item__link" href={`${BASE_URL}contact.html`} aria-label={`Enquire about ${service.title}`}>
              <ArrowIcon diagonal />
            </a>
          </article>
        ))}
        <p className="services-list__note">Contact us to discuss your photography needs.</p>
      </div>
    </section>
  );
}

function Process() {
  const steps = [
    { number: "01", title: "Share your story", text: "Tell us about the families, traditions and moments that matter most." },
    { number: "02", title: "Shape the day", text: "We map the ceremonies and timeframes so nothing meaningful gets missed." },
    { number: "03", title: "Treasure the memory", text: "Receive your finished photographs and film, ready to share across generations." },
  ];

  return (
    <section className="process section-space" aria-labelledby="process-title">
      <div className="process__inner section-wrap">
        <div className="process__heading">
          <p className="eyebrow"><span className="eyebrow__line" /> From hello to keepsake</p>
          <h2 id="process-title">A simple way<br />to <em>begin.</em></h2>
        </div>
        <div className="process__steps">
          {steps.map((step) => (
            <article className="process-step" key={step.number}>
              <span className="process-step__number">{step.number}</span>
              <h3>{step.title}</h3>
              <p>{step.text}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function Instagram() {
  return (
    <section className="instagram section-wrap section-space" aria-labelledby="instagram-title">
      <div className="instagram__mark" aria-hidden="true">ig</div>
      <div className="instagram__copy">
        <p className="eyebrow"><span className="eyebrow__line" /> Follow along</p>
        <h2 id="instagram-title">More moments,<br /><em>over on Instagram.</em></h2>
      </div>
      <a className="button button--outline" href={INSTAGRAM_URL} target="_blank" rel="noreferrer">
        @parivaarphotography <ArrowIcon diagonal />
      </a>
    </section>
  );
}

function KindWords() {
  return (
    <section className="kind-words section-space" aria-label="Our approach">
      <div className="kind-words__inner section-wrap">
        <p className="eyebrow"><span className="eyebrow__line" /> Our approach</p>
        <blockquote>
          “Not only how the celebration looked,
          but how its blessings felt to carry.”
        </blockquote>
        <p className="kind-words__client">Parivaar Photography <span>Honest stories, thoughtfully told</span></p>
        <a className="kind-words__reviews-link" href={`${BASE_URL}reviews.html`}>Read our Google reviews <ArrowIcon diagonal /></a>
      </div>
    </section>
  );
}

function ContactForm() {
  const [submissionStatus, setSubmissionStatus] = useState("idle");
  const [submissionError, setSubmissionError] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);
    const payload = Object.fromEntries(formData);
    setSubmissionError("");
    setSubmissionStatus("sending");

    try {
      const response = await fetch(`${CONTACT_API_URL.replace(/\/$/, "")}/contact`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          "X-Requested-With": "parivaarcloud",
        },
        body: JSON.stringify(payload),
      });
      const result = await response.json().catch(() => ({}));

      if (!response.ok || result.success !== true) {
        throw new Error(result.error || "The email service could not send your enquiry.");
      }

      form.reset();
      setSubmissionStatus("success");
    } catch (error) {
      setSubmissionError(error instanceof Error ? error.message : "Please try again or email us directly.");
      setSubmissionStatus("error");
    }
  }

  return (
    <form className="contact-form" id="contact-form" onSubmit={handleSubmit}>
      <div className="contact-form__heading">
        <span>01 / Enquiry</span>
        <p>Tell us what you’re planning. Sending an enquiry does not confirm a booking.</p>
      </div>
      <div className="form-grid">
        <label className="form-field">
          <span>Name <i>*</i></span>
          <input autoComplete="name" name="name" placeholder="Your name" required />
        </label>
        <label className="form-field">
          <span>Email <i>*</i></span>
          <input autoComplete="email" name="email" type="email" placeholder="you@example.com" required />
        </label>
        <label className="form-field">
          <span>Phone <small>(optional)</small></span>
          <input autoComplete="tel" name="phone" type="tel" placeholder="Your number" />
        </label>
        <label className="form-field">
          <span>Photography needs <i>*</i></span>
          <select name="needs" defaultValue="" required>
            <option value="" disabled>Select one</option>
            <option>Event photography</option>
            <option>Event videography</option>
            <option>Photography and videography</option>
            <option>Prints</option>
            <option>Catering</option>
            <option>The Dharma Diary</option>
            <option>Something else — please ask</option>
          </select>
        </label>
        <label className="form-field form-field--wide">
          <span>Your message <i>*</i></span>
          <textarea name="message" rows="3" placeholder="A little about the occasion and what you have in mind..." required />
        </label>
        <label className="contact-form__honeypot" aria-hidden="true">
          Leave this field empty
          <input name="company" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      <div className="contact-form__footer">
        <p className={`contact-form__status contact-form__status--${submissionStatus}`} aria-live="polite" role="status">
          {(submissionStatus === "success" || submissionStatus === "error" || submissionStatus === "activation") && (
            <svg className="contact-form__status-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              {submissionStatus === "success" ? (
                <path className="contact-form__status-mark contact-form__status-mark--check" d="m5 12 4 4L19 6" />
              ) : (
                <path className="contact-form__status-mark contact-form__status-mark--cross" d="m7 7 10 10M17 7 7 17" />
              )}
            </svg>
          )}
          <span>
            {submissionStatus === "sending" && "Sending your enquiry..."}
            {submissionStatus === "success" && "Thanks, your enquiry has been submitted. We’ll be in touch soon."}
            {submissionStatus === "error" && `${submissionError} If it continues, email ${EMAIL_ADDRESS}.`}
            {submissionStatus === "idle" && "Your enquiry will be sent directly from this form."}
          </span>
        </p>
        <button className="button" type="submit" disabled={submissionStatus === "sending"}>
          {submissionStatus === "sending" ? "Sending..." : "Send an enquiry"} <ArrowIcon />
        </button>
      </div>
    </form>
  );
}

export function Contact() {
  return (
    <section className="contact section-space" id="contact" aria-labelledby="contact-title">
      <div className="contact__inner section-wrap">
        <div className="contact__intro" id="contact-intro">
          <p className="eyebrow"><span className="eyebrow__line" /> Begin your celebration</p>
          <h2 id="contact-title">A day to honour.<br />A story to <em>keep.</em></h2>
          <p className="contact__lead">Planning a wedding, engagement or family celebration? Tell us where the story begins.</p>
          <div className="contact-details">
            <a href={PHONE_LINK} aria-label={`Call Parivaar Photography at ${PHONE_NUMBER}`}>
              <span>Call us</span>
              <strong>{PHONE_NUMBER}</strong>
              <ArrowIcon diagonal />
            </a>
            <a href={EMAIL_LINK}>
              <span>Email us</span>
              <strong>{EMAIL_ADDRESS}</strong>
              <ArrowIcon diagonal />
            </a>
          </div>
          <div className="contact-service-area">
            <span>Location &amp; service area</span>
            <p>Available across South Africa, with travel arrangements available by request.</p>
          </div>
          <div className="contact__social">
            <p>A message can also be sent on WhatsApp, Facebook or Instagram.</p>
            <a className="contact__instagram" href={INSTAGRAM_URL} target="_blank" rel="noreferrer">
              <svg className="contact__social-logo" viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="3.2" y="3.2" width="17.6" height="17.6" rx="5" stroke="currentColor" strokeWidth="1.7" /><circle cx="12" cy="12" r="4" stroke="currentColor" strokeWidth="1.7" /><circle cx="17.7" cy="6.5" r="1.1" fill="currentColor" /></svg>
              <span>Instagram</span><ArrowIcon diagonal />
            </a>
            <a className="contact__instagram" href={FACEBOOK_URL} target="_blank" rel="noreferrer">
              <svg className="contact__social-logo" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M13.5 21v-8h2.7l.4-3h-3.1V8c0-.9.3-1.5 1.6-1.5h1.6V3.8c-.3 0-1.3-.1-2.5-.1-2.5 0-4.2 1.5-4.2 4.3V10H7v3h3v8h3.5z" /></svg>
              <span>Facebook</span><ArrowIcon diagonal />
            </a>
            <a className="contact__whatsapp" href={WHATSAPP_LINK} target="_blank" rel="noreferrer">
              <svg className="contact__social-logo" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path d="M20.4 11.7a8.4 8.4 0 0 1-12.5 7.4L3 20.4l1.3-4.8a8.4 8.4 0 1 1 16.1-3.9Z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
                <path d="M8.2 7.9c.3-.5.6-.5.9-.5h.5c.2 0 .4.1.5.4l.8 1.8c.1.2.1.4 0 .6l-.6.8c-.2.2-.2.4 0 .6.5.9 1.2 1.6 2.1 2.1.2.1.4.1.6-.1l.8-1c.2-.2.4-.2.6-.1l1.7.8c.3.1.4.3.4.5 0 .3-.2 1.2-.8 1.7-.6.5-1.4.8-2.3.6-1-.2-2.2-.7-3.5-1.8-1.1-.9-1.9-2-2.3-3.1-.4-1.1 0-2.2.6-2.9Z" fill="currentColor" />
              </svg>
              WhatsApp us <ArrowIcon diagonal />
            </a>
          </div>
        </div>
        <ContactForm />
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="site-footer">
      <div className="site-footer__inner section-wrap">
        <Brand footer />
        <p className="site-footer__tagline">Tradition. Family. Forever.</p>
        <nav className="footer-links" aria-label="Footer links">
          <a className="footer-link--contact" href={PHONE_LINK} aria-label={`Call Parivaar Photography at ${PHONE_NUMBER}`}>Call {PHONE_NUMBER}</a>
          <a className="footer-link--contact" href={EMAIL_LINK}>Email</a>
          <a className="footer-link--social" href={WHATSAPP_LINK} target="_blank" rel="noreferrer">WhatsApp <ArrowIcon diagonal /></a>
          <a className="footer-link--social" href={INSTAGRAM_URL} target="_blank" rel="noreferrer">Instagram <ArrowIcon diagonal /></a>
          <a className="footer-link--social" href={FACEBOOK_URL} target="_blank" rel="noreferrer">Facebook <ArrowIcon diagonal /></a>
        </nav>
        <p className="site-footer__copyright">© {new Date().getFullYear()} Parivaar Photography</p>
      </div>
      <button
        className="back-to-top"
        type="button"
        aria-label="Back to top"
        onClick={() => window.scrollTo({
          top: 0,
          behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
        })}
      >
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none">
          <path d="M12 19V5m-6 6 6-6 6 6" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
    </footer>
  );
}

export function useScrollReveal() {
  useEffect(() => {
    if (!("IntersectionObserver" in window)) return;

    let previousScrollY = window.scrollY;
    let scrollDirection = "down";
    const selector = "main > section > *, main > section .service-item, main > section .process-step, main > section .portfolio-card, main > section .package-card";
    const targets = new Set();
    const sectionTargetCounts = new Map();
    const handleScroll = () => {
      const currentScrollY = window.scrollY;
      if (currentScrollY !== previousScrollY) {
        scrollDirection = currentScrollY > previousScrollY ? "down" : "up";
        previousScrollY = currentScrollY;
      }
    };

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.dataset.scrollDirection = scrollDirection;
            entry.target.classList.add("is-visible");
          } else {
            entry.target.classList.remove("is-visible");
          }
        });
      },
      { threshold: 0.12 },
    );

    const observeTarget = (target) => {
      if (targets.has(target)) return;
      targets.add(target);
      const section = target.closest("main > section");
      const index = sectionTargetCounts.get(section) ?? 0;
      sectionTargetCounts.set(section, index + 1);
      target.classList.add("scroll-reveal");
      target.dataset.scrollSide = index % 2 === 0 ? "left" : "right";
      target.style.setProperty("--scroll-reveal-delay", `${(index % 2) * 120}ms`);
      observer.observe(target);
    };
    const scanNode = (node) => {
      if (!(node instanceof Element)) return;
      if (node.matches(selector)) observeTarget(node);
      node.querySelectorAll(selector).forEach(observeTarget);
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    document.querySelectorAll(selector).forEach(observeTarget);
    const mutationObserver = new MutationObserver((records) => {
      records.forEach((record) => record.addedNodes.forEach(scanNode));
    });
    const main = document.querySelector("main");
    if (main) mutationObserver.observe(main, { childList: true, subtree: true });

    return () => {
      observer.disconnect();
      mutationObserver.disconnect();
      window.removeEventListener("scroll", handleScroll);
      targets.forEach((target) => {
        target.classList.remove("scroll-reveal", "is-visible");
        delete target.dataset.scrollDirection;
        delete target.dataset.scrollSide;
        target.style.removeProperty("--scroll-reveal-delay");
      });
    };
  }, []);
}

export default function App() {
  const [showSplash, setShowSplash] = useState(() => {
    try {
      // A slide into Home should not also replay the landing screen.
      return !window.sessionStorage.getItem(PAGE_TRANSITION_KEY);
    } catch {
      return true;
    }
  });

  useScrollReveal();

  useEffect(() => {
    const timer = window.setTimeout(() => setShowSplash(false), 3000);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    const targetId = window.location.hash.slice(1);
    if (!targetId) return;

    document.getElementById(decodeURIComponent(targetId))?.scrollIntoView();
  }, []);

  return (
    <>
      {showSplash && <SplashScreen />}
      <div aria-hidden={showSplash}>
        <a className="skip-link" href="#main-content">Skip to content</a>
        <Header />
        <main id="main-content">
          <Hero />
          <KindWords />
          <section className="portfolio-invite section-space" aria-labelledby="portfolio-invite-title">
            <div className="portfolio-invite__inner section-wrap">
              <p className="eyebrow"><span className="eyebrow__line" /> Selected celebrations</p>
              <h2 id="portfolio-invite-title">A glimpse of the<br /><em>moments we keep.</em></h2>
              <a className="button" href={`${BASE_URL}portfolio.html`}>
                Explore the portfolio <ArrowIcon diagonal />
              </a>
            </div>
          </section>
          <Process />
          <Instagram />
        </main>
        <Footer />
      </div>
    </>
  );
}

export { Footer, Header, Portfolio };
