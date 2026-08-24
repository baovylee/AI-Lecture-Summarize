import React from "react";
import { DocumentIcon } from "./Icons";

/**
 * Center panel. Shows a placeholder when no document is selected;
 * otherwise shows the document's info plus a "Generate Summary" action
 * and, once available, the summary / key points / review questions.
 */
export default function MainViewer({
  selectedDoc,
  result,
  isGenerating,
  error,
  onGenerate,
}) {
  if (!selectedDoc) {
    return (
      <main className="main-viewer">
        <div className="main-empty-state">
          <DocumentIcon width={48} height={48} />
          <p>Select a document to view</p>
        </div>
      </main>
    );
  }

  return (
    <main className="main-viewer">
      <div className="doc-detail">
        <div className="doc-detail-header">
          <div>
            <h1 className="doc-detail-title">{selectedDoc.filename}</h1>
            <p className="doc-detail-sub">{selectedDoc.pageCount} pages</p>
          </div>

          <button className="icon-btn primary" onClick={onGenerate} disabled={isGenerating}>
            {isGenerating && <span className="spinner" />}
            {isGenerating ? "Generating..." : result ? "Regenerate" : "Generate Summary"}
          </button>
        </div>

        {error && <div className="error-banner">⚠️ {error}</div>}

        {!result && !error && !isGenerating && (
          <p className="summary-text">
            Click "Generate Summary" to get a short summary, key points, and 10 review
            questions for this document.
          </p>
        )}

        {result && (
          <>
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
          </>
        )}
      </div>
    </main>
  );
}
