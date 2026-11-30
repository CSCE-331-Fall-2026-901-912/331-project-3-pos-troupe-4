import React, { useState, useEffect } from 'react';
import DrinkIcon from '../Kiosk/DrinkIcon';
import {
  computeRecommendations,
  buildRecommendedCustomization
} from './recommendationEngine';
import { getRecommendationStats } from '../../api';
import './DrinkRecommendation.css';

const QUIZ_STEPS = [
  {
    id: 'flavor',
    title: 'What flavor vibe are you in the mood for?',
    subtitle: 'Choose the primary profile that sounds tastiest right now.',
    options: [
      { id: 'fruity', icon: '🍓', title: 'Refreshing & Fruity', desc: 'Crisp fruit purées, berries, and tropical teas' },
      { id: 'creamy', icon: '🧋', title: 'Rich & Creamy', desc: 'Classic milk teas, taro, and velvety comfort' },
      { id: 'bold', icon: '☕', title: 'Bold & Caffeinated', desc: 'Robust dark roasts, coffee creama, and Assam black tea' },
      { id: 'herbal', icon: '🌿', title: 'Herbal & Calming', desc: 'Aromatic jasmine green tea, oolong, and honey' },
      { id: 'indulgent', icon: '🍯', title: 'Sweet & Indulgent', desc: 'Caramel brown sugar stripes and toffee notes' }
    ]
  },
  {
    id: 'temp',
    title: 'How would you like your drink served?',
    subtitle: 'We handcraft drinks either chilled crisp or brewed warm.',
    options: [
      { id: 'iced', icon: '❄️', title: 'Chilled over Ice', desc: 'Crisp cold brew over refreshing ice' },
      { id: 'hot', icon: '☕', title: 'Warm & Steamy', desc: 'Steeped hot for a soothing, aromatic sip' },
      { id: 'blended', icon: '🍧', title: 'Blended / Icy Slush', desc: 'Thick, frosty blended fruit indulgence' }
    ]
  },
  {
    id: 'sweetness',
    title: 'What sweetness level do you prefer?',
    subtitle: 'We calibrate our organic cane syrup to your preference.',
    options: [
      { id: 'subtle', icon: '🍃', title: 'Subtle & Low (30%)', desc: 'Just a hint of sweetness to highlight the tea leaves' },
      { id: 'balanced', icon: '⚖️', title: 'Balanced & Classic (50%–70%)', desc: 'The golden ratio of sweet cane sugar and brew' },
      { id: 'sweet', icon: '🍬', title: 'Sweet Tooth (100%)', desc: 'Full-bodied, rich sweetness throughout' }
    ]
  },
  {
    id: 'dairy',
    title: 'Any dairy or milk preference?',
    subtitle: 'We accommodate plant-based lifestyles and creamy classics.',
    options: [
      { id: 'dairy', icon: '🥛', title: 'Creamy Whole Milk / Cream', desc: 'Traditional rich whole milk and creama' },
      { id: 'non-dairy', icon: '🌾', title: 'Plant-Based / Oat Milk', desc: 'Nutty oat and dairy-free alternatives' },
      { id: 'none', icon: '💧', title: 'Pure Tea / No Dairy', desc: 'Crystal clear brewed teas and fresh lemonades' }
    ]
  },
  {
    id: 'caffeine',
    title: 'What energy level are you looking for?',
    subtitle: 'We offer everything from high-octane cold brew to decaf herbal.',
    options: [
      { id: 'high', icon: '⚡', title: 'High Energy Boost', desc: 'Assam black tea, robust coffee, and Thai tea' },
      { id: 'moderate', icon: '🍵', title: 'Gentle / Moderate', desc: 'Green tea and roasted oolong for focused clarity' },
      { id: 'none', icon: '🌙', title: 'Caffeine-Free', desc: 'Naturally decaf fruit infusions and honey lemonade' }
    ]
  }
];

export default function DrinkRecommendationModal({
  isOpen,
  onClose,
  menuItems = [],
  onSelectRecommendedDrink,
  onDirectAddToCart,
  isMobile = false,
  isSimulated = false
}) {
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [quizAnswers, setQuizAnswers] = useState({
    flavor: '',
    temp: 'iced',
    sweetness: 'balanced',
    dairy: 'dairy',
    caffeine: 'moderate'
  });
  const [results, setResults] = useState(null);
  const [stats, setStats] = useState(null);

  // Load adaptive feedback stats from server
  useEffect(() => {
    async function fetchStats() {
      try {
        const data = await getRecommendationStats();
        setStats(data);
      } catch (err) {
        // Fallback gracefully to catalog baseline
      }
    }
    if (isOpen) {
      fetchStats();
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const currentStep = QUIZ_STEPS[currentStepIndex];
  const isViewingResults = results !== null;
  const progressPercent = isViewingResults
    ? 100
    : Math.round(((currentStepIndex + 1) / QUIZ_STEPS.length) * 100);

  function handleSelectOption(stepId, optionId) {
    setQuizAnswers((prev) => ({
      ...prev,
      [stepId]: optionId
    }));
  }

  function handleNext() {
    if (currentStepIndex < QUIZ_STEPS.length - 1) {
      setCurrentStepIndex((prev) => prev + 1);
    } else {
      // Calculate recommendations!
      const ranked = computeRecommendations(menuItems, quizAnswers, stats);
      setResults(ranked);
    }
  }

  function handleBack() {
    if (isViewingResults) {
      setResults(null);
      setCurrentStepIndex(QUIZ_STEPS.length - 1);
    } else if (currentStepIndex > 0) {
      setCurrentStepIndex((prev) => prev - 1);
    }
  }

  function handleResetQuiz() {
    setResults(null);
    setCurrentStepIndex(0);
    setQuizAnswers({
      flavor: '',
      temp: 'iced',
      sweetness: 'balanced',
      dairy: 'dairy',
      caffeine: 'moderate'
    });
  }

  // Top Recommendation & Runners up
  const topMatch = results && results.length > 0 ? results[0] : null;
  const runnerUps = results && results.length > 1 ? results.slice(1, 3) : [];

  return (
    <div
      className={`rec-modal-backdrop ${isMobile ? 'is-mobile-backdrop' : ''} ${isSimulated ? 'is-simulated-backdrop' : ''}`}
      onClick={onClose}
    >
      <div
        className={`rec-modal-dialog ${isMobile ? 'is-mobile-dialog' : ''}`}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="rec-dialog-title"
      >
        {/* Header */}
        <header className="rec-modal-header">
          <div className="rec-header-title-wrap">
            <span className="rec-header-icon">✨</span>
            <div>
              <h2 id="rec-dialog-title">Find Me a Drink</h2>
              <p className="rec-header-subtitle">
                Adaptive AI recommendation engine trained on your taste profile
              </p>
            </div>
          </div>
          <button
            type="button"
            className="rec-close-btn"
            onClick={onClose}
            aria-label="Close recommendation assistant"
          >
            ✕
          </button>
        </header>

        {/* Progress bar */}
        <div className="rec-progress-container" aria-hidden="true">
          <div
            className="rec-progress-fill"
            style={{ width: `${progressPercent}%` }}
          />
        </div>

        {/* Body */}
        <div className="rec-modal-body">
          {!isViewingResults ? (
            /* Interactive Quiz Step */
            <div className="quiz-step-container">
              <div className="quiz-step-meta">
                <span className="quiz-step-pill">
                  Question {currentStepIndex + 1} of {QUIZ_STEPS.length}
                </span>
                <span style={{ fontSize: '0.8rem', color: '#64748b' }}>
                  {progressPercent}% Complete
                </span>
              </div>

              <div>
                <h3 className="quiz-question-title">{currentStep.title}</h3>
                <p className="quiz-question-hint">{currentStep.subtitle}</p>
              </div>

              <div className={`quiz-options-grid ${currentStep.options.length > 3 ? 'grid-2col' : ''}`}>
                {currentStep.options.map((opt) => {
                  const isSelected = quizAnswers[currentStep.id] === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      className={`quiz-option-card ${isSelected ? 'selected' : ''}`}
                      onClick={() => handleSelectOption(currentStep.id, opt.id)}
                      aria-pressed={isSelected}
                    >
                      <span className="quiz-option-icon">{opt.icon}</span>
                      <div className="quiz-option-text">
                        <span className="quiz-option-title">{opt.title}</span>
                        <span className="quiz-option-desc">{opt.desc}</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            /* Recommendations Results Screen */
            <div className="rec-results-container">
              <div className="rec-results-header">
                <span style={{ fontSize: '1.8rem' }}>🎉</span>
                <h3>Your Handcrafted Matches</h3>
                <p>Scored against our catalog using flavor vector heuristics and customer ratings.</p>
              </div>

              {topMatch && (
                <article className="top-match-card" aria-label={`Top recommendation: ${topMatch.productName}`}>
                  <div className="top-match-ribbon">
                    <span>⭐ {topMatch.matchPercentage}% Match</span>
                  </div>

                  <div className="top-match-main">
                    <div className="top-match-drink-visual">
                      <DrinkIcon name={topMatch.productName} size={54} />
                    </div>
                    <div className="top-match-drink-info">
                      <h4 className="top-match-name">{topMatch.productName}</h4>
                      <span className="top-match-price">${topMatch.price.toFixed(2)}</span>
                      <p className="top-match-vibe">{topMatch.vibe}</p>
                      {topMatch.feedbackBadge && (
                        <div style={{ marginTop: '6px' }}>
                          <span className="top-match-feedback-badge">
                            {topMatch.feedbackBadge}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Rationale explanation box */}
                  <div className="top-match-rationale-box">
                    <span className="rationale-icon">💡</span>
                    <div>
                      <strong>Why this drink:</strong> {topMatch.rationale}
                    </div>
                  </div>

                  {/* Action buttons */}
                  <div className="top-match-actions">
                    <button
                      type="button"
                      className="rec-direct-add-btn"
                      onClick={() => {
                        const custom = buildRecommendedCustomization(topMatch, quizAnswers);
                        if (onDirectAddToCart) {
                          onDirectAddToCart(custom, quizAnswers);
                        }
                        onClose();
                      }}
                    >
                      <span>🛍️ Quick Add to Bag (${topMatch.price.toFixed(2)})</span>
                    </button>

                    <button
                      type="button"
                      className="rec-customize-btn"
                      onClick={() => {
                        const custom = buildRecommendedCustomization(topMatch, quizAnswers);
                        if (onSelectRecommendedDrink) {
                          onSelectRecommendedDrink(topMatch.drink, custom, quizAnswers);
                        }
                        onClose();
                      }}
                    >
                      Customize →
                    </button>
                  </div>
                </article>
              )}

              {/* Runners-up alternative matches */}
              {runnerUps.length > 0 && (
                <div>
                  <h4 className="rec-runners-up-title">Other Great Matches</h4>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {runnerUps.map((runner) => (
                      <div key={runner.productName} className="rec-runner-card">
                        <div className="rec-runner-left">
                          <DrinkIcon name={runner.productName} size={36} />
                          <div>
                            <span className="rec-runner-name">{runner.productName}</span>
                            <span className="rec-runner-match-badge">{runner.matchPercentage}%</span>
                            <div className="rec-runner-price">${runner.price.toFixed(2)}</div>
                          </div>
                        </div>

                        <button
                          type="button"
                          className="rec-runner-btn"
                          onClick={() => {
                            const custom = buildRecommendedCustomization(runner, quizAnswers);
                            if (onSelectRecommendedDrink) {
                              onSelectRecommendedDrink(runner.drink, custom, quizAnswers);
                            }
                            onClose();
                          }}
                        >
                          Select →
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer Navigation */}
        <footer className="rec-modal-footer">
          {!isViewingResults ? (
            <>
              <button
                type="button"
                className="rec-back-btn"
                onClick={handleBack}
                disabled={currentStepIndex === 0}
              >
                ← Back
              </button>

              <button
                type="button"
                className="rec-next-btn"
                onClick={handleNext}
                disabled={!quizAnswers[currentStep.id]}
              >
                {currentStepIndex === QUIZ_STEPS.length - 1 ? 'Find My Drink ✨' : 'Continue →'}
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                className="rec-back-btn"
                onClick={handleResetQuiz}
              >
                ↺ Retake Quiz
              </button>

              <button
                type="button"
                className="rec-next-btn"
                onClick={onClose}
              >
                Done
              </button>
            </>
          )}
        </footer>
      </div>
    </div>
  );
}
