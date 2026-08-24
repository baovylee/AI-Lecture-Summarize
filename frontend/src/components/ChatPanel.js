import React, { useState, useRef, useEffect } from "react";
import { ChatBubbleIcon, SendIcon } from "./Icons";

/**
 * Right-side chat panel. Lets the user ask questions about the currently
 * selected document; messages are kept per-document by the parent (App.js).
 */
export default function ChatPanel({
  selectedFileId,
  messages,
  onSendMessage,
  isSending,
}) {
  const [input, setInput] = useState("");
  const messagesEndRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isSending]);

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

  return (
    <aside className="chat-panel">
      <div className="chat-header">Chat</div>

      {messages.length === 0 ? (
        <div className="chat-empty-state">
          <ChatBubbleIcon />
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
        />
        <button
          className="chat-send-btn"
          onClick={handleSend}
          disabled={!selectedFileId || !input.trim() || isSending}
        >
          <SendIcon />
        </button>
      </div>
    </aside>
  );
}
