// app/(dashboard)/dashboard/finance/balance-sheet/page.js
"use client";

import { useEffect, useState } from "react";
import { getBalanceSheetData } from "@/lib/firestore/finance";
// Add import
import BalanceDonut from "@/components/finance/BalanceDonut";

function fmt(n) { return "₹" + (Math.abs(n) || 0).toLocaleString("en-IN", { maximumFractionDigits: 0 }); }

function Section({ title, color, items, total, totalLabel }) {
  return (
    <div style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 14, overflow: "hidden", marginBottom: 16 }}>
      <div style={{ padding: "13px 20px", background: color + "12", borderBottom: "1px solid var(--border)", display: "flex", alignItems: "center", gap: 8 }}>
        <span style={{ width: 10, height: 10, borderRadius: "50%", background: color, display: "inline-block" }} />
        <span style={{ fontWeight: 700, fontSize: 14, color }}>{title}</span>
      </div>
      {items.map(([label, value, sub]) => (
        <div key={label} style={{ display: "flex", justifyContent: "space-between", padding: sub ? "8px 20px 8px 36px" : "11px 20px", borderBottom: "1px solid var(--border)", fontSize: 13 }}>
          <span style={{ color: sub ? "var(--text-secondary)" : "var(--text-primary)" }}>{label}</span>
          <span style={{ fontWeight: sub ? 400 : 600 }}>{fmt(value)}</span>
        </div>
      ))}
      <div style={{ display: "flex", justifyContent: "space-between", padding: "13px 20px", fontWeight: 800, fontSize: 15, background: "var(--bg)" }}>
        <span>{totalLabel}</span>
        <span style={{ color }}>{fmt(total)}</span>
      </div>
    </div>
  );
}

export default function BalanceSheetPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getBalanceSheetData().then(setData).finally(() => setLoading(false));
  }, []);

  if (loading) return <div style={{ padding: 40, textAlign: "center", color: "var(--text-secondary)" }}>Loading balance sheet...</div>;
  if (!data) return null;

  const isBalanced = Math.abs(data.assets.totalAssets - (data.liabilities.totalLiabilities + data.equity.totalEquity)) < 1;

  return (
    <div style={{ maxWidth: 700, margin: "0 auto" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
        <div>
          <h2 style={{ fontSize: 18, fontWeight: 700 }}>Balance Sheet</h2>
          <p style={{ fontSize: 13, color: "var(--text-secondary)" }}>As of {new Date().toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}</p>
        </div>
        <span style={{
          background: isBalanced ? "#f0fdf4" : "#fef2f2",
          color: isBalanced ? "#16a34a" : "#dc2626",
          border: `1px solid ${isBalanced ? "#bbf7d0" : "#fecaca"}`,
          padding: "4px 12px", borderRadius: 20, fontSize: 12, fontWeight: 600,
        }}>
          {isBalanced ? "✓ Balanced" : "✗ Out of Balance"}
        </span>
      </div>

      {/* Accounting Equation Banner */}
      <div style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 12, padding: "14px 20px", marginBottom: 24, display: "flex", justifyContent: "space-around", textAlign: "center" }}>
        {[
          { label: "Total Assets", value: fmt(data.assets.totalAssets), color: "#2563eb" },
          { label: "=", value: "", color: "var(--text-secondary)" },
          { label: "Total Liabilities", value: fmt(data.liabilities.totalLiabilities), color: "#dc2626" },
          { label: "+", value: "", color: "var(--text-secondary)" },
          { label: "Total Equity", value: fmt(data.equity.totalEquity), color: "#16a34a" },
        ].map((item, i) => (
          <div key={i}>
            {item.value ? (
              <>
                <div style={{ fontSize: 20, fontWeight: 800, color: item.color }}>{item.value}</div>
                <div style={{ fontSize: 11, color: "var(--text-secondary)", marginTop: 2 }}>{item.label}</div>
              </>
            ) : (
              <div style={{ fontSize: 24, fontWeight: 300, color: "var(--text-secondary)", paddingTop: 8 }}>{item.label}</div>
            )}
          </div>
        ))}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 280px", gap: 16, marginBottom: 24 }}>
        <div style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 14, padding: 20 }}>
          <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 4 }}>Financial Position</div>
          <div style={{ fontSize: 12, color: "var(--text-secondary)", marginBottom: 14 }}>Assets vs Liabilities vs Equity</div>
          <BalanceDonut
            assets={data?.assets?.totalAssets}
            liabilities={data?.liabilities?.totalLiabilities}
            equity={data?.equity?.totalEquity}
            loading={loading}
          />
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {[
            { label: "Total Assets", value: fmt(data?.assets?.totalAssets), color: "#2563eb" },
            { label: "Total Liabilities", value: fmt(data?.liabilities?.totalLiabilities), color: "#dc2626" },
            { label: "Total Equity", value: fmt(data?.equity?.totalEquity), color: "#16a34a" },
          ].map(({ label, value, color }) => (
            <div key={label} style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 12, padding: "14px 18px" }}>
              <div style={{ fontSize: 12, color: "var(--text-secondary)" }}>{label}</div>
              <div style={{ fontSize: 20, fontWeight: 800, color, marginTop: 4 }}>{value}</div>
            </div>
          ))}
        </div>
      </div>

      <Section
        title="ASSETS"
        color="#2563eb"
        items={[
          ["Cash & Bank (Collected Revenue)", data.assets.cash, true],
          ["Accounts Receivable (Pending)", data.assets.accountsReceivable, true],
        ]}
        total={data.assets.totalAssets}
        totalLabel="Total Assets"
      />

      <Section
        title="LIABILITIES"
        color="#dc2626"
        items={[
          ["Accounts Payable (Unpaid Expenses)", data.liabilities.accountsPayable, true],
          ["GST / Tax Payable (18%)", data.liabilities.taxPayable, true],
        ]}
        total={data.liabilities.totalLiabilities}
        totalLabel="Total Liabilities"
      />

      <Section
        title="EQUITY"
        color="#16a34a"
        items={[
          ["Retained Earnings (Net Profit)", data.equity.retainedEarnings, true],
        ]}
        total={data.equity.totalEquity}
        totalLabel="Total Equity"
      />

      <div style={{ background: "var(--bg)", borderRadius: 12, padding: "14px 20px", fontSize: 12, color: "var(--text-secondary)", border: "1px solid var(--border)" }}>
        ℹ️ This balance sheet is auto-calculated from your invoices and expenses. For precise accounting, use Journal Entries to record all transactions.
      </div>
    </div>
  );
}