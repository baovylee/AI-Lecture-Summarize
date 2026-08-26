import React from "react";
import { DocumentIcon } from "./Icons";
import SlideViewer from "./SlideViewer";

const TABS = [
  { key: "slides", label: "Slides" },
  { key: "summary", label: "Summary" },
  { key: "keypoints", label: "Key Points" },
  { key: "quiz", label: "Quiz" },
];

/**
 * Center panel. Shows a placeholder when no document is selected. Otherwise
 * shows a document header, a tab row (Slides / Summary / Key Points / Quiz),
 * and the content for whichever tab is active.
 */
export default function MainViewer({
  selectedDoc,
  activeTab,
  onTabChange,
  slideIndex,
  onSlideIndexChange,
  result,
  isGenerating,
  generateError,
  onGenerate,
}) {
  if (!selectedDoc) {
    return (
      <main className="main-viewer">
        <div className="main-empty-state">
          <div className="empty-icon-badge">
            <DocumentIcon width={30} height={30} />
          </div>
          <p>Select a document to view</p>
        </div>
      </main>
    );
  }

  return (
    <main className="main-viewer">
      <div className="doc-header-bar">
        <div>
          <h1 className="doc-header-title">{selectedDoc.filename}</h1>
          <p className="doc-header-sub">{selectedDoc.pageCount} pages</p>
        </div>

        {activeTab !== "slides" && (
          <button className="btn btn-gradient" onClick={onGenerate} disabled={isGenerating}>
            {isGenerating && <span className="spinner" />}
            {isGenerating ? "Generating..." : result ? "Regenerate" : "Generate Summary"}
          </button>
        )}
      </div>

      <div className="tab-row">
        {TABS.map((tab) => (
          <button
            key={tab.key}
            className={`tab-btn${activeTab === tab.key ? " active" : ""}`}
            onClick={() => onTabChange(tab.key)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="tab-content">
        {activeTab === "slides" && (
          <SlideViewer doc={selectedDoc} slideIndex={slideIndex} onSlideIndexChange={onSlideIndexChange} />
        )}

        {activeTab === "summary" && (
          <div className="doc-detail">
            {generateError && <div className="error-banner">⚠️ {generateError}</div>}
            {result ? (
              <section className="result-section">
                <h3>📄 Summary</h3>
                <p className="summary-text">{result.summary}</p>
              </section>
            ) : (
              !generateError && (
                <p className="empty-tab-hint">
                  Click "Generate Summary" above to create a short summary of this document.
                </p>
              )
            )}
          </div>
        )}

        {activeTab === "keypoints" && (
          <div className="doc-detail">
            {generateError && <div className="error-banner">⚠️ {generateError}</div>}
            {result ? (
              <section className="result-section">
                <h3>📌 Key Points</h3>
                <ul className="bullet-list">
                  {result.bulletPoints.map((point, idx) => (
                    <li key={idx}>{point}</li>
                  ))}
                </ul>
              </section>
            ) : (
              !generateError && (
                <p className="empty-tab-hint">
                  Click "Generate Summary" above to extract the key points of this document.
                </p>
              )
            )}
          </div>
        )}

        {activeTab === "quiz" && (
          <div className="doc-detail">
            {generateError && <div className="error-banner">⚠️ {generateError}</div>}
            {result ? (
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
            ) : (
              !generateError && (
                <p className="empty-tab-hint">
                  Click "Generate Summary" above to create 10 review questions for this document.
                </p>
              )
            )}
          </div>
        )}
      </div>
    </main>
  );
}
