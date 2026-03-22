// app/(dashboard)/dashboard/finance/reports/page.js
"use client";

import { useEffect, useState } from "react";
import { getInvoices, getExpenses } from "@/lib/firestore/finance";
import { getMonthlyChartData } from "@/lib/firestore/finance";
import ExpenseBarChart from "@/components/finance/ExpenseBarChart";
import ProfitTrendChart from "@/components/finance/ProfitTrendChart";

function fmt(n) { return "₹" + (n || 0).toLocaleString("en-IN", { maximumFractionDigits: 0 }); }

export default function ReportsPage() {
  const [data, setData]         = useState(null);
  const [chartData, setChartData] = useState(null);
  const [loading, setLoading]   = useState(true);

  useEffect(() => {
    async function load() {
      const [invoices, expenses, charts] = await Promise.all([
        getInvoices(), getExpenses(), getMonthlyChartData(),
      ]);

      const revenue = invoices.filter(i => i.status === "paid").reduce((s, i) => s + (i.total || 0), 0);
      const pending = invoices.filter(i => i.status === "sent").reduce((s, i) => s + (i.total || 0), 0);
      const overdue = invoices.filter(i => i.status === "overdue").reduce((s, i) => s + (i.total || 0), 0);

      const catMap = {};
      let totalExp = 0;
      expenses.forEach(e => {
        catMap[e.category] = (catMap[e.category] || 0) + (e.amount || 0);
        totalExp += e.amount || 0;
      });

      setData({ revenue, pending, overdue, totalExp, netProfit: revenue - totalExp, catMap });
      setChartData(charts);
      setLoading(false);
    }
    load();
  }, []);

  if (loading) return (
    <div style={{ padding: 40, textAlign: "center", color: "var(--text-secondary)" }}>Loading report...</div>
  );

  const isProfit = (data?.netProfit || 0) >= 0;

  return (
    <div style={{ maxWidth: 860, margin: "0 auto" }}>
      <div style={{ marginBottom: 24 }}>
        <h2 style={{ fontSize: 18, fontWeight: 700 }}>P&L Report</h2>
        <p style={{ fontSize: 13, color: "var(--text-secondary)" }}>Profit & Loss — Sep 2024 to Mar 2025</p>
      </div>

      {/* Summary Cards */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 14, marginBottom: 24 }}>
        {[
          { label: "Total Revenue",  value: fmt(data?.revenue),    color: "#16a34a", bg: "#f0fdf4" },
          { label: "Total Expenses", value: fmt(data?.totalExp),   color: "#dc2626", bg: "#fef2f2" },
          { label: isProfit ? "Net Profit" : "Net Loss", value: fmt(Math.abs(data?.netProfit)), color: isProfit ? "#16a34a" : "#dc2626", bg: isProfit ? "#f0fdf4" : "#fef2f2" },
        ].map(({ label, value, color, bg }) => (
          <div key={label} style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 14, padding: 20 }}>
            <div style={{ fontSize: 12, color: "var(--text-secondary)", marginBottom: 6 }}>{label}</div>
            <div style={{ fontSize: 24, fontWeight: 800, color }}>{value}</div>
          </div>
        ))}
      </div>

      {/* Charts Row */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 24 }}>
        {/* Profit Trend */}
        <div style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 14, padding: 20 }}>
          <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 4 }}>Net Profit Trend</div>
          <div style={{ fontSize: 12, color: "var(--text-secondary)", marginBottom: 14 }}>Monthly profit/loss</div>
          <ProfitTrendChart data={chartData?.monthly} loading={!chartData} />
        </div>

        {/* Expense by Category */}
        <div style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 14, padding: 20 }}>
          <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 4 }}>Expenses by Category</div>
          <div style={{ fontSize: 12, color: "var(--text-secondary)", marginBottom: 14 }}>All time breakdown</div>
          <ExpenseBarChart data={chartData?.expenseByCategory} loading={!chartData} />
        </div>
      </div>

      {/* P&L Table */}
      <div style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 14, overflow: "hidden", marginBottom: 16 }}>
        <div style={{ padding: "14px 20px", fontWeight: 700, fontSize: 14, borderBottom: "1px solid var(--border)", background: "var(--bg)" }}>
          Income Statement
        </div>
        {[
          { label: "Revenue (Paid Invoices)", value: data?.revenue,    bold: true, color: "#16a34a" },
          { label: "Pending Receivables",     value: data?.pending,    color: "#f59e0b" },
          { label: "Overdue Receivables",     value: data?.overdue,    color: "#dc2626" },
          { label: "─── EXPENSES ───", value: null, section: true },
          { label: "Total Operating Expenses",value: -data?.totalExp,  bold: true, color: "#dc2626" },
          ...Object.entries(data?.catMap || {}).sort((a, b) => b[1] - a[1]).map(([cat, amt]) => ({
            label: `  ${cat}`, value: -amt,
          })),
          { label: "─── RESULT ───", value: null, section: true },
          { label: isProfit ? "NET PROFIT" : "NET LOSS", value: data?.netProfit, bold: true, color: isProfit ? "#16a34a" : "#dc2626", large: true },
        ].map((row, i) => (
          row.section ? (
            <div key={i} style={{ padding: "8px 20px", fontSize: 11, fontWeight: 700, color: "var(--text-secondary)", textTransform: "uppercase", letterSpacing: "0.08em", background: "var(--bg)", borderTop: "1px solid var(--border)", borderBottom: "1px solid var(--border)" }}>
              {row.label}
            </div>
          ) : (
            <div key={i} style={{ display: "flex", justifyContent: "space-between", padding: "11px 20px", borderBottom: "1px solid var(--border)", fontSize: row.large ? 15 : 13, fontWeight: row.bold ? 700 : 400 }}>
              <span>{row.label}</span>
              <span style={{ color: row.color || "var(--text-primary)" }}>
                {row.value !== undefined && row.value !== null ? (row.value < 0 ? `-${fmt(Math.abs(row.value))}` : fmt(row.value)) : ""}
              </span>
            </div>
          )
        ))}
      </div>
    </div>
  );
}