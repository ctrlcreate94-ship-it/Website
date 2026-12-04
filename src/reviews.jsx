import React, { useCallback, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { ArrowIcon, Footer, Header, useScrollReveal } from "./App.jsx";
import "./styles.css";

function GoogleReviewsPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updatedAt, setUpdatedAt] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);
  useScrollReveal();

  const refresh = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/reviews", { cache: "no-store" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Reviews could not be loaded.");
      setData(result);
      setUpdatedAt(new Date());
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Reviews could not be loaded.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void refresh(); }, [refresh, refreshKey]);

  return (
    <>
      <a className="skip-link" href="#main-content">Skip to content</a>
      <Header page="reviews" />
      <main className="reviews-page" id="main-content">
        <section className="reviews-hero">
          <div className="section-wrap reviews-hero__inner">
            <p className="eyebrow"><span className="eyebrow__line" /> Kind words from our clients</p>
            <h1>Stories shared<br /><em>by our families.</em></h1>
            <p>Recent feedback shared on Google by the people who trusted us with their celebrations.</p>
            {data && <div className="reviews-rating"><strong>{data.rating ? data.rating.toFixed(1) : "—"}</strong><span className="reviews-stars" aria-label={`${data.rating || 0} out of 5 stars`}>★★★★★</span><span>{data.reviewCount} Google reviews</span></div>}
          </div>
        </section>
        <section className="reviews-list section-wrap" aria-labelledby="reviews-title">
          <div className="reviews-list__heading">
            <div><p className="eyebrow"><span className="eyebrow__line" /> Google Reviews</p><h2 id="reviews-title">A little love, <em>in their words.</em></h2></div>
            <button className="button button--outline reviews-refresh" type="button" onClick={() => setRefreshKey((key) => key + 1)} disabled={loading}>{loading ? "Updating…" : "Refresh reviews"}</button>
          </div>
          {updatedAt && <p className="reviews-updated">Updated just now · {updatedAt.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}</p>}
          {loading && <p className="reviews-state" role="status">Loading the latest Google reviews…</p>}
          {!loading && error && <div className="reviews-state reviews-state--error" role="status"><p>{error}</p><button type="button" className="text-link" onClick={() => setRefreshKey((key) => key + 1)}>Try again <ArrowIcon /></button></div>}
          {!loading && !error && data?.reviews?.length > 0 && <div className="reviews-grid">
            {data.reviews.map((review, index) => <article className="review-card" key={`${review.author}-${review.publishTime || index}`}>
              <span className="review-card__stars" aria-label={`${review.rating} out of 5 stars`}>{"★".repeat(Math.max(0, Math.min(5, Math.round(review.rating || 0))))}{"☆".repeat(5 - Math.max(0, Math.min(5, Math.round(review.rating || 0))))}</span>
              <blockquote>{review.text || "Shared a rating on Google."}</blockquote>
              <div className="review-card__byline">
                {review.authorPhoto && <img src={review.authorPhoto} alt="" referrerPolicy="no-referrer" />}
                <div><strong>{review.authorUri ? <a href={review.authorUri} target="_blank" rel="noreferrer">{review.author}</a> : review.author}</strong><span>{review.relativeTime}</span></div>
              </div>
              {review.googleMapsUri && <a className="review-card__source" href={review.googleMapsUri} target="_blank" rel="noreferrer">View this review on Google Maps <ArrowIcon diagonal /></a>}
              {review.flagContentUri && <a className="review-card__report" href={review.flagContentUri} target="_blank" rel="noreferrer">Report review</a>}
            </article>)}
          </div>}
          {!loading && !error && data?.reviews?.length === 0 && <p className="reviews-state">No Google reviews are available yet.</p>}
          <div className="reviews-list__footer"><span className="google-maps-attribution" translate="no">Google Maps</span>{data?.mapsUri && <a className="text-link" href={data.mapsUri} target="_blank" rel="noreferrer">See all reviews on Google Maps <ArrowIcon diagonal /></a>}</div>
          <p className="reviews-sort-note">Reviews are selected by Google and ordered by relevance. Google checks for and removes fake reviews when identified, but does not verify every review. <a href="https://support.google.com/contributionpolicy/answer/7400114" target="_blank" rel="noreferrer">Learn about Google’s review policy.</a></p>
        </section>
      </main>
      <Footer />
    </>
  );
}

createRoot(document.getElementById("root")).render(<GoogleReviewsPage />);
