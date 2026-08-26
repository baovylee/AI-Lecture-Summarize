import React, { useRef } from "react";
import { UploadIcon } from "./Icons";

/**
 * Top bar: gradient brand mark + name, and a single "Upload PDF" button.
 * Picking a file immediately triggers the upload (no separate "choose then
 * confirm" step) — simpler flow than a two-button pattern.
 */
export default function TopBar({ isUploading, onFileChosen }) {
  const fileInputRef = useRef(null);

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) onFileChosen(file);
    e.target.value = ""; // allow re-selecting the same file later
  };

  return (
    <header className="top-bar">
      <div className="brand">
        <div className="brand-mark">AI</div>
        <span className="brand-name">AI Lecture Support</span>
      </div>

      <div className="top-bar-actions">
        <input
          ref={fileInputRef}
          type="file"
          accept="application/pdf"
          onChange={handleFileChange}
          style={{ display: "none" }}
        />

        <button
          className="btn btn-gradient"
          onClick={() => fileInputRef.current.click()}
          disabled={isUploading}
        >
          {isUploading ? <span className="spinner" /> : <UploadIcon />}
          {isUploading ? "Uploading..." : "Upload PDF"}
        </button>
      </div>
    </header>
  );
}
