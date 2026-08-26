import React from "react";
import { RefreshIcon } from "./Icons";

/**
 * Left rail listing all uploaded documents as colorful cards. Clicking one
 * selects it, driving what's shown in the main viewer and the chat drawer.
 */
export default function DocumentsRail({
  documents,
  selectedFileId,
  onSelectDocument,
  onRefresh,
  isLoading,
  loadError,
}) {
  return (
    <aside className="docs-rail">
      <div className="docs-rail-header">
        <h2>Documents</h2>
        <button
          className={`refresh-btn${isLoading ? " spinning" : ""}`}
          onClick={onRefresh}
          title="Refresh"
        >
          <RefreshIcon />
        </button>
      </div>

      <div className="docs-rail-list">
        {loadError && (
          <div className="docs-rail-error">
            Failed to load
            <br />
            <button className="retry-link" onClick={onRefresh}>
              Retry
            </button>
          </div>
        )}

        {!loadError && !isLoading && documents.length === 0 && (
          <div className="docs-rail-empty">No documents yet — upload a PDF to get started.</div>
        )}

        {!loadError &&
          documents.map((doc) => (
            <div
              key={doc.fileId}
              className={`doc-card${doc.fileId === selectedFileId ? " active" : ""}`}
              onClick={() => onSelectDocument(doc.fileId)}
            >
              <span className="doc-card-name">{doc.filename}</span>
              <span className="doc-card-meta">
                {doc.pageCount} pages{doc.slideCount > 0 ? ` · ${doc.slideCount} slides` : ""}
              </span>
            </div>
          ))}
      </div>
    </aside>
  );
}
