import React from "react";
import { createRoot } from "react-dom/client";
import { Footer, Header, useScrollReveal } from "./App.jsx";
import "./styles.css";

const BASE_URL = import.meta.env.BASE_URL;
const DIARY_API_URL = import.meta.env.VITE_CONTACT_API_URL || (import.meta.env.DEV ? "/api" : "https://www.parivaar.co.za/api");

function DharmaDiaryForm() {
  const [status, setStatus] = React.useState("idle");
  const [error, setError] = React.useState("");
  const [requestType, setRequestType] = React.useState("Enquiry");

  async function handleSubmit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);
    const values = Object.fromEntries(formData);
    const details = [
      `Request type: ${values.requestType}`,
      values.item ? `Item: ${values.item}` : "",
      values.quantity ? `Quantity: ${values.quantity}` : "",
      values.fulfilment ? `Delivery or collection: ${values.fulfilment}` : "",
      values.location ? `Delivery area: ${values.location}` : "",
      "",
      "Message:",
      values.message,
    ].filter((line) => line !== undefined && line !== "").join("\n");

    setError("");
    setStatus("sending");
    try {
      const response = await fetch(`${DIARY_API_URL.replace(/\/$/, "")}/contact`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          "X-Requested-With": "parivaarcloud",
        },
        body: JSON.stringify({
          name: values.name,
          email: values.email,
          phone: values.phone,
          needs: "The Dharma Diary",
          requestType: values.requestType,
          item: values.item,
          quantity: values.quantity,
          fulfilment: values.fulfilment,
          location: values.location,
          message: details,
          company: values.company,
        }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || result.success !== true) {
        throw new Error(result.error || "The form could not be sent. Please try again.");
      }
      form.reset();
      setStatus("success");
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Please try again.");
      setStatus("error");
    }
  }

  return (
    <form className="contact-form diary-order-form" onSubmit={handleSubmit}>
      <div className="contact-form__heading">
        <span>01 / Dharma Diary</span>
        <p>Send an enquiry or an order request. We’ll confirm availability, pricing and next steps by email.</p>
      </div>
      <div className="form-grid">
        <label className="form-field">
          <span>I would like to <i>*</i></span>
          <select name="requestType" value={requestType} onChange={(event) => setRequestType(event.target.value)} required>
            <option value="Enquiry">Enquiry</option>
            <option value="Place an order">Place an order</option>
          </select>
        </label>
        <label className="form-field">
          <span>Name <i>*</i></span>
          <input name="name" autoComplete="name" placeholder="Your name" required maxLength={120} />
        </label>
        <label className="form-field">
          <span>Email <i>*</i></span>
          <input name="email" type="email" autoComplete="email" placeholder="you@example.com" required maxLength={254} />
        </label>
        <label className="form-field">
          <span>Phone <small>(optional)</small></span>
          <input name="phone" type="tel" autoComplete="tel" placeholder="Your number" maxLength={80} />
        </label>
        <label className="form-field">
          <span>Item <small>(if known)</small></span>
          <input name="item" placeholder="What are you interested in?" maxLength={160} required={requestType === "Place an order"} />
        </label>
        <label className="form-field">
          <span>Quantity <small>(for orders)</small></span>
          <input name="quantity" type="number" min="1" max="500" placeholder="e.g. 1" required={requestType === "Place an order"} />
        </label>
        <label className="form-field">
          <span>Delivery or collection <small>(optional)</small></span>
          <select name="fulfilment" defaultValue="">
            <option value="">Not sure yet</option>
            <option>Delivery</option>
            <option>Collection</option>
          </select>
        </label>
        <label className="form-field">
          <span>Delivery area <small>(if applicable)</small></span>
          <input name="location" placeholder="Town or suburb" maxLength={160} />
        </label>
        <label className="form-field form-field--wide">
          <span>Message <i>*</i></span>
          <textarea name="message" rows="3" placeholder="Tell us what you have in mind..." required maxLength={4000} />
        </label>
        <label className="contact-form__honeypot" aria-hidden="true">
          Leave this field empty
          <input name="company" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      <div className="contact-form__footer">
        <p className={`contact-form__status contact-form__status--${status}`} aria-live="polite" role="status">
          <span>
            {status === "sending" && "Sending your request..."}
            {status === "success" && "Thank you. Your request has been sent to The Dharma Diary team."}
            {status === "error" && `${error} If it continues, email prints@parivaar.co.za.`}
            {status === "idle" && "Order requests are not confirmed until we reply to you."}
          </span>
        </p>
        <button className="button" type="submit" disabled={status === "sending"}>
          {status === "sending" ? "Sending..." : "Send request"}
        </button>
      </div>
    </form>
  );
}

const pages = {
  prints: {
    page: "prints",
    eyebrow: "PRINTS & KEEPSAKES",
    title: "Photographs, made tangible.",
    intro: "Keep the moments you love close with printed photographs, albums, photobooks, canvas and thoughtful custom pieces.",
    collageImages: [
      "images/ImagesToUse/IMG1.jpeg",
      "images/ImagesToUse/IMG2.jpeg",
      "images/ImagesToUse/IMG3.jpeg",
    ],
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
    title: "A diary for the year ahead.",
    intro: "Keep plans, intentions and important dates together, with space for monthly notes and weekly meal planning.",
    image: "images/dhramadiary/dharma-diary-animation.jpg",
    imageAlt: "Illustrations of a palace garden and a peacock among flowers.",
    diaryPages: [
      { image: "images/dhramadiary/DD1.jpeg", title: "Hindu festivals & sacred calendar", alt: "Open diary spread with festival dates and a sacred calendar." },
      { image: "images/dhramadiary/DD2.jpeg", title: "The 108 intentions", alt: "A page of the diary with a 108 intentions design." },
      { image: "images/dhramadiary/DD3.jpeg", title: "Monthly journal", alt: "Open monthly journal pages with a dotted writing layout." },
      { image: "images/dhramadiary/DD4.jpeg", title: "Intentions journal", alt: "Diary cover featuring the 108 intentions design." },
      { image: "images/dhramadiary/DD5.jpeg", title: "Weekly meal plan", alt: "A weekly meal planning page in the diary." },
      { image: "images/dhramadiary/DD6.jpeg", title: "2027 vision board", alt: "Diary cover for the 2027 vision board." },
    ],
    coverOptions: [
      { image: "images/dhramadiary/DD7.jpeg", title: "Water Temple", alt: "Water Temple cover option, with a palace garden beside a pond." },
      { image: "images/dhramadiary/DD8.jpeg", title: "Peacock Himalayas", alt: "Peacock Himalayas cover option, with a peacock in a mountain garden." },
    ],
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
          {content.collageImages ? (
            <div className="prints-hero-collage" role="img" aria-label="Prints collage featuring three Parivaar photographs">
              {content.collageImages.map((image) => <img key={image} src={`${BASE_URL}${image}`} alt="" fetchPriority="high" />)}
            </div>
          ) : (
            <img className="editorial-page-hero__image" src={`${BASE_URL}${content.image}`} alt={content.imageAlt} fetchPriority="high" />
          )}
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
            <h2 id="diary-coming-title">Pages for your plans.<br /><em>Room for your ideas.</em></h2>
            <p>Use it for your calendar, meal plans, notes and intentions. Enquire or order below, and we’ll email you with the price and delivery or collection details.</p>
            <section className="diary-preview" aria-labelledby="diary-preview-title">
              <p className="eyebrow"><span className="eyebrow__line" /> INSIDE THE DIARY</p>
              <h3 id="diary-preview-title">Pages for plans, notes and intentions</h3>
              <div className="diary-preview-grid">
                {content.diaryPages.map((item) => (
                  <figure className="diary-preview-card" key={item.title}>
                    <div className="diary-preview-card__image"><img src={`${BASE_URL}${item.image}`} alt={item.alt} loading="lazy" /></div>
                    <figcaption>{item.title}</figcaption>
                  </figure>
                ))}
              </div>
            </section>
            <section className="diary-covers" aria-labelledby="diary-covers-title">
              <p className="eyebrow"><span className="eyebrow__line" /> COVER DESIGNS</p>
              <h3 id="diary-covers-title">2 cover page options</h3>
              <div className="diary-cover-grid">
                {content.coverOptions.map((item) => (
                  <figure className="diary-cover-card" key={item.title}>
                    <div className="diary-cover-card__image"><img src={`${BASE_URL}${item.image}`} alt={item.alt} loading="lazy" /></div>
                    <figcaption>{item.title}</figcaption>
                  </figure>
                ))}
              </div>
            </section>
            <DharmaDiaryForm />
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
