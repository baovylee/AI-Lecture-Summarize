import React, { useState } from "react";
import "./App.css";
import UploadPanel from "./components/UploadPanel";
import ResultsDisplay from "./components/ResultsDisplay";
import { uploadPdf, generateSummary } from "./api/lectureApi";

export default function App() {
  const [selectedFile, setSelectedFile] = useState(null);
  const [uploadedInfo, setUploadedInfo] = useState(null); // { fileId, filename, pageCount }
  const [result, setResult] = useState(null);

  const [isUploading, setIsUploading] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState(null);

  const handleFileSelect = (file) => {
    setSelectedFile(file);
    setUploadedInfo(null);
    setResult(null);
    setError(null);
  };

  const handleUpload = async () => {
    if (!selectedFile) return;
    setIsUploading(true);
    setError(null);
    try {
      const data = await uploadPdf(selectedFile);
      setUploadedInfo(data);
    } catch (err) {
      setError(err.response?.data?.error || "Upload failed. Please try again.");
    } finally {
      setIsUploading(false);
    }
  };

  const handleGenerate = async () => {
    if (!uploadedInfo) return;
    setIsGenerating(true);
    setError(null);
    try {
      const data = await generateSummary(uploadedInfo.fileId);
      setResult(data);
    } catch (err) {
      setError(err.response?.data?.error || "Failed to generate summary. Please try again.");
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="app-container">
      <header className="app-header">
        <h1>🎓 AI Lecture Support</h1>
        <p className="app-subtitle">Upload a lecture PDF — get a summary, key points, and review questions</p>
      </header>

      {error && <div className="error-banner">⚠️ {error}</div>}

      <main className="app-main">
        <UploadPanel
          selectedFile={selectedFile}
          onFileSelect={handleFileSelect}
          onUpload={handleUpload}
          onGenerate={handleGenerate}
          isUploading={isUploading}
          isGenerating={isGenerating}
          uploadedInfo={uploadedInfo}
        />

        <ResultsDisplay result={result} />
      </main>
    </div>
  );
}
