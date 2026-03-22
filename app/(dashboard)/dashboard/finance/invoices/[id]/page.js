// app/(dashboard)/dashboard/finance/invoices/[id]/page.js
"use client";

import { useEffect, useState, useRef } from "react";
import { useParams, useRouter } from "next/navigation";
import { getInvoice, updateInvoiceStatus } from "@/lib/firestore/finance";
import { ArrowLeft, Download, CheckCircle, Printer,Send } from "lucide-react";

const STATUS_STYLES = {
  draft:   { bg: "#f1f5f9", color: "#475569" },
  sent:    { bg: "#eff6ff", color: "#2563eb" },
  paid:    { bg: "#f0fdf4", color: "#16a34a" },
  overdue: { bg: "#fef2f2", color: "#dc2626" },
};

function fmt(n) { return "₹" + (n || 0).toLocaleString("en-IN", { maximumFractionDigits: 2 }); }

export default function InvoiceDetailPage() {
  const { id } = useParams();
  const router = useRouter();
  const printRef = useRef();
  const [invoice, setInvoice] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getInvoice(id).then(setInvoice).finally(() => setLoading(false));
  }, [id]);

  async function handleMarkPaid() {
    await updateInvoiceStatus(id, "paid", { paidAt: new Date().toISOString() });
    setInvoice(prev => ({ ...prev, status: "paid" }));
  }

  function handlePrint() { window.print(); }

  async function handlePDF() {
    const html2pdf = (await import("html2pdf.js")).default;
    html2pdf().set({
      margin: 10, filename: `${invoice.invoiceNumber}.pdf`,
      html2canvas: { scale: 2 }, jsPDF: { format: "a4" },
    }).from(printRef.current).save();
  }

  if (loading) return <div style={{ padding: 40, textAlign: "center", color: "var(--text-secondary)" }}>Loading...</div>;
  if (!invoice) return <div style={{ padding: 40, textAlign: "center", color: "var(--text-secondary)" }}>Invoice not found</div>;

  const s = STATUS_STYLES[invoice.status] || STATUS_STYLES.draft;

  return (
    <div style={{ maxWidth: 800, margin: "0 auto" }}>
      {/* Actions Bar */}
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 20 }}>
        <button onClick={() => router.back()} style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 8, padding: "7px 8px", cursor: "pointer", color: "var(--text-secondary)", display: "flex" }}>
          <ArrowLeft size={16} />
        </button>
        <div style={{ flex: 1 }}>
          <h2 style={{ fontSize: 18, fontWeight: 700 }}>{invoice.invoiceNumber}</h2>
        </div>
        <span style={{ background: s.bg, color: s.color, padding: "4px 12px", borderRadius: 20, fontSize: 12, fontWeight: 600, textTransform: "capitalize" }}>{invoice.status}</span>
        
        {invoice.status === "draft" && (
  <button
    onClick={async () => {
      await updateInvoiceStatus(id, "sent");
      setInvoice(prev => ({ ...prev, status: "sent" }));
    }}
    style={{
      display: "flex", alignItems: "center", gap: 6,
      background: "#eff6ff", border: "1px solid #bfdbfe",
      borderRadius: 8, padding: "8px 14px",
      cursor: "pointer", color: "#2563eb",
      fontSize: 13, fontWeight: 600,
    }}
  >
    <Send size={14} /> Send Invoice
  </button>
)}
        
        {invoice.status !== "paid" && (
          <button onClick={handleMarkPaid} style={{ display: "flex", alignItems: "center", gap: 6, background: "#f0fdf4", border: "1px solid #bbf7d0", borderRadius: 8, padding: "8px 14px", cursor: "pointer", color: "#16a34a", fontSize: 13, fontWeight: 600 }}>
            <CheckCircle size={14} /> Mark Paid
          </button>
        )}
        <button onClick={handlePDF} style={{ display: "flex", alignItems: "center", gap: 6, background: "var(--accent)", color: "#fff", border: "none", borderRadius: 8, padding: "8px 14px", cursor: "pointer", fontSize: 13, fontWeight: 600 }}>
          <Download size={14} /> PDF
        </button>
      </div>

      {/* Invoice Document */}
      <div ref={printRef} style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 14, padding: 40 }}>
        {/* Invoice Header */}
        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 36 }}>
          <div>
            <div style={{ fontSize: 22, fontWeight: 800, color: "var(--accent)", marginBottom: 4 }}>INVOICE</div>
            <div style={{ fontSize: 13, color: "var(--text-secondary)" }}>{invoice.invoiceNumber}</div>
          </div>
          <div style={{ textAlign: "right" }}>
            <div style={{ fontWeight: 700, fontSize: 16 }}>NexERP</div>
            <div style={{ fontSize: 12, color: "var(--text-secondary)", marginTop: 4 }}>enterprise@nexerp.com</div>
          </div>
        </div>

        {/* Bill To + Dates */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 24, marginBottom: 28 }}>
          <div>
            <div style={{ fontSize: 11, fontWeight: 600, color: "var(--text-secondary)", textTransform: "uppercase", marginBottom: 6 }}>Bill To</div>
            <div style={{ fontWeight: 600 }}>{invoice.customerName}</div>
            <div style={{ fontSize: 13, color: "var(--text-secondary)" }}>{invoice.customerEmail}</div>
          </div>
          <div style={{ textAlign: "right" }}>
            <div style={{ fontSize: 12, color: "var(--text-secondary)", marginBottom: 4 }}>Issue Date: <strong>{invoice.issueDate}</strong></div>
            <div style={{ fontSize: 12, color: "var(--text-secondary)" }}>Due Date: <strong>{invoice.dueDate || "—"}</strong></div>
          </div>
        </div>

        {/* Line Items Table */}
        <table style={{ width: "100%", borderCollapse: "collapse", marginBottom: 24 }}>
          <thead>
            <tr style={{ background: "var(--bg)" }}>
              {["Description", "Qty", "Rate", "Amount"].map(h => (
                <th key={h} style={{ padding: "10px 14px", textAlign: h === "Description" ? "left" : "right", fontSize: 11, fontWeight: 600, color: "var(--text-secondary)", textTransform: "uppercase", borderBottom: "2px solid var(--border)" }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {(invoice.lineItems || []).map((item, i) => (
              <tr key={i} style={{ borderBottom: "1px solid var(--border)" }}>
                <td style={{ padding: "11px 14px", fontSize: 13 }}>{item.description}</td>
                <td style={{ padding: "11px 14px", fontSize: 13, textAlign: "right" }}>{item.qty}</td>
                <td style={{ padding: "11px 14px", fontSize: 13, textAlign: "right" }}>{fmt(item.rate)}</td>
                <td style={{ padding: "11px 14px", fontSize: 13, textAlign: "right", fontWeight: 600 }}>{fmt(item.amount)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        {/* Totals */}
        <div style={{ display: "flex", justifyContent: "flex-end" }}>
          <div style={{ width: 260 }}>
            {[
              ["Subtotal", fmt(invoice.subtotal)],
              [`Discount (${invoice.discount || 0}%)`, `-${fmt(invoice.discountAmt)}`],
              [`GST (${invoice.taxRate || 0}%)`, fmt(invoice.taxAmt)],
            ].map(([label, val]) => (
              <div key={label} style={{ display: "flex", justifyContent: "space-between", fontSize: 13, marginBottom: 7, color: "var(--text-secondary)" }}>
                <span>{label}</span><span>{val}</span>
              </div>
            ))}
            <div style={{ borderTop: "2px solid var(--border)", paddingTop: 10, display: "flex", justifyContent: "space-between", fontWeight: 800, fontSize: 17 }}>
              <span>Total</span><span style={{ color: "var(--accent)" }}>{fmt(invoice.total)}</span>
            </div>
          </div>
        </div>

        {invoice.notes && (
          <div style={{ marginTop: 28, paddingTop: 20, borderTop: "1px solid var(--border)" }}>
            <div style={{ fontSize: 11, fontWeight: 600, color: "var(--text-secondary)", textTransform: "uppercase", marginBottom: 6 }}>Notes</div>
            <div style={{ fontSize: 13, color: "var(--text-secondary)" }}>{invoice.notes}</div>
          </div>
        )}
      </div>
    </div>
  );
}