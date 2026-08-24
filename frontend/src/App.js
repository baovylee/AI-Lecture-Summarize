import React, { useState, useEffect, useCallback } from "react";
import "./App.css";
import TopBar from "./components/TopBar";
import DocumentsSidebar from "./components/DocumentsSidebar";
import MainViewer from "./components/MainViewer";
import ChatPanel from "./components/ChatPanel";
import { uploadPdf, generateSummary, listDocuments, askQuestion } from "./api/lectureApi";

export default function App() {
  const [theme, setTheme] = useState("dark");

  // Documents sidebar state
  const [documents, setDocuments] = useState([]);
  const [isLoadingDocs, setIsLoadingDocs] = useState(false);
  const [loadDocsError, setLoadDocsError] = useState(false);
  const [selectedFileId, setSelectedFileId] = useState(null);

  // Upload flow (top bar)
  const [pendingFile, setPendingFile] = useState(null);
  const [isUploading, setIsUploading] = useState(false);

  // Summary generation (main viewer) — keyed by fileId so switching documents
  // doesn't lose previously generated results.
  const [results, setResults] = useState({}); // { [fileId]: resultObject }
  const [isGenerating, setIsGenerating] = useState(false);
  const [generateError, setGenerateError] = useState(null);

  // Chat — keyed by fileId so each document has its own conversation.
  const [chatsByDoc, setChatsByDoc] = useState({}); // { [fileId]: [{role, content}] }
  const [isSendingChat, setIsSendingChat] = useState(false);

  useEffect(() => {
    document.body.dataset.theme = theme;
  }, [theme]);

  const loadDocuments = useCallback(async () => {
    setIsLoadingDocs(true);
    setLoadDocsError(false);
    try {
      const docs = await listDocuments();
      setDocuments(docs);
    } catch (err) {
      setLoadDocsError(true);
    } finally {
      setIsLoadingDocs(false);
    }
  }, []);

  useEffect(() => {
    loadDocuments();
  }, [loadDocuments]);

  const handleUpload = async () => {
    if (!pendingFile) return;
    setIsUploading(true);
    try {
      const data = await uploadPdf(pendingFile);
      setPendingFile(null);
      await loadDocuments();
      setSelectedFileId(data.fileId);
    } catch (err) {
      alert(err.response?.data?.error || "Upload failed. Please try again.");
    } finally {
      setIsUploading(false);
    }
  };

  const handleGenerate = async () => {
    if (!selectedFileId) return;
    setIsGenerating(true);
    setGenerateError(null);
    try {
      const data = await generateSummary(selectedFileId);
      setResults((prev) => ({ ...prev, [selectedFileId]: data }));
    } catch (err) {
      setGenerateError(err.response?.data?.error || "Failed to generate summary. Please try again.");
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSendChatMessage = async (question) => {
    const fileId = selectedFileId;
    const priorMessages = chatsByDoc[fileId] || [];
    const userMessage = { role: "user", content: question };

    setChatsByDoc((prev) => ({ ...prev, [fileId]: [...priorMessages, userMessage] }));
    setIsSendingChat(true);

    try {
      const answer = await askQuestion(fileId, question, priorMessages);
      setChatsByDoc((prev) => ({
        ...prev,
        [fileId]: [...(prev[fileId] || []), { role: "assistant", content: answer }],
      }));
    } catch (err) {
      const errorText = err.response?.data?.error || "Sorry, something went wrong answering that.";
      setChatsByDoc((prev) => ({
        ...prev,
        [fileId]: [...(prev[fileId] || []), { role: "assistant", content: errorText }],
      }));
    } finally {
      setIsSendingChat(false);
    }
  };

  const selectedDoc = documents.find((d) => d.fileId === selectedFileId) || null;

  return (
    <div className="app-shell">
      <TopBar
        selectedFile={pendingFile}
        onFileSelect={setPendingFile}
        onUpload={handleUpload}
        isUploading={isUploading}
        theme={theme}
        onToggleTheme={() => setTheme((t) => (t === "dark" ? "light" : "dark"))}
        userInitial="L"
      />

      <div className="app-body">
        <DocumentsSidebar
          documents={documents}
          selectedFileId={selectedFileId}
          onSelectDocument={setSelectedFileId}
          onRefresh={loadDocuments}
          isLoading={isLoadingDocs}
          loadError={loadDocsError}
        />

        <MainViewer
          selectedDoc={selectedDoc}
          result={selectedFileId ? results[selectedFileId] : null}
          isGenerating={isGenerating}
          error={generateError}
          onGenerate={handleGenerate}
        />

        <ChatPanel
          selectedFileId={selectedFileId}
          messages={selectedFileId ? chatsByDoc[selectedFileId] || [] : []}
          onSendMessage={handleSendChatMessage}
          isSending={isSendingChat}
        />
      </div>
    </div>
  );
}
