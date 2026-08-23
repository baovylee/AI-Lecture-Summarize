import React from "react";

/**
 * Displays the AI's results: short summary, key bullet points, and 10 review questions.
 */
export default function ResultsDisplay({ result }) {
  if (!result) {
    return (
      <div className="panel results-empty">
        <p>Your summary will appear here after you upload a PDF and click "Generate Summary".</p>
      </div>
    );
  }

  return (
    <div className="panel">
      <h2>2. Results</h2>

      <section className="result-section">
        <h3>📄 Summary</h3>
        <p className="summary-text">{result.summary}</p>
      </section>

      <section className="result-section">
        <h3>📌 Key Points</h3>
        <ul className="bullet-list">
          {result.bulletPoints.map((point, idx) => (
            <li key={idx}>{point}</li>
          ))}
        </ul>
      </section>

      <section className="result-section">
        <h3>❓ Review Questions (10)</h3>
        <ol className="quiz-list">
          {result.quizQuestions.map((q, idx) => (
            <li key={idx} className="quiz-item">
              <p className="quiz-question">{q.question}</p>
              <details>
                <summary>Show answer</summary>
                <p className="quiz-answer">{q.answer}</p>
              </details>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
