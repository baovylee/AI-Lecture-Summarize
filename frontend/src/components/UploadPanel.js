import React, { useRef } from "react";

/**
 * Panel that lets the user pick a PDF file, shows the selected file name,
 * and provides 2 action buttons: Upload PDF, Generate Summary.
 */
export default function UploadPanel({
  selectedFile,
  onFileSelect,
  onUpload,
  onGenerate,
  isUploading,
  isGenerating,
  uploadedInfo,
}) {
  const fileInputRef = useRef(null);

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) onFileSelect(file);
  };

  return (
    <div className="panel">
      <h2>1. Upload lecture (PDF)</h2>

      <div className="upload-row">
        <input
          ref={fileInputRef}
          type="file"
          accept="application/pdf"
          onChange={handleFileChange}
          style={{ display: "none" }}
        />
        <button className="btn btn-secondary" onClick={() => fileInputRef.current.click()}>
          Choose PDF file
        </button>
        <span className="file-name">
          {selectedFile ? selectedFile.name : "No file selected"}
        </span>
      </div>

      <div className="button-group">
        <button
          className="btn btn-primary"
          onClick={onUpload}
          disabled={!selectedFile || isUploading}
        >
          {isUploading ? "Uploading..." : "Upload PDF"}
        </button>

        <button
          className="btn btn-primary"
          onClick={onGenerate}
          disabled={!uploadedInfo || isGenerating}
        >
          {isGenerating ? "Generating summary..." : "Generate Summary"}
        </button>
      </div>

      {uploadedInfo && (
        <div className="upload-info">
          ✅ Uploaded: <strong>{uploadedInfo.filename}</strong> ({uploadedInfo.pageCount} pages)
        </div>
      )}
    </div>
  );
}
