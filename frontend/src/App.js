import React, { useState, useEffect, useCallback } from "react";
import "./App.css";
import TopBar from "./components/TopBar";
import DocumentsRail from "./components/DocumentsRail";
import MainViewer from "./components/MainViewer";
import ChatDrawer from "./components/ChatDrawer";
import AuthScreen from "./components/AuthScreen";
import { useAuth } from "./AuthContext";
import {
  uploadPdf,
  generateSummary,
  listDocuments,
  getDocumentDetail,
  askQuestion,
} from "./api/lectureApi";

export default function App() {
  const { user, isCheckingSession } = useAuth();

  // Documents list (left rail)
  const [documents, setDocuments] = useState([]);
  const [isLoadingDocs, setIsLoadingDocs] = useState(false);
  const [loadDocsError, setLoadDocsError] = useState(false);

  // Currently selected document + its detail (slide images etc.)
  const [selectedFileId, setSelectedFileId] = useState(null);
  const [docDetails, setDocDetails] = useState({}); // { [fileId]: detailObject }

  // Upload flow
  const [isUploading, setIsUploading] = useState(false);

  // Main viewer tabs + slide navigation
  const [activeTab, setActiveTab] = useState("slides");
  const [slideIndex, setSlideIndex] = useState(0);

  // AI-generated summary/key points/quiz — keyed by fileId
  const [results, setResults] = useState({});
  const [isGenerating, setIsGenerating] = useState(false);
  const [generateError, setGenerateError] = useState(null);

  // Chat drawer
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [chatsByDoc, setChatsByDoc] = useState({}); // { [fileId]: [{role, content}] }
  const [isSendingChat, setIsSendingChat] = useState(false);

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
    if (!user) {
      // Logged out (or not yet logged in) — clear any previous user's data
      // out of state so it can't linger visibly if the tab is reused.
      setDocuments([]);
      setSelectedFileId(null);
      setDocDetails({});
      setResults({});
      setChatsByDoc({});
      return;
    }
    loadDocuments();
  }, [user, loadDocuments]);

  const selectDocument = useCallback(async (fileId) => {
    setSelectedFileId(fileId);
    setActiveTab("slides");
    setSlideIndex(0);
    setGenerateError(null);

    // Fetch full detail (slide images) if we don't already have it cached.
    if (!docDetails[fileId]) {
      try {
        const detail = await getDocumentDetail(fileId);
        setDocDetails((prev) => ({ ...prev, [fileId]: detail }));
      } catch (err) {
        // Leave detail missing — MainViewer/SlideViewer handle the fallback gracefully.
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [docDetails]);

  const handleFileChosen = async (file) => {
    setIsUploading(true);
    try {
      const data = await uploadPdf(file);
      await loadDocuments();
      setDocDetails((prev) => ({ ...prev, [data.fileId]: data }));
      selectDocument(data.fileId);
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

  const selectedDoc = selectedFileId ? docDetails[selectedFileId] : null;

  if (isCheckingSession) {
    return (
      <div className="auth-loading-screen">
        <span className="spinner spinner-accent" style={{ width: 28, height: 28, borderWidth: 3 }} />
      </div>
    );
  }

  if (!user) {
    return <AuthScreen />;
  }

  return (
    <div className="app-shell">
      <TopBar isUploading={isUploading} onFileChosen={handleFileChosen} />

      <div className="app-body">
        <DocumentsRail
          documents={documents}
          selectedFileId={selectedFileId}
          onSelectDocument={selectDocument}
          onRefresh={loadDocuments}
          isLoading={isLoadingDocs}
          loadError={loadDocsError}
        />

        <MainViewer
          selectedDoc={selectedDoc}
          activeTab={activeTab}
          onTabChange={setActiveTab}
          slideIndex={slideIndex}
          onSlideIndexChange={(updater) =>
            setSlideIndex((prev) => (typeof updater === "function" ? updater(prev) : updater))
          }
          result={selectedFileId ? results[selectedFileId] : null}
          isGenerating={isGenerating}
          generateError={generateError}
          onGenerate={handleGenerate}
        />
      </div>

      <ChatDrawer
        isOpen={isChatOpen}
        onOpen={() => setIsChatOpen(true)}
        onClose={() => setIsChatOpen(false)}
        selectedFileId={selectedFileId}
        messages={selectedFileId ? chatsByDoc[selectedFileId] || [] : []}
        onSendMessage={handleSendChatMessage}
        isSending={isSendingChat}
      />
    </div>
  );
}
