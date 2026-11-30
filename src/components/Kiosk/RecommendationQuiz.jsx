import { useMemo, useState } from 'react';
import { QUESTIONS,scoreDrinks } from './recommendation';

export default function RecommendationQuiz({ menuItems, adjustments, onSelect, onCancel }) {
    const [step, setStep] = useState(0);
    const [answers, setAnswers] = useState({});

    const finished = step >= QUESTIONS.length;
    const recommendations = useMemo(
        () => (finished ? scpreDrinks(menuItems, answers, adjustments) : []),
        [finished, menuItems, answers, adjustments]
    );

    function choose(question, option) {
        setAnswers((prev) => ({ ...prev, [question.id]: option.value }));
        setStep((current) => current + 1);
    }

    function restart() {
        setAnswers({});
        setStep(0);
    }

    function select(item) {
        onSelect(
            item,
            { ice: answers.ice ?? '', sugar: answers.sugar ?? '', addOns: [], removed: []},
            answers
        );
    }

    if (finished) {
        return (
            <main className="customize-container">
                <h2>Your recommendations</h2>

                {recommendations.length === 0 ? (
                    <p>We coundn't find a drink matching those answers.</p>
                ) : (
                    <div className="quiz-results">
                        {recommendations.map(({ item, match, explanation }, index) => (
                            <article key={item.name} className="quiz-card" style={{ '--i': index }}>
                                <span className="quiz-match">{match}% match</span>
                                <h3>{item.name}</h3>
                                <p>{explanation}</p>
                                <strong>${Number(item.price).toFixed(2)}</strong>
                                <button className="checkout-button confirm" onClick={() => select(item)}>
                                    Select This Drink
                                </button>
                            </article>
                        ))}
                    </div>
                )
                }

                <div className="customize-footer">
                    <button className="option-button" onClick={onCancel}>Back to menu</button>
                    <button className="option-button" onClick={restart}>Retake quiz</button>
                </div>
            </main>
        )
    }
}