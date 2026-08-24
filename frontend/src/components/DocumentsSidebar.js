import React from "react";
import { RefreshIcon } from "./Icons";

/**
 * Left sidebar listing all uploaded documents. Clicking one selects it,
 * which drives what's shown in the main viewer and the chat panel.
 */
export default function DocumentsSidebar({
  documents,
  selectedFileId,
  onSelectDocument,
  onRefresh,
  isLoading,
  loadError,
}) {
  return (
    <aside className="sidebar">
      <div className="sidebar-header">
        <h2>Documents</h2>
        <button
          className={`refresh-btn${isLoading ? " spinning" : ""}`}
          onClick={onRefresh}
          title="Refresh"
        >
          <RefreshIcon />
        </button>
      </div>

      <div className="sidebar-list">
        {loadError && (
          <div className="sidebar-error">
            Failed to load
            <br />
            <button className="retry-link" onClick={onRefresh}>
              Retry
            </button>
          </div>
        )}

        {!loadError && !isLoading && documents.length === 0 && (
          <div className="sidebar-empty">No documents yet. Upload a PDF to get started.</div>
        )}

        {!loadError &&
          documents.map((doc) => (
            <div
              key={doc.fileId}
              className={`doc-item${doc.fileId === selectedFileId ? " active" : ""}`}
              onClick={() => onSelectDocument(doc.fileId)}
            >
              <span className="doc-item-name">{doc.filename}</span>
              <span className="doc-item-meta">{doc.pageCount} pages</span>
            </div>
          ))}
      </div>
    </aside>
  );
}
