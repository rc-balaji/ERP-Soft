// app/(dashboard)/dashboard/finance/invoices/new/page.js
"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { createInvoice, getNextInvoiceNumber } from "@/lib/firestore/finance";
import { Plus, Trash2, ArrowLeft } from "lucide-react";

const TAX_RATES = [0, 5, 12, 18, 28];

const emptyLine = () => ({ description: "", qty: 1, rate: 0, amount: 0 });

export default function NewInvoicePage() {
  const router = useRouter();
  const [invoiceNumber, setInvoiceNumber] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [issueDate, setIssueDate] = useState(new Date().toISOString().split("T")[0]);
  const [dueDate, setDueDate] = useState("");
  const [lineItems, setLineItems] = useState([emptyLine()]);
  const [taxRate, setTaxRate] = useState(18);
  const [discount, setDiscount] = useState(0);
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    getNextInvoiceNumber().then(setInvoiceNumber);
  }, []);

  function updateLine(index, field, value) {
    const updated = [...lineItems];
    updated[index][field] = value;
    if (field === "qty" || field === "rate") {
      updated[index].amount = (parseFloat(updated[index].qty) || 0) * (parseFloat(updated[index].rate) || 0);
    }
    setLineItems(updated);
  }

  function addLine() { setLineItems([...lineItems, emptyLine()]); }
  function removeLine(i) { setLineItems(lineItems.filter((_, idx) => idx !== i)); }

  const subtotal = lineItems.reduce((s, l) => s + (parseFloat(l.amount) || 0), 0);
  const discountAmt = (subtotal * discount) / 100;
  const taxAmt = ((subtotal - discountAmt) * taxRate) / 100;
  const total = subtotal - discountAmt + taxAmt;

  function fmt(n) { return "₹" + n.toLocaleString("en-IN", { maximumFractionDigits: 2 }); }

  async function handleSave(status) {
    if (!customerName) return alert("Customer name is required");
    setSaving(true);
    try {
      await createInvoice({
        invoiceNumber, customerName, customerEmail,
        issueDate, dueDate, lineItems,
        subtotal, discountAmt, taxRate, taxAmt, discount,
        total, notes, status,
      });
      router.push("/dashboard/finance/invoices");
    } catch (e) {
      alert("Error saving invoice: " + e.message);
    } finally {
      setSaving(false);
    }
  }

  const inputStyle = {
    width: "100%", border: "1px solid var(--border)", borderRadius: 8,
    padding: "8px 12px", fontSize: 13, background: "var(--bg)",
    color: "var(--text-primary)", outline: "none",
  };

  const labelStyle = { fontSize: 12, fontWeight: 500, color: "var(--text-secondary)", marginBottom: 4, display: "block" };

  return (
    <div style={{ maxWidth: 900, margin: "0 auto" }}>
      {/* Header */}
      <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 24 }}>
        <button onClick={() => router.back()} style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 8, padding: "7px 8px", cursor: "pointer", color: "var(--text-secondary)", display: "flex" }}>
          <ArrowLeft size={16} />
        </button>
        <div>
          <h2 style={{ fontSize: 18, fontWeight: 700 }}>New Invoice</h2>
          <p style={{ fontSize: 12, color: "var(--text-secondary)" }}>{invoiceNumber}</p>
        </div>
      </div>

      <div style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 14, padding: 28 }}>
        {/* Invoice Details */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20, marginBottom: 28 }}>
          <div>
            <label style={labelStyle}>Customer Name *</label>
            <input style={inputStyle} value={customerName} onChange={e => setCustomerName(e.target.value)} placeholder="Acme Corp" />
          </div>
          <div>
            <label style={labelStyle}>Customer Email</label>
            <input style={inputStyle} type="email" value={customerEmail} onChange={e => setCustomerEmail(e.target.value)} placeholder="billing@acme.com" />
          </div>
          <div>
            <label style={labelStyle}>Issue Date</label>
            <input style={inputStyle} type="date" value={issueDate} onChange={e => setIssueDate(e.target.value)} />
          </div>
          <div>
            <label style={labelStyle}>Due Date</label>
            <input style={inputStyle} type="date" value={dueDate} onChange={e => setDueDate(e.target.value)} />
          </div>
        </div>

        {/* Line Items */}
        <div style={{ marginBottom: 24 }}>
          <div style={{ fontWeight: 600, fontSize: 14, marginBottom: 12 }}>Line Items</div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 80px 100px 100px 36px", gap: 8, marginBottom: 8 }}>
            {["Description", "Qty", "Rate (₹)", "Amount", ""].map(h => (
              <div key={h} style={{ fontSize: 11, fontWeight: 600, color: "var(--text-secondary)", textTransform: "uppercase" }}>{h}</div>
            ))}
          </div>
          {lineItems.map((line, i) => (
            <div key={i} style={{ display: "grid", gridTemplateColumns: "1fr 80px 100px 100px 36px", gap: 8, marginBottom: 8 }}>
              <input style={inputStyle} value={line.description} onChange={e => updateLine(i, "description", e.target.value)} placeholder="Item description" />
              <input style={inputStyle} type="number" value={line.qty} onChange={e => updateLine(i, "qty", e.target.value)} min="1" />
              <input style={inputStyle} type="number" value={line.rate} onChange={e => updateLine(i, "rate", e.target.value)} min="0" />
              <input style={{ ...inputStyle, background: "var(--bg)", color: "var(--text-secondary)" }} value={fmt(line.amount)} readOnly />
              <button onClick={() => removeLine(i)} disabled={lineItems.length === 1}
                style={{ background: "#fef2f2", border: "1px solid #fecaca", borderRadius: 8, cursor: "pointer", color: "#dc2626", display: "flex", alignItems: "center", justifyContent: "center", opacity: lineItems.length === 1 ? 0.4 : 1 }}>
                <Trash2 size={13} />
              </button>
            </div>
          ))}
          <button onClick={addLine}
            style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 8, background: "none", border: "1px dashed var(--border)", borderRadius: 8, padding: "8px 14px", cursor: "pointer", color: "var(--text-secondary)", fontSize: 13 }}>
            <Plus size={14} /> Add Line Item
          </button>
        </div>

        {/* Totals */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 280px", gap: 24 }}>
          <div>
            <label style={labelStyle}>Notes</label>
            <textarea style={{ ...inputStyle, height: 80, resize: "vertical" }} value={notes} onChange={e => setNotes(e.target.value)} placeholder="Payment terms, thank you note..." />
          </div>
          <div style={{ background: "var(--bg)", borderRadius: 10, padding: 16 }}>
            {[
              ["Subtotal", fmt(subtotal)],
              [`Discount (${discount}%)`, `-${fmt(discountAmt)}`],
              [`Tax (${taxRate}% GST)`, fmt(taxAmt)],
            ].map(([label, val]) => (
              <div key={label} style={{ display: "flex", justifyContent: "space-between", fontSize: 13, marginBottom: 8, color: "var(--text-secondary)" }}>
                <span>{label}</span><span>{val}</span>
              </div>
            ))}
            <div style={{ borderTop: "1px solid var(--border)", paddingTop: 10, display: "flex", justifyContent: "space-between", fontWeight: 700, fontSize: 16 }}>
              <span>Total</span><span style={{ color: "var(--accent)" }}>{fmt(total)}</span>
            </div>
            <div style={{ display: "flex", gap: 8, marginTop: 14 }}>
              <div style={{ flex: 1 }}>
                <label style={labelStyle}>Discount %</label>
                <input style={inputStyle} type="number" value={discount} onChange={e => setDiscount(parseFloat(e.target.value) || 0)} min="0" max="100" />
              </div>
              <div style={{ flex: 1 }}>
                <label style={labelStyle}>GST %</label>
                <select style={inputStyle} value={taxRate} onChange={e => setTaxRate(parseFloat(e.target.value))}>
                  {TAX_RATES.map(r => <option key={r} value={r}>{r}%</option>)}
                </select>
              </div>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", marginTop: 24, paddingTop: 20, borderTop: "1px solid var(--border)" }}>
          <button onClick={() => router.back()} style={{ padding: "9px 20px", borderRadius: 8, border: "1px solid var(--border)", background: "var(--bg)", fontSize: 13, cursor: "pointer", color: "var(--text-secondary)" }}>
            Cancel
          </button>
          <button onClick={() => handleSave("draft")} disabled={saving}
            style={{ padding: "9px 20px", borderRadius: 8, border: "1px solid var(--border)", background: "var(--surface)", fontSize: 13, cursor: "pointer", fontWeight: 600 }}>
            Save Draft
          </button>
          <button onClick={() => handleSave("sent")} disabled={saving}
            style={{ padding: "9px 20px", borderRadius: 8, border: "none", background: "var(--accent)", color: "#fff", fontSize: 13, cursor: "pointer", fontWeight: 600 }}>
            {saving ? "Saving..." : "Save & Send"}
          </button>
        </div>
      </div>
    </div>
  );
}