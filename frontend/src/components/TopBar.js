import React, { useRef } from "react";
import { DocumentIcon, UploadIcon, SunIcon, MoonIcon } from "./Icons";

/**
 * Top navigation bar: logo, file picker ("Choose" + "Upload"),
 * theme toggle, and a user avatar.
 */
export default function TopBar({
  selectedFile,
  onFileSelect,
  onUpload,
  isUploading,
  theme,
  onToggleTheme,
  userInitial,
}) {
  const fileInputRef = useRef(null);

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) onFileSelect(file);
    e.target.value = ""; // allow re-choosing the same file later
  };

  return (
    <header className="top-bar">
      <div className="top-bar-logo">AI Lecture Support</div>

      <div className="top-bar-actions">
        <input
          ref={fileInputRef}
          type="file"
          accept="application/pdf"
          onChange={handleFileChange}
          style={{ display: "none" }}
        />

        <button className="icon-btn" onClick={() => fileInputRef.current.click()}>
          <DocumentIcon />
          {selectedFile ? selectedFile.name.slice(0, 22) : "Choose"}
        </button>

        <button
          className="icon-btn primary"
          onClick={onUpload}
          disabled={!selectedFile || isUploading}
        >
          {isUploading ? <span className="spinner" /> : <UploadIcon />}
          Upload
        </button>

        <button
          className="theme-toggle-btn"
          onClick={onToggleTheme}
          title={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
        >
          {theme === "dark" ? <SunIcon /> : <MoonIcon />}
        </button>

        <div className="avatar">{userInitial}</div>
      </div>
    </header>
  );
}
