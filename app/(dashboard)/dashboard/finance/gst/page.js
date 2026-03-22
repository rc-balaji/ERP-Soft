// app/(dashboard)/dashboard/finance/gst/page.js
"use client";

import { useEffect, useState } from "react";
import { getGSTReport } from "@/lib/firestore/finance";
// Add these imports at top of gst/page.js
import GSTChart from "@/components/finance/GSTChart";
import { getMonthlyChartData } from "@/lib/firestore/finance";



function fmt(n) { return "₹" + (n || 0).toLocaleString("en-IN", { maximumFractionDigits: 0 }); }
function fmtPct(n) { return (n || 0).toFixed(1) + "%"; }

export default function GSTPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState("gstr1");


  // Add chartData state
  const [chartData, setChartData] = useState(null);

  // Update useEffect
  useEffect(() => {
    async function load() {
      const [gstData, charts] = await Promise.all([getGSTReport(), getMonthlyChartData()]);
      setData(gstData);
      setChartData(charts);
      setLoading(false);
    }
    load();
  }, []);

  useEffect(() => {
    getGSTReport().then(setData).finally(() => setLoading(false));
  }, []);

  if (loading) return <div style={{ padding: 40, textAlign: "center", color: "var(--text-secondary)" }}>Loading GST report...</div>;
  if (!data) return null;

  const tabs = [
    { id: "gstr1", label: "GSTR-1 (Output Tax)" },
    { id: "gstr3b", label: "GSTR-3B (Summary)" },
    { id: "rates", label: "By Tax Rate" },
    { id: "invoices", label: "All Invoices" },
  ];

  return (
    <div style={{ maxWidth: 800, margin: "0 auto" }}>
      <div style={{ marginBottom: 24 }}>
        <h2 style={{ fontSize: 18, fontWeight: 700 }}>GST Tax Report</h2>
        <p style={{ fontSize: 13, color: "var(--text-secondary)" }}>India GST compliance — GSTR-1 & GSTR-3B</p>
      </div>

      {/* Summary Cards */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 14, marginBottom: 24 }}>
        {[
          { label: "Total Output GST", value: fmt(data.gstr1.gst), sub: `On ${data.gstr1.count} paid invoices`, color: "#2563eb", bg: "#eff6ff" },
          { label: "CGST Collected", value: fmt(data.gstr1.cgst), sub: "Central GST (50% of GST)", color: "#8b5cf6", bg: "#f5f3ff" },
          { label: "SGST Collected", value: fmt(data.gstr1.sgst), sub: "State GST (50% of GST)", color: "#0891b2", bg: "#ecfeff" },
        ].map(({ label, value, sub, color, bg }) => (
          <div key={label} style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 14, padding: 18 }}>
            <div style={{ fontSize: 11, color: "var(--text-secondary)", marginBottom: 6 }}>{label}</div>
            <div style={{ fontSize: 22, fontWeight: 800, color, marginBottom: 4 }}>{value}</div>
            <div style={{ fontSize: 11, color: "var(--text-secondary)" }}>{sub}</div>
          </div>
        ))}
      </div>

      {/* GST Monthly Chart — add after summary cards, before tabs */}
      <div style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 14, padding: 20, marginBottom: 20 }}>
        <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 4 }}>Monthly GST Collection</div>
        <div style={{ fontSize: 12, color: "var(--text-secondary)", marginBottom: 14 }}>CGST + SGST by month</div>
        <GSTChart data={chartData?.gst} loading={!chartData} />
      </div>

      {/* Tabs */}
      <div style={{ display: "flex", gap: 4, marginBottom: 20, background: "var(--bg)", padding: 4, borderRadius: 10, border: "1px solid var(--border)" }}>
        {tabs.map(t => (
          <button key={t.id} onClick={() => setTab(t.id)}
            style={{
              flex: 1, padding: "7px 10px", borderRadius: 8, border: "none", cursor: "pointer", fontSize: 12, fontWeight: 600, transition: "all 0.15s",
              background: tab === t.id ? "var(--surface)" : "transparent",
              color: tab === t.id ? "var(--text-primary)" : "var(--text-secondary)",
              boxShadow: tab === t.id ? "0 1px 4px rgba(0,0,0,0.08)" : "none",
            }}>
            {t.label}
          </button>
        ))}
      </div>

      {/* GSTR-1 */}
      {tab === "gstr1" && (
        <div style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 14, overflow: "hidden" }}>
          <div style={{ padding: "14px 20px", fontWeight: 700, fontSize: 14, borderBottom: "1px solid var(--border)", background: "var(--bg)" }}>
            GSTR-1 — Outward Supplies (Paid Invoices)
          </div>
          {[
            ["Taxable Value", fmt(data.gstr1.taxable)],
            ["Total GST", fmt(data.gstr1.gst)],
            ["CGST", fmt(data.gstr1.cgst)],
            ["SGST", fmt(data.gstr1.sgst)],
            ["Total Invoice Value (incl. GST)", fmt(data.gstr1.total)],
            ["Number of Invoices", data.gstr1.count],
          ].map(([label, val], i, arr) => (
            <div key={label} style={{ display: "flex", justifyContent: "space-between", padding: "12px 20px", borderBottom: i < arr.length - 1 ? "1px solid var(--border)" : "none", fontSize: 13 }}>
              <span style={{ color: "var(--text-secondary)" }}>{label}</span>
              <span style={{ fontWeight: 600 }}>{val}</span>
            </div>
          ))}
        </div>
      )}

      {/* GSTR-3B */}
      {tab === "gstr3b" && (
        <div style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 14, overflow: "hidden" }}>
          <div style={{ padding: "14px 20px", fontWeight: 700, fontSize: 14, borderBottom: "1px solid var(--border)", background: "var(--bg)" }}>
            GSTR-3B — Monthly Summary Return
          </div>
          {[
            ["3.1 — Output Tax Liability", fmt(data.gstr3b.outputTax), "#dc2626"],
            ["3.2 — Input Tax Credit (ITC)", fmt(data.gstr3b.inputCredit), "#16a34a"],
            ["Tax Payable (Net)", fmt(data.gstr3b.netPayable), "#2563eb"],
          ].map(([label, val, color]) => (
            <div key={label} style={{ display: "flex", justifyContent: "space-between", padding: "14px 20px", borderBottom: "1px solid var(--border)", fontSize: 13 }}>
              <span>{label}</span>
              <span style={{ fontWeight: 700, fontSize: 15, color }}>{val}</span>
            </div>
          ))}
          <div style={{ padding: "12px 20px", fontSize: 12, color: "var(--text-secondary)", background: "var(--bg)" }}>
            ℹ️ Input Tax Credit requires purchase invoices with GST numbers. Link vendor invoices to enable ITC calculation.
          </div>
        </div>
      )}

      {/* By Rate */}
      {tab === "rates" && (
        <div style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 14, overflow: "hidden" }}>
          <div style={{ padding: "14px 20px", fontWeight: 700, fontSize: 14, borderBottom: "1px solid var(--border)", background: "var(--bg)" }}>
            GST by Rate Slab
          </div>
          {data.byRate.length === 0 ? (
            <div style={{ padding: 32, textAlign: "center", color: "var(--text-secondary)", fontSize: 13 }}>No data</div>
          ) : data.byRate.map((r, i) => (
            <div key={r.rate} style={{ display: "grid", gridTemplateColumns: "80px 1fr 1fr 80px", gap: 12, padding: "12px 20px", borderBottom: i < data.byRate.length - 1 ? "1px solid var(--border)" : "none", fontSize: 13, alignItems: "center" }}>
              <span style={{ fontWeight: 700, color: "var(--accent)" }}>{r.rate}% GST</span>
              <span style={{ color: "var(--text-secondary)" }}>Taxable: {fmt(r.taxable)}</span>
              <span style={{ color: "var(--text-secondary)" }}>GST: {fmt(r.gst)}</span>
              <span style={{ textAlign: "right", color: "var(--text-secondary)" }}>{r.count} inv.</span>
            </div>
          ))}
        </div>
      )}

      {/* All Invoices */}
      {tab === "invoices" && (
        <div style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 14, overflow: "hidden" }}>
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead>
              <tr style={{ background: "var(--bg)" }}>
                {["Invoice #", "Customer", "Taxable", "GST Rate", "GST Amt", "Total", "Status"].map(h => (
                  <th key={h} style={{ padding: "10px 14px", textAlign: "left", fontSize: 11, fontWeight: 600, color: "var(--text-secondary)", textTransform: "uppercase", borderBottom: "1px solid var(--border)" }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.allInvoices.map((inv, i) => (
                <tr key={inv.id} style={{ borderBottom: i < data.allInvoices.length - 1 ? "1px solid var(--border)" : "none", fontSize: 12 }}>
                  <td style={{ padding: "10px 14px", fontWeight: 600, color: "var(--accent)" }}>{inv.invoiceNumber}</td>
                  <td style={{ padding: "10px 14px" }}>{inv.customerName}</td>
                  <td style={{ padding: "10px 14px" }}>{fmt((inv.subtotal || 0) - (inv.discountAmt || 0))}</td>
                  <td style={{ padding: "10px 14px" }}>{inv.taxRate || 0}%</td>
                  <td style={{ padding: "10px 14px", fontWeight: 600 }}>{fmt(inv.taxAmt)}</td>
                  <td style={{ padding: "10px 14px", fontWeight: 700 }}>{fmt(inv.total)}</td>
                  <td style={{ padding: "10px 14px" }}>
                    <span style={{
                      fontSize: 10, padding: "2px 8px", borderRadius: 20, fontWeight: 600, textTransform: "capitalize",
                      background: inv.status === "paid" ? "#f0fdf4" : inv.status === "overdue" ? "#fef2f2" : "#eff6ff",
                      color: inv.status === "paid" ? "#16a34a" : inv.status === "overdue" ? "#dc2626" : "#2563eb",
                    }}>{inv.status}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}