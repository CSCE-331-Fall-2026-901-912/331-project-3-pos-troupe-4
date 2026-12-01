import { useState } from 'react';
import { AVOID_QUESTION, FLAVOR_QUESTION, CUSTOMIZATION_QUESTIONS, RECOMMENDATIONS,  NO_CAFFEINE_RESULT} from './QuizData';


function getSteps(answers) {
    const steps = [AVOID_QUESTION];
    if (answers.avoid !== 'no-caffeine') steps.push(FLAVOR_QUESTION);
    return [...steps, ...CUSTOMIZATION_QUESTIONS];
}

export default function RecommendationQuiz({ menuItems, onSelect, onCancel }) {
    const [step, setStep] = useState(0);
    const [answers, setAnswers] = useState({});

    const steps = getSteps(answers);
    const finished = step >= steps.length;

    function choose(question, option) {
        setAnswers((prev) => ({ ...prev, [question.id]: option.value }));
        setStep((current) => current + 1);
    }

    function restart() {
        setAnswers({});
        setStep(0);
    }

    if (finished) {
        const result =
            answers.avoid === 'no-caffeine'
                ? NO_CAFFEINE_RESULT
                : RECOMMENDATIONS[`${answers.avoid}|${answers.flavor}`];

        const drinks = (result?.drinks ?? [])
            .map((name) => menuItems.find((item) => item.name === name))
            .filter(Boolean);

        return (
            <main className="customize-container">
                <h2>Your recommendations</h2>
                {result?.note && <p>{result.note}</p>}

                {drinks.length === 0 ? (
                    <p>We couldn't find a drink for those answers. Please ask a team member for help.</p>
                ) : (
                    <div className="quiz-results">
                        {drinks.map((item, index) => (
                            <article key={item.name} className="quiz-card" style={{ '--i': index }}>
                                {index === 0 && <span className="quiz-match">Top pick</span>}
                                <h3>{item.name}</h3>
                                <p>{result.reason}</p>
                                <strong>${Number(item.price).toFixed(2)}</strong>
                                <button
                                    className="checkout-button confirm"
                                    onClick={() =>
                                        onSelect(item, {
                                            ice: answers.ice ?? '',
                                            sugar: answers.sugar ?? '',
                                            addOns: [],
                                            removed: [],
                                        })
                                    }
                                >
                                    Select This Drink
                                </button>
                            </article>
                        ))}
                    </div>
                )}

                <div className="customize-footer">
                    <button className="option-button" onClick={onCancel}>Back to menu</button>
                    <button className="option-button" onClick={restart}>Retake quiz</button>
                </div>
            </main>
        );
    }

    const question = steps[step];

    return (
        <main className="customize-container">
            <div
                className="quiz-progress"
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={steps.length}
                aria-valuenow={step}
            >
                <div className="quiz-progress-fill" style={{ width: `${(step / steps.length) * 100}%` }} />
            </div>

            <p className="quiz-step">Question {step + 1} of {steps.length}</p>
            <h2>{question.prompt}</h2>

            <div className="option-grid">
                {question.options.map((option) => (
                    <button key={option.label} className="option-button" onClick={() => choose(question, option)}>
                        {option.label}
                    </button>
                ))}
            </div>

            <div className="customize-footer">
                <button className="option-button" onClick={step === 0 ? onCancel : () => setStep(step - 1)}>
                    {step === 0 ? 'Cancel' : 'Back'}
                </button>
            </div>
        </main>
    );
}