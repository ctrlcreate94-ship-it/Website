import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { Footer, Header, usePublishedPortfolioImages, useScrollReveal } from "./App.jsx";
import "./styles.css";

const WEBSITE_API_URL = import.meta.env.DEV ? "/api" : (import.meta.env.VITE_CONTACT_API_URL || "https://www.parivaar.co.za/api");

function usePublicCloudGalleries(onStatusChange) {
  const [galleries, setGalleries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    let active = true;
    const loadGalleries = async () => {
      try {
        const response = await fetch(`${WEBSITE_API_URL.replace(/\/$/, "")}/public-galleries`, { cache: "no-store" });
        if (!response.ok) throw new Error("Public galleries are temporarily unavailable.");
        const result = await response.json();
        if (!Array.isArray(result)) throw new Error("Invalid public gallery list.");
        if (active) {
          const apiBase = WEBSITE_API_URL.startsWith("http") ? WEBSITE_API_URL : window.location.origin;
          setGalleries(result.map((gallery) => ({
            ...gallery,
            cover_url: gallery.cover_url ? new URL(gallery.cover_url, apiBase).href : null,
          })));
          setError(false);
          onStatusChange?.("ready");
        }
      } catch {
        if (active) {
          setError(true);
          onStatusChange?.("down");
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    const refreshWhenVisible = () => {
      if (document.visibilityState === "visible") void loadGalleries();
    };

    void loadGalleries();
    const refreshTimer = window.setInterval(loadGalleries, 30000);
    window.addEventListener("focus", refreshWhenVisible);
    document.addEventListener("visibilitychange", refreshWhenVisible);

    return () => {
      active = false;
      window.clearInterval(refreshTimer);
      window.removeEventListener("focus", refreshWhenVisible);
      document.removeEventListener("visibilitychange", refreshWhenVisible);
    };
  }, []);

  return { galleries, loading, error };
}

function PublicCloudGalleries({ galleries, loading, error }) {
  return (
    <section className="cloud-galleries section-wrap section-space" aria-labelledby="cloud-galleries-title">
      <div className="section-heading">
        <div>
          <p className="eyebrow"><span className="eyebrow__line" /> Stories to share</p>
          <h2 id="cloud-galleries-title">Client galleries</h2>
        </div>
        <p className="section-heading__aside">Explore the celebrations and people whose galleries have been shared publicly.</p>
      </div>

      {loading ? <p className="cloud-galleries__message" role="status">Loading public galleries…</p> : null}
      {!loading && error ? <p className="cloud-galleries__message" role="status">Public galleries are temporarily unavailable. Please try again shortly.</p> : null}
      {!loading && !error && galleries.length === 0 ? <p className="cloud-galleries__message">There are no public galleries to show yet.</p> : null}

      {!loading && !error && galleries.length > 0 ? (
        <div className="cloud-gallery-grid">
          {galleries.map((gallery) => (
            <a className="cloud-gallery-card" href={gallery.gallery_url} target="_blank" rel="noreferrer" key={gallery.slug}>
              <div className="cloud-gallery-card__cover">
                {gallery.cover_url ? <img src={gallery.cover_url} alt="" loading="lazy" decoding="async" /> : <span>Parivaar Photography</span>}
                <span className="cloud-gallery-card__open">View gallery <span aria-hidden="true">↗</span></span>
              </div>
              <div className="cloud-gallery-card__details">
                <span className="cloud-gallery-card__eyebrow">Public gallery</span>
                <h3>{gallery.title}</h3>
                <p>{gallery.event_date ? new Date(`${gallery.event_date}T00:00:00`).toLocaleDateString("en-ZA", { day: "numeric", month: "long", year: "numeric" }) : gallery.description || "A story shared by Parivaar Photography."}</p>
              </div>
            </a>
          ))}
        </div>
      ) : null}
    </section>
  );
}

function PortfolioPage() {
  const [portfolioStatus, setPortfolioStatus] = useState("checking");
  const [cloudStatus, setCloudStatus] = useState("checking");
  const publishedImages = usePublishedPortfolioImages(true, setPortfolioStatus);
  const cloudGalleries = usePublicCloudGalleries(setCloudStatus);
  useScrollReveal();

  if (portfolioStatus === "down" || cloudStatus === "down") {
    return (
      <main className="portfolio-server-down" role="alert">
        <div className="portfolio-server-down__card">
          <p className="eyebrow"><span className="eyebrow__line" /> A moment, please</p>
          <h1>Our gallery server is temporarily unavailable.</h1>
          <p>We can’t reach the portfolio right now. Please come back a little later, or return to the home page.</p>
          <a className="button" href={import.meta.env.BASE_URL || "/"}>Go to the home page</a>
        </div>
      </main>
    );
  }

  if (portfolioStatus === "checking" || cloudStatus === "checking" || cloudGalleries.loading) {
    return <main className="portfolio-server-checking" role="status" aria-live="polite">Loading the portfolio…</main>;
  }

  return (
    <>
      <a className="skip-link" href="#main-content">Skip to content</a>
      <Header page="portfolio" />
      <main id="main-content">
        <section className="hero portfolio-page-hero section-wrap" aria-labelledby="portfolio-page-title">
          <div className="hero__copy">
            <p className="eyebrow"><span className="eyebrow__line" /> Selected celebrations</p>
            <h1 id="portfolio-page-title">Every story,<br /><em>held forever.</em></h1>
            <p className="hero__intro">Step into the celebrations, the people and the in-between moments that make every story your own.</p>
            <a className="button" href="#portfolio">
              Explore the gallery
              <svg className="arrow-icon" aria-hidden="true" viewBox="0 0 20 20" fill="none">
                <path d="M3.5 10h12m-5-5 5 5-5 5" stroke="currentColor" strokeWidth="1.5" />
              </svg>
            </a>
            <span className="hero__note">Celebrations · Family · Tradition</span>
          </div>
          <div className="hero__visual">
            {publishedImages[0] ? (
              <img
                className="hero__image"
                src={publishedImages[0].image}
                alt={publishedImages[0].alt || publishedImages[0].label}
                fetchPriority="high"
              />
            ) : (
              <div className="photo-placeholder photo-placeholder--olive photo-placeholder--hero portfolio-hero-empty" role="img" aria-label="Celebration photographs are being prepared">
                <span className="photo-placeholder__sun" aria-hidden="true" />
                <span className="photo-placeholder__landscape" aria-hidden="true" />
                <span className="photo-placeholder__caption">
                  <span className="photo-placeholder__caption-title">Your stories</span>
                  <span className="photo-placeholder__caption-note">Celebration photographs are being prepared</span>
                </span>
              </div>
            )}
            <div className="hero__stamp" aria-hidden="true"><span>Moments</span><span>made</span><span>timeless</span></div>
            <span className="hero__visual-index" aria-hidden="true">01 / 09</span>
          </div>
          <a className="hero__scroll" href="#portfolio">
            <span>Scroll to explore</span><span className="hero__scroll-line" aria-hidden="true" />
          </a>
        </section>
        <PublicCloudGalleries {...cloudGalleries} />
      </main>
      <Footer />
    </>
  );
}

createRoot(document.getElementById("root")).render(<PortfolioPage />);
