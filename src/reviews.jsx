import React, { useCallback, useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { ArrowIcon, Footer, Header, useScrollReveal } from "./App.jsx";
import "./styles.css";

const API_BASE_URL = import.meta.env.DEV
  ? "/api"
  : (import.meta.env.VITE_CONTACT_API_URL || "https://www.parivaar.co.za/api");
const REVIEWS_API_URL = `${API_BASE_URL.replace(/\/$/, "")}/reviews`;
const STAR_VALUES = [1, 2, 3, 4, 5];

function formatRating(rating) {
  if (typeof rating !== "number" || !Number.isFinite(rating)) return "—/5";
  return `${Number.isInteger(rating) ? rating : rating.toFixed(1)}/5`;
}

function GoogleReviewsPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updatedAt, setUpdatedAt] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [name, setName] = useState("");
  const [rating, setRating] = useState(0);
  const [reviewText, setReviewText] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitMessage, setSubmitMessage] = useState("");
  const [submitError, setSubmitError] = useState(false);
  const [successDialogOpen, setSuccessDialogOpen] = useState(false);
  const dialogReturnFocus = useRef(null);
  useScrollReveal();

  const refresh = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch(REVIEWS_API_URL, { cache: "no-store" });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || "Reviews could not be loaded.");
      setData((current) => {
        const combined = new Map();
        for (const review of [...(current?.reviews || []), ...(result.reviews || [])]) {
          if (review.source !== "Google") combined.set(review.id, review);
        }
        const localReviews = [...combined.values()].sort((first, second) => Date.parse(second.publishTime) - Date.parse(first.publishTime));
        const googleReviews = (result.reviews || []).filter((review) => review.source === "Google");
        const useCurrentCustomerStats = (current?.customerReviewCount || 0) > (result.customerReviewCount || 0);
        return {
          ...result,
          customerReviewCount: useCurrentCustomerStats ? current.customerReviewCount : result.customerReviewCount,
          customerRating: useCurrentCustomerStats ? current.customerRating : result.customerRating,
          reviews: [...localReviews, ...googleReviews],
        };
      });
      setUpdatedAt(new Date());
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Reviews could not be loaded.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void refresh(); }, [refresh, refreshKey]);

  useEffect(() => {
    if (!successDialogOpen) return undefined;
    const previousOverflow = document.body.style.overflow;
    const closeOnEscape = (event) => event.key === "Escape" && setSuccessDialogOpen(false);
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", closeOnEscape);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", closeOnEscape);
      dialogReturnFocus.current?.focus?.();
    };
  }, [successDialogOpen]);

  async function submitReview(event) {
    event.preventDefault();
    setSubmitting(true);
    setSubmitError(false);
    setSubmitMessage("");
    try {
      const response = await fetch(REVIEWS_API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ name, rating, text: reviewText, website: "" }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || "Your review could not be saved. Please try again.");

      if (result.review) {
        setError("");
        setData((current) => {
          const existing = current || { businessName: "Parivaar Photography", rating: null, reviewCount: 0, mapsUri: null, reviews: [] };
          return {
            ...existing,
            customerRating: result.customerRating,
            customerReviewCount: result.customerReviewCount,
            reviews: [result.review, ...(existing.reviews || []).filter((item) => item.id !== result.review.id)],
          };
        });
        setUpdatedAt(new Date());
        setSubmitMessage("Thank you. Your review is now live.");
        dialogReturnFocus.current = document.activeElement;
        setSuccessDialogOpen(true);
        setName("");
        setRating(0);
        setReviewText("");
      } else {
        setSubmitMessage("Thank you for sharing your feedback.");
      }
    } catch (requestError) {
      setSubmitError(true);
      setSubmitMessage(requestError instanceof Error ? requestError.message : "Your review could not be saved. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  const reviews = data?.reviews || [];

  return (
    <>
      <a className="skip-link" href="#main-content">Skip to content</a>
      <Header page="reviews" />
      <main className="reviews-page" id="main-content">
        <section className="reviews-hero">
          <div className="section-wrap reviews-hero__inner">
            <p className="eyebrow"><span className="eyebrow__line" /> Kind words from our clients</p>
            <h1>Stories shared<br /><em>by our families.</em></h1>
            <p>Notes from the families we’ve photographed, alongside reviews shared on Google.</p>
            <div className="reviews-rating-list">
              {data?.reviewCount > 0 && <div className="reviews-rating"><strong>{data.rating.toFixed(1)}/5</strong><span className="reviews-stars" aria-label={`${data.rating} out of 5 stars`}>★★★★★</span><span>{data.reviewCount} Google reviews</span></div>}
              {data?.customerReviewCount > 0 && <div className="reviews-rating"><strong>{data.customerRating.toFixed(1)}/5</strong><span className="reviews-stars" aria-label={`${data.customerRating.toFixed(1)} out of 5 stars`}>★★★★★</span><span>{data.customerReviewCount} reviews shared here</span></div>}
            </div>
          </div>
        </section>
        <section className="reviews-list section-wrap" aria-labelledby="reviews-title">
          <div className="reviews-list__heading">
            <div><p className="eyebrow"><span className="eyebrow__line" /> From our families</p><h2 id="reviews-title">A little love, <em>in their words.</em></h2></div>
            <div className="reviews-list__actions">
              <a className="button" href="#leave-review">Write a review <ArrowIcon /></a>
            </div>
          </div>
          {updatedAt && <p className="reviews-updated">Updated just now · {updatedAt.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}</p>}

          <section className="review-submit" id="leave-review" aria-labelledby="leave-review-title">
            <div className="review-submit__intro">
              <p className="eyebrow"><span className="eyebrow__line" /> Your experience</p>
              <h3 id="leave-review-title">Leave a review</h3>
              <p>If we photographed your celebration, we’d love to hear how the day felt from your side. Your review appears here as soon as you send it.</p>
            </div>
            <form className="review-form" onSubmit={submitReview}>
              <label className="review-form__field">Your name
                <input autoComplete="name" name="name" value={name} onChange={(event) => setName(event.target.value)} maxLength={80} required />
              </label>
              <fieldset className="review-form__rating">
                <legend>Your rating</legend>
                <div className="review-form__stars">
                  {STAR_VALUES.map((value) => <label className={value <= rating ? "is-selected" : ""} key={value}>
                    <input type="radio" name="rating" value={value} aria-label={`${value} ${value === 1 ? "star" : "stars"}`} checked={rating === value} onChange={() => setRating(value)} required />
                    <span aria-hidden="true">★</span>
                  </label>)}
                </div>
                <span className="review-form__rating-value" aria-live="polite">{rating ? `${rating}/5` : "—/5"}</span>
              </fieldset>
              <label className="review-form__field review-form__field--wide">Your review
                <textarea name="review" value={reviewText} onChange={(event) => setReviewText(event.target.value)} minLength={5} maxLength={2000} rows={4} required />
              </label>
              <label className="review-form__honeypot" aria-hidden="true">Leave this field empty<input name="website" tabIndex={-1} autoComplete="off" /></label>
              <div className="review-form__footer">
                <p className={`review-form__message${submitError ? " is-error" : ""}`} aria-live="polite" role="status">{submitMessage || "Your name and review will be visible to everyone."}</p>
                <button className="button" type="submit" disabled={submitting}>{submitting ? "Sending…" : "Share your review"} <ArrowIcon /></button>
              </div>
            </form>
          </section>

          {loading && reviews.length === 0 && <p className="reviews-state" role="status">Loading reviews…</p>}
          {!loading && error && <div className="reviews-state reviews-state--error" role="status"><p>{error}</p><button type="button" className="text-link" onClick={() => setRefreshKey((key) => key + 1)}>Try again <ArrowIcon /></button></div>}
          {reviews.length > 0 && <div className="reviews-grid">
            {reviews.map((review, index) => <article className="review-card" key={review.id || `${review.author}-${review.publishTime || index}`}>
              <div className="review-card__rating"><span className="review-card__stars" aria-label={`${review.rating ?? 0} out of 5 stars`}>{"★".repeat(Math.max(0, Math.min(5, Math.round(review.rating || 0))))}{"☆".repeat(5 - Math.max(0, Math.min(5, Math.round(review.rating || 0))))}</span><strong>{formatRating(review.rating)}</strong></div>
              <blockquote>{review.text || "Shared a rating on Google."}</blockquote>
              <div className="review-card__byline">
                {review.authorPhoto && <img src={review.authorPhoto} alt="" referrerPolicy="no-referrer" />}
                <div><strong>{review.authorUri ? <a href={review.authorUri} target="_blank" rel="noreferrer">{review.author}</a> : review.author}</strong><span>{review.relativeTime}</span></div>
              </div>
              {review.source === "Google" && review.googleMapsUri && <a className="review-card__source" href={review.googleMapsUri} target="_blank" rel="noreferrer">View this review on Google Maps <ArrowIcon diagonal /></a>}
              {review.source !== "Google" && <span className="review-card__source">Shared on this website</span>}
              {review.flagContentUri && <a className="review-card__report" href={review.flagContentUri} target="_blank" rel="noreferrer">Report review</a>}
            </article>)}
          </div>}
          {!loading && !error && reviews.length === 0 && <p className="reviews-state">No reviews yet. If we photographed your celebration, you can be the first to share a few words.</p>}
          {data?.mapsUri && <div className="reviews-list__footer"><span className="google-maps-attribution" translate="no">Google Maps</span><a className="text-link" href={data.mapsUri} target="_blank" rel="noreferrer">See all reviews on Google Maps <ArrowIcon diagonal /></a></div>}
          {data?.reviewCount > 0 && <p className="reviews-sort-note">Google reviews are provided by Google Maps and may be subject to <a href="https://support.google.com/contributionpolicy/answer/7400114" target="_blank" rel="noreferrer">Google’s review policy.</a></p>}
        </section>
      </main>
      <Footer />
      {successDialogOpen && <div className="review-success-overlay" onMouseDown={(event) => event.target === event.currentTarget && setSuccessDialogOpen(false)}>
        <section className="review-success-dialog" role="dialog" aria-modal="true" aria-labelledby="review-success-title" aria-describedby="review-success-description">
          <div className="review-success-mark" aria-hidden="true"><svg viewBox="0 0 32 32" fill="none"><path d="m8 16.5 5.2 5.2L24.5 10" /></svg></div>
          <p className="eyebrow"><span className="eyebrow__line" /> Thank you</p>
          <h2 id="review-success-title">Review shared successfully.</h2>
          <p id="review-success-description">Your words are now live on the page. Thanks for taking the time to share them.</p>
          <button className="button" type="button" autoFocus onClick={() => setSuccessDialogOpen(false)}>Close</button>
        </section>
      </div>}
    </>
  );
}

createRoot(document.getElementById("root")).render(<GoogleReviewsPage />);
