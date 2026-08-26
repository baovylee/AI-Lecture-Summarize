import React, { useRef } from "react";
import { UploadIcon } from "./Icons";
import { useAuth } from "../AuthContext";

/**
 * Top bar: gradient brand mark + name, an "Upload PDF" button (picking a
 * file immediately triggers the upload), and the current user's menu
 * (avatar initial + logout) on the right.
 */
export default function TopBar({ isUploading, onFileChosen }) {
  const fileInputRef = useRef(null);
  const { user, logout } = useAuth();

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) onFileChosen(file);
    e.target.value = ""; // allow re-selecting the same file later
  };

  const initial = user?.email ? user.email[0].toUpperCase() : "?";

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

        <div className="user-menu">
          <div className="user-avatar" title={user?.email}>
            {initial}
          </div>
          <button className="logout-btn" onClick={logout}>
            Log out
          </button>
        </div>
      </div>
    </header>
  );
}
