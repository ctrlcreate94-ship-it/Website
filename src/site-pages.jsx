import React from "react";
import { createRoot } from "react-dom/client";
import { Footer, Header, useScrollReveal } from "./App.jsx";
import "./styles.css";

const BASE_URL = import.meta.env.BASE_URL;

const pages = {
  prints: {
    page: "prints",
    eyebrow: "PRINTS & KEEPSAKES",
    title: "Photographs, made tangible.",
    intro: "Keep the moments you love close with printed photographs, albums, photobooks, canvas and thoughtful custom pieces.",
    image: "images/portfolio/engagement-cover.jpg",
    imageAlt: "A favourite moment from a Parivaar Photography celebration",
    action: "Ask about prints",
    cards: [
      { title: "Albums & photobooks", text: "Bring a collection of favourite photographs together in a format made to revisit and share.", image: "images/portfolio/engagement-02.jpg", alt: "A couple sharing a quiet moment" },
      { title: "Canvas & wall pieces", text: "Choose a photograph that deserves a place in your home and ask us about print options.", image: "images/portfolio/engagement-05.jpg", alt: "A celebration captured by Parivaar Photography" },
      { title: "Custom printing", text: "Ask about invitations, welcome boards and other printed details for your celebration.", image: "images/portfolio/engagement-08.jpg", alt: "A detail from a family celebration" },
    ],
  },
  catering: {
    page: "catering",
    eyebrow: "PARIVAAR EVENTS · CATERING",
    title: "A table for everyone.",
    intro: "Catering for weddings, family celebrations, functions and corporate gatherings. Tell us about your event and we can discuss the options with you.",
    image: "images/hero-indian-wedding-pexels-18361996.jpg",
    imageAlt: "Family and guests coming together for a celebration",
    action: "Ask about catering",
    cards: [
      { title: "Weddings", text: "Plan the food for your wedding gathering as part of the wider celebration.", image: "images/portfolio/engagement-01.jpg", alt: "A couple celebrating with family" },
      { title: "Functions & family events", text: "Discuss catering options for the occasions that bring your family and community together.", image: "images/portfolio/engagement-04.jpg", alt: "Friends and family at a celebration" },
      { title: "Corporate gatherings", text: "Get in touch to talk through catering for your company event or gathering.", image: "images/portfolio/engagement-07.jpg", alt: "A gathering captured by Parivaar Photography" },
    ],
    note: "Menu choices, guest numbers and dietary requirements can be discussed during your enquiry.",
  },
  diary: {
    page: "diary",
    eyebrow: "THE DHARMA DIARY",
    title: "Stories with meaning.",
    intro: "A journal for the traditions, family connections and moments that give a celebration its meaning.",
    image: "images/about-wedding-hands.jpg",
    imageAlt: "Hands joined during a wedding ceremony",
    comingSoon: true,
  },
};

function EditorialPage({ page }) {
  const content = pages[page];
  useScrollReveal();

  return (
    <>
      <a className="skip-link" href="#main-content">Skip to content</a>
      <Header page={content.page} />
      <main id="main-content">
        <section className={`editorial-page-hero editorial-page-hero--${page}`} id={page} aria-labelledby={`${page}-title`}>
          <img className="editorial-page-hero__image" src={`${BASE_URL}${content.image}`} alt={content.imageAlt} fetchPriority="high" />
          <div className="editorial-page-hero__copy">
            <p className="eyebrow"><span className="eyebrow__line" /> {content.eyebrow}</p>
            <h1 id={`${page}-title`}>{content.title}</h1>
            <p>{content.intro}</p>
            {content.action && <a className="button" href={`${BASE_URL}contact.html`}>{content.action}</a>}
          </div>
          <span className="editorial-page-hero__frame" aria-hidden="true" />
          <span className="editorial-page-hero__index" aria-hidden="true">PARIVAAR · {page.toUpperCase()}</span>
        </section>
        {content.comingSoon ? (
          <section className="diary-coming-soon section-wrap" aria-labelledby="diary-coming-title">
            <p className="eyebrow"><span className="eyebrow__line" /> A NEW CHAPTER</p>
            <h2 id="diary-coming-title">The first stories are<br /><em>being prepared.</em></h2>
            <p>Come back soon for notes and stories from the Parivaar community.</p>
            <a className="button" href={`${BASE_URL}portfolio.html`}>Explore the portfolio</a>
          </section>
        ) : (
          <section className="editorial-page-content section-wrap" aria-label={`${content.page} details`}>
            <div className="editorial-page-grid">
              {content.cards.map((card, index) => (
                <article className="editorial-page-card" key={card.title}>
                  <div className="editorial-page-card__image-wrap"><img src={`${BASE_URL}${card.image}`} alt={card.alt} loading="lazy" /><span>0{index + 1}</span></div>
                  <div className="editorial-page-card__copy"><h2>{card.title}</h2><p>{card.text}</p></div>
                </article>
              ))}
            </div>
            {content.note && <p className="editorial-page-note">{content.note}</p>}
            <div className="editorial-page-cta"><p className="eyebrow">LET’S TALK</p><h2>Have something<br /><em>in mind?</em></h2><a className="button" href={`${BASE_URL}contact.html`}>{content.action}</a></div>
          </section>
        )}
      </main>
      <Footer />
    </>
  );
}

const page = document.body.dataset.sitePage;
createRoot(document.getElementById("root")).render(<EditorialPage page={page} />);
