import React, { useState, useRef, useEffect } from "react";
import { ChatBubbleIcon, CloseIcon, SendIcon, SparkleIcon } from "./Icons";

/**
 * Floating "Ask AI" button + a slide-in chat drawer (overlay), instead of a
 * permanently docked sidebar. Lets the user ask questions about whichever
 * document is currently selected.
 */
export default function ChatDrawer({
  isOpen,
  onOpen,
  onClose,
  selectedFileId,
  messages,
  onSendMessage,
  isSending,
}) {
  const [input, setInput] = useState("");
  const messagesEndRef = useRef(null);

  useEffect(() => {
    if (isOpen) messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isSending, isOpen]);

  const handleSend = () => {
    const question = input.trim();
    if (!question || !selectedFileId || isSending) return;
    onSendMessage(question);
    setInput("");
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  if (!isOpen) {
    return (
      <button className="chat-fab" onClick={onOpen} title="Ask AI about your documents">
        <ChatBubbleIcon />
      </button>
    );
  }

  return (
    <>
      <div className="chat-backdrop" onClick={onClose} />
      <div className="chat-drawer">
        <div className="chat-drawer-header">
          <div className="chat-drawer-title">
            <span className="badge-icon">
              <SparkleIcon width={15} height={15} />
            </span>
            Chat
          </div>
          <button className="chat-close-btn" onClick={onClose}>
            <CloseIcon />
          </button>
        </div>

        {messages.length === 0 ? (
          <div className="chat-empty-state">
            <div className="empty-icon-badge">
              <ChatBubbleIcon width={26} height={26} />
            </div>
            <p>Ask a question about your documents</p>
          </div>
        ) : (
          <div className="chat-messages">
            {messages.map((m, idx) => (
              <div key={idx} className={`chat-bubble ${m.role}`}>
                {m.content}
              </div>
            ))}
            {isSending && <div className="chat-bubble assistant pending">Thinking...</div>}
            <div ref={messagesEndRef} />
          </div>
        )}

        <div className="chat-input-row">
          <input
            className="chat-input"
            type="text"
            placeholder={selectedFileId ? "Ask a question..." : "Select a document first"}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={!selectedFileId}
            autoFocus
          />
          <button
            className="chat-send-btn"
            onClick={handleSend}
            disabled={!selectedFileId || !input.trim() || isSending}
          >
            <SendIcon />
          </button>
        </div>
      </div>
    </>
  );
}
