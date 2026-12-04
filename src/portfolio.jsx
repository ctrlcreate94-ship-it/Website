import React from "react";
import { createRoot } from "react-dom/client";
import { Footer, Header, Portfolio, usePublishedPortfolioImages, useScrollReveal } from "./App.jsx";
import "./styles.css";

function PortfolioPage() {
  const publishedImages = usePublishedPortfolioImages();
  useScrollReveal();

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
              <div className="photo-placeholder photo-placeholder--olive photo-placeholder--hero portfolio-hero-empty" role="img" aria-label="Public portfolio photographs will appear here when uploaded to the server">
                <span className="photo-placeholder__sun" aria-hidden="true" />
                <span className="photo-placeholder__landscape" aria-hidden="true" />
                <span className="photo-placeholder__caption">
                  <span className="photo-placeholder__caption-title">Your stories</span>
                  <span className="photo-placeholder__caption-note">Public portfolio images appear here</span>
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
        <Portfolio images={publishedImages} />
      </main>
      <Footer />
    </>
  );
}

createRoot(document.getElementById("root")).render(<PortfolioPage />);
