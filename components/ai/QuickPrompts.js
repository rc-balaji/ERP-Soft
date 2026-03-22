// components/ai/QuickPrompts.js
"use client";

export const QUICK_PROMPTS = [
  { label: "📊 Monthly Overview",    prompt: "Give me a complete financial overview for the last 6 months with charts" },
  { label: "⚠️ Overdue Analysis",    prompt: "Analyze all overdue invoices, show aging breakdown and which customers owe the most" },
  { label: "💸 Expense Breakdown",   prompt: "Break down all expenses by category with percentages and show where we're overspending" },
  { label: "👥 Top Customers",       prompt: "Who are our top 5 customers by revenue? Show payment behavior and any risks" },
  { label: "📈 Profit Trend",        prompt: "Show me the profit trend month by month and forecast next month" },
  { label: "🏦 Cash Flow",           prompt: "What's our current cash position? What's the cashflow forecast for next month?" },
  { label: "🧾 GST Summary",         prompt: "Summarize GST collected by month and what we owe the government" },
  { label: "🔴 Critical Issues",     prompt: "What are the most critical financial risks right now that need immediate attention?" },
  { label: "📉 Last 2 Weeks",        prompt: "What happened financially in the last 2 weeks? Show liabilities, collections, and expenses" },
  { label: "💰 Revenue vs Budget",   prompt: "Compare our monthly revenue against our expenses. Are we profitable each month?" },
];

export default function QuickPrompts({ onSelect }) {
  return (
    <div style={{ padding: "16px 20px" }}>
      <div style={{ fontSize: 12, fontWeight: 600, color: "var(--text-secondary)", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: 10 }}>
        Quick Analysis
      </div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
        {QUICK_PROMPTS.map(({ label, prompt }) => (
          <button
            key={label}
            onClick={() => onSelect(prompt)}
            style={{
              background: "var(--bg)", border: "1px solid var(--border)",
              borderRadius: 20, padding: "6px 14px",
              fontSize: 12, color: "var(--text-primary)",
              cursor: "pointer", transition: "all 0.15s",
              whiteSpace: "nowrap",
            }}
            onMouseEnter={e => { e.currentTarget.style.background = "var(--accent)"; e.currentTarget.style.color = "#fff"; e.currentTarget.style.borderColor = "var(--accent)"; }}
            onMouseLeave={e => { e.currentTarget.style.background = "var(--bg)"; e.currentTarget.style.color = "var(--text-primary)"; e.currentTarget.style.borderColor = "var(--border)"; }}
          >
            {label}
          </button>
        ))}
      </div>
    </div>
  );
}