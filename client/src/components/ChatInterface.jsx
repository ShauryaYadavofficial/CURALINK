import { useEffect, useRef, useState } from "react";
import { useChat } from "../context/ChatContext";
import MessageBubble from "./MessageBubble";
import { exportChatToPDF } from "../utils/pdfExport";

export default function ChatInterface() {
  const {
    messages,
    isLoading,
    error,
    sendMessage,
    expandedQuery,
    patientContext,
    meta,
  } = useChat();

  const [input, setInput] = useState("");
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading]);

  const handleSend = async () => {
    const msg = input.trim();
    if (!msg || isLoading) return;
    setInput("");
    await sendMessage(msg);
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="flex flex-col h-full">
      {/* Top bar */}
      <header className="flex items-center justify-between gap-4 px-6 py-3 border-b
                   border-gray-800 bg-gray-900 shrink-0">
        {/* Left: Logo + Patient Info */}
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center
                          justify-center text-sm shrink-0">
            🧬
          </div>
          <div className="min-w-0">
            <h2 className="text-sm font-semibold text-white truncate">
              {patientContext.name || "Research Session"}
            </h2>
            <p className="text-xs text-gray-400 truncate">
              {patientContext.disease}
              {patientContext.location ? ` · ${patientContext.location}` : ""}
            </p>
          </div>
        </div>

        {/* Right: Metadata + Export Button */}
        <div className="flex items-center gap-2 shrink-0">
          {/* Export PDF Button - Visible when in chat */}
          {messages.length > 0 && (
            <button
              onClick={() => exportChatToPDF(patientContext, messages, patientContext.disease)}
              className="px-3 py-1.5 bg-green-600 hover:bg-green-700 text-white text-sm 
                         rounded-lg transition-colors flex items-center gap-1.5"
              title="Download analysis as PDF"
            >
              <span>📥</span>
              <span className="hidden sm:inline">Export PDF</span>
            </button>
          )}

          {/* Debug metadata ribbon */}
          {meta && (
            <div className="flex items-center gap-2 flex-wrap justify-end">
              {meta.contextSwitched && (
                <span className="badge bg-orange-900 text-orange-300 text-xs">
                  ⚡ Topic switched → {meta.resolvedDisease}
                </span>
              )}
              {meta.intent && (
                <span
                  className={`badge text-xs ${
                    meta.intent === "followup"
                      ? "bg-green-900 text-green-300"
                      : meta.intent === "newtopic"
                      ? "bg-orange-900 text-orange-300"
                      : "bg-gray-700 text-gray-300"
                  }`}
                >
                  {meta.intent === "followup"
                    ? "🔗 Follow-up"
                    : meta.intent === "newtopic"
                    ? "🆕 New topic"
                    : "💬 General"}
                </span>
              )}
              {meta.expandedQuery && (
                <span className="text-xs text-gray-500 max-w-xs truncate hidden lg:block">
                  🔍 {meta.expandedQuery}
                </span>
              )}
            </div>
          )}
        </div>
      </header>
      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-6 flex flex-col gap-6">
        {messages.length === 0 && !isLoading && (
          <div className="flex-1 flex items-center justify-center">
            <p className="text-gray-600 text-sm">
              Your research results will appear here.
            </p>
          </div>
        )}

        {messages.map((msg, i) => (
          <MessageBubble key={i} message={msg} />
        ))}

        {isLoading && (
          <div className="flex items-start gap-3 animate-fade-in">
            <div className="w-8 h-8 rounded-full bg-blue-600 flex items-center
                            justify-center text-xs shrink-0">
              AI
            </div>
            <div className="card flex gap-2 items-center text-sm text-gray-400">
              <span className="inline-flex gap-1">
                <span className="animate-bounce">●</span>
                <span className="animate-bounce [animation-delay:0.15s]">●</span>
                <span className="animate-bounce [animation-delay:0.3s]">●</span>
              </span>
              Retrieving research &amp; reasoning…
            </div>
          </div>
        )}

        {error && (
          <div className="text-red-400 text-sm text-center">{error}</div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* Quick suggestions */}
      {messages.length <= 1 && (
        <div className="px-4 pb-2 flex flex-wrap gap-2 justify-center">
          {[
            "Latest treatment options",
            "Ongoing clinical trials",
            "Top researchers",
            "Recent studies 2024",
          ].map((s) => (
            <button
              key={s}
              onClick={() => sendMessage(`${s} for ${patientContext.disease}`)}
              className="text-xs bg-gray-800 hover:bg-gray-700 text-gray-300
                         px-3 py-1.5 rounded-full transition-colors border
                         border-gray-700"
            >
              {s}
            </button>
          ))}
        </div>
      )}

      {/* Input */}
      <div className="px-4 pb-5 pt-2 border-t border-gray-800 bg-gray-950
                      shrink-0">
        <div className="flex gap-3 max-w-4xl mx-auto">
          <textarea
            rows={1}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask a follow-up question…"
            className="flex-1 bg-gray-800 border border-gray-700 rounded-xl
                       px-4 py-3 text-sm text-white placeholder-gray-500
                       focus:outline-none focus:border-blue-500 resize-none
                       transition-colors"
          />
          <button
            onClick={handleSend}
            disabled={!input.trim() || isLoading}
            className="btn-primary px-5 shrink-0"
          >
            Send
          </button>
        </div>
      </div>
    </div>
  );
}