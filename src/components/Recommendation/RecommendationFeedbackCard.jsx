import React, { useState } from 'react';
import { rateRecommendation } from '../../api';
import './DrinkRecommendation.css';

const FEEDBACK_TAGS = [
  '🎯 Spot-on flavor!',
  '🍬 Perfect sweetness',
  '🧋 Loved the boba',
  '⚡ Great energy kick',
  '🍯 A bit too sweet',
  '❄️ Loved the temperature'
];

export default function RecommendationFeedbackCard({
  orderedDrinks = [],
  quizTraits = null,
  orderId = null
}) {
  const drinkList = orderedDrinks.map((d) => (typeof d === 'string' ? d : d.productName));
  const defaultProduct = drinkList[0] || 'Troupe 04 Boba Drink';

  const [selectedProduct, setSelectedProduct] = useState(defaultProduct);
  const [rating, setRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);
  const [selectedTag, setSelectedTag] = useState('🎯 Spot-on flavor!');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [submitError, setSubmitError] = useState('');

  async function handleSubmitFeedback(e) {
    e.preventDefault();
    if (!rating || isSubmitting) return;

    setIsSubmitting(true);
    setSubmitError('');

    try {
      await rateRecommendation({
        quizTraits,
        productName: selectedProduct,
        rating,
        feedbackTag: selectedTag
      });
      setIsSubmitted(true);
    } catch (err) {
      console.error('Feedback submit error:', err);
      setSubmitError('Could not save feedback. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <section className="rec-feedback-card" aria-label="Recommendation Feedback">
      <div className="rec-feedback-header">
        <span className="rec-feedback-icon">🌟</span>
        <div>
          <h4>Rate Your Drink Recommendation</h4>
          <p>Help our adaptive recommendation engine learn what flavors you love.</p>
        </div>
      </div>

      {isSubmitted ? (
        <div className="rec-feedback-confirmed-box" role="status">
          <span>✓</span>
          <div>
            <strong>Feedback Recorded ({rating}★)!</strong>
            <div style={{ fontSize: '0.78rem', marginTop: '2px', opacity: 0.9 }}>
              Our system recorded your preference to refine future flavor recommendations.
            </div>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmitFeedback} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {drinkList.length > 1 && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <label htmlFor="feedback-drink-select" style={{ fontSize: '0.8rem', fontWeight: 600, color: '#475569' }}>
                Drink to rate:
              </label>
              <select
                id="feedback-drink-select"
                value={selectedProduct}
                onChange={(e) => setSelectedProduct(e.target.value)}
                style={{
                  padding: '4px 8px',
                  borderRadius: '8px',
                  border: '1px solid #cbd5e1',
                  fontSize: '0.82rem',
                  background: '#ffffff'
                }}
              >
                {drinkList.map((name, i) => (
                  <option key={i} value={name}>{name}</option>
                ))}
              </select>
            </div>
          )}

          {/* Interactive 5-Star Rating */}
          <div className="rec-stars-row" role="radiogroup" aria-label="Star rating">
            {[1, 2, 3, 4, 5].map((star) => {
              const active = (hoverRating || rating) >= star;
              return (
                <button
                  key={star}
                  type="button"
                  className={`rec-star-btn ${active ? 'active' : ''}`}
                  onClick={() => setRating(star)}
                  onMouseEnter={() => setHoverRating(star)}
                  onMouseLeave={() => setHoverRating(0)}
                  aria-label={`${star} star${star > 1 ? 's' : ''}`}
                >
                  ★
                </button>
              );
            })}
            <span style={{ fontSize: '0.84rem', fontWeight: 700, color: '#1e293b', marginLeft: '6px' }}>
              {rating === 5 ? 'Loved it!' : rating === 4 ? 'Very Good' : rating === 3 ? 'Average' : 'Could be better'}
            </span>
          </div>

          {/* Quick Feedback Tags */}
          <div className="rec-tags-scroll">
            {FEEDBACK_TAGS.map((tag) => (
              <button
                key={tag}
                type="button"
                className={`rec-tag-pill ${selectedTag === tag ? 'active' : ''}`}
                onClick={() => setSelectedTag(tag === selectedTag ? '' : tag)}
              >
                {tag}
              </button>
            ))}
          </div>

          {submitError && (
            <div style={{ color: '#dc2626', fontSize: '0.78rem' }}>⚠️ {submitError}</div>
          )}

          <button
            type="submit"
            className="rec-feedback-submit-btn"
            disabled={isSubmitting}
          >
            {isSubmitting ? 'Saving...' : 'Submit Feedback'}
          </button>
        </form>
      )}
    </section>
  );
}
