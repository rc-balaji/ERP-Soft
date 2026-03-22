// app/(dashboard)/dashboard/ai/page.js
"use client";

import { useState, useRef, useEffect } from "react";
import { runFinanceAgent } from "@/lib/ai/agentRunner";
import AgentResponse from "@/components/ai/AgentResponse";
import QuickPrompts from "@/components/ai/QuickPrompts";
import { Send, Bot, Trash2, ChevronDown } from "lucide-react";

export default function AIAgentPage() {
  const [messages, setMessages]         = useState([]);
  const [input, setInput]               = useState("");
  const [loading, setLoading]           = useState(false);
  const [history, setHistory]           = useState([]);
  const [showPrompts, setShowPrompts]   = useState(true);
  const bottomRef                       = useRef(null);
  const inputRef                        = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  async function sendMessage(text) {
    const userText = (text || input).trim();
    if (!userText || loading) return;

    setInput("");
    setShowPrompts(false);
    setMessages(prev => [...prev, { role: "user", text: userText }]);
    setLoading(true);

    try {
      const result = await runFinanceAgent(userText, history);

      setMessages(prev => [...prev, { role: "agent", response: result }]);

      // Update conversation history (without the full response object)
      setHistory(result.conversationHistory || []);
    } catch (err) {
      console.error("Agent error:", err);
      setMessages(prev => [...prev, {
        role: "agent",
        response: {
          answer: `Sorry, I encountered an error: ${err.message}. Please check your Gemini API key in .env.local`,
          suggestions: ["Make sure NEXT_PUBLIC_GEMINI_API_KEY is set in .env.local", "Restart the dev server after adding the key"],
          severity: "critical",
          metrics: null,
          chartConfig: null,
        },
      }]);
    } finally {
      setLoading(false);
    }
  }

  function clearChat() {
    setMessages([]);
    setHistory([]);
    setShowPrompts(true);
  }

  function handleKey(e) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "calc(100vh - 108px)", maxWidth: 900, margin: "0 auto" }}>

      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16, flexShrink: 0 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{ width: 40, height: 40, borderRadius: 12, background: "linear-gradient(135deg, #3b82f6, #8b5cf6)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 20 }}>🤖</div>
          <div>
            <h2 style={{ fontSize: 18, fontWeight: 700 }}>FinanceAI Agent</h2>
            <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, color: "var(--text-secondary)" }}>
              <span style={{ width: 7, height: 7, borderRadius: "50%", background: "#10b981", display: "inline-block" }} />
              Live Firestore access · Gemini 1.5 Flash
            </div>
          </div>
        </div>
        {messages.length > 0 && (
          <button onClick={clearChat}
            style={{ display: "flex", alignItems: "center", gap: 6, background: "var(--bg)", border: "1px solid var(--border)", borderRadius: 8, padding: "7px 14px", fontSize: 12, cursor: "pointer", color: "var(--text-secondary)" }}>
            <Trash2 size={13} /> Clear chat
          </button>
        )}
      </div>

      {/* Chat Window */}
      <div style={{ flex: 1, overflowY: "auto", background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 14, display: "flex", flexDirection: "column" }}>

        {/* Empty state */}
        {messages.length === 0 && (
          <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: 40, textAlign: "center" }}>
            <div style={{ fontSize: 48, marginBottom: 16 }}>🤖</div>
            <h3 style={{ fontSize: 18, fontWeight: 700, marginBottom: 8 }}>FinanceAI is ready</h3>
            <p style={{ fontSize: 13, color: "var(--text-secondary)", maxWidth: 400, lineHeight: 1.6 }}>
              Ask me anything about your finances. I'll fetch live data from your database, generate charts, and give actionable recommendations.
            </p>
            <div style={{ display: "flex", gap: 10, marginTop: 20, flexWrap: "wrap", justifyContent: "center" }}>
              {["What's our profit this month?", "Show overdue invoices", "Who owes us money?"].map(q => (
                <button key={q} onClick={() => sendMessage(q)}
                  style={{ background: "var(--bg)", border: "1px solid var(--border)", borderRadius: 20, padding: "8px 16px", fontSize: 12, cursor: "pointer", color: "var(--text-primary)", transition: "all 0.15s" }}
                  onMouseEnter={e => { e.currentTarget.style.borderColor = "var(--accent)"; e.currentTarget.style.color = "var(--accent)"; }}
                  onMouseLeave={e => { e.currentTarget.style.borderColor = "var(--border)"; e.currentTarget.style.color = "var(--text-primary)"; }}
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Messages */}
        {messages.map((msg, i) => (
          <div key={i}>
            {msg.role === "user" ? (
              <div style={{ display: "flex", justifyContent: "flex-end", padding: "12px 20px" }}>
                <div style={{ background: "var(--accent)", color: "#fff", borderRadius: "12px 12px 3px 12px", padding: "10px 16px", fontSize: 13, maxWidth: "70%", lineHeight: 1.5 }}>
                  {msg.text}
                </div>
              </div>
            ) : (
              <div style={{ borderTop: i > 0 ? "1px solid var(--border)" : "none" }}>
                <AgentResponse response={msg.response} isLoading={false} />
              </div>
            )}
          </div>
        ))}

        {/* Loading */}
        {loading && (
          <div style={{ borderTop: messages.length > 0 ? "1px solid var(--border)" : "none" }}>
            <AgentResponse isLoading={true} />
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* Quick Prompts */}
      {showPrompts && (
        <div style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 14, marginTop: 10, flexShrink: 0 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 20px 0", cursor: "pointer" }}
            onClick={() => setShowPrompts(false)}>
            <span style={{ fontSize: 12, fontWeight: 600, color: "var(--text-secondary)" }}>Quick prompts</span>
            <ChevronDown size={14} color="var(--text-secondary)" />
          </div>
          <QuickPrompts onSelect={sendMessage} />
        </div>
      )}

      {/* Input */}
      <div style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 14, padding: "12px 16px", marginTop: 10, display: "flex", gap: 10, alignItems: "flex-end", flexShrink: 0 }}>
        <textarea
          ref={inputRef}
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={handleKey}
          placeholder="Ask about revenue, expenses, overdue invoices, cashflow forecast..."
          rows={1}
          style={{
            flex: 1, background: "none", border: "none", outline: "none",
            fontSize: 13, color: "var(--text-primary)", resize: "none",
            lineHeight: 1.5, maxHeight: 120, overflowY: "auto",
            fontFamily: "'DM Sans', sans-serif",
          }}
          onInput={e => {
            e.target.style.height = "auto";
            e.target.style.height = Math.min(e.target.scrollHeight, 120) + "px";
          }}
        />
        <button
          onClick={() => sendMessage()}
          disabled={loading || !input.trim()}
          style={{
            background: loading || !input.trim() ? "var(--border)" : "var(--accent)",
            color: "#fff", border: "none", borderRadius: 10,
            width: 36, height: 36, display: "flex", alignItems: "center",
            justifyContent: "center", cursor: loading || !input.trim() ? "not-allowed" : "pointer",
            flexShrink: 0, transition: "all 0.15s",
          }}
        >
          <Send size={15} />
        </button>
      </div>

      <style>{`
        @keyframes pulse {
          0%, 100% { opacity: 0.3; transform: scale(0.8); }
          50% { opacity: 1; transform: scale(1); }
        }
      `}</style>
    </div>
  );
}