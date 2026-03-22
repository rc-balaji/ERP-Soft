// app/(dashboard)/dashboard/finance/journal/page.js
"use client";

import { useEffect, useState } from "react";
import { getJournalEntries, addJournalEntry, getAccounts } from "@/lib/firestore/finance";
import { Plus, X, BookOpen } from "lucide-react";

function fmt(n) { return "₹" + (n || 0).toLocaleString("en-IN", { maximumFractionDigits: 2 }); }

const emptyEntry = () => ({ account: "", accountName: "", type: "debit", amount: "" });

export default function JournalPage() {
  const [entries, setEntries]   = useState([]);
  const [accounts, setAccounts] = useState([]);
  const [loading, setLoading]   = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving]     = useState(false);
  const [form, setForm] = useState({
    date: new Date().toISOString().split("T")[0],
    description: "", reference: "",
    entries: [emptyEntry(), emptyEntry()],
  });

  async function load() {
    setLoading(true);
    const [j, a] = await Promise.all([getJournalEntries(), getAccounts()]);
    setEntries(j);
    setAccounts(a);
    setLoading(false);
  }

  useEffect(() => { load(); }, []);

  function updateEntry(i, field, value) {
    const updated = [...form.entries];
    updated[i][field] = value;
    if (field === "account") {
      const acc = accounts.find(a => a.code === value);
      if (acc) updated[i].accountName = acc.name;
    }
    setForm(f => ({ ...f, entries: updated }));
  }

  function addEntryRow() {
    setForm(f => ({ ...f, entries: [...f.entries, emptyEntry()] }));
  }

  function removeEntryRow(i) {
    setForm(f => ({ ...f, entries: f.entries.filter((_, idx) => idx !== i) }));
  }

  const totalDebits  = form.entries.filter(e => e.type === "debit") .reduce((s, e) => s + (parseFloat(e.amount) || 0), 0);
  const totalCredits = form.entries.filter(e => e.type === "credit").reduce((s, e) => s + (parseFloat(e.amount) || 0), 0);
  const isBalanced   = totalDebits === totalCredits && totalDebits > 0;

  async function handleSave() {
    if (!form.description) return alert("Description is required");
    if (!isBalanced) return alert("Debits must equal credits to post this entry");
    setSaving(true);
    try {
      await addJournalEntry({
        ...form,
        entries: form.entries.map(e => ({ ...e, amount: parseFloat(e.amount) || 0 })),
        type: "manual",
      });
      setForm({ date: new Date().toISOString().split("T")[0], description: "", reference: "", entries: [emptyEntry(), emptyEntry()] });
      setShowForm(false);
      load();
    } finally {
      setSaving(false);
    }
  }

  const inputStyle = { width: "100%", border: "1px solid var(--border)", borderRadius: 8, padding: "8px 12px", fontSize: 13, background: "var(--bg)", color: "var(--text-primary)", outline: "none" };
  const labelStyle = { fontSize: 12, fontWeight: 500, color: "var(--text-secondary)", marginBottom: 4, display: "block" };

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
        <div>
          <h2 style={{ fontSize: 18, fontWeight: 700 }}>Journal Entries</h2>
          <p style={{ fontSize: 13, color: "var(--text-secondary)" }}>Double-entry bookkeeping ledger</p>
        </div>
        <button onClick={() => setShowForm(true)}
          style={{ display: "flex", alignItems: "center", gap: 6, background: "var(--accent)", color: "#fff", border: "none", borderRadius: 8, padding: "9px 16px", fontSize: 13, fontWeight: 600, cursor: "pointer" }}>
          <Plus size={15} /> New Entry
        </button>
      </div>

      {/* New Entry Modal */}
      {showForm && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", zIndex: 100, display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}>
          <div style={{ background: "var(--surface)", borderRadius: 16, padding: 28, width: 640, maxWidth: "100%", maxHeight: "90vh", overflowY: "auto" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
              <h3 style={{ fontSize: 16, fontWeight: 700 }}>New Journal Entry</h3>
              <button onClick={() => setShowForm(false)} style={{ background: "none", border: "none", cursor: "pointer", color: "var(--text-secondary)" }}><X size={18} /></button>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14, marginBottom: 20 }}>
              <div>
                <label style={labelStyle}>Date</label>
                <input style={inputStyle} type="date" value={form.date} onChange={e => setForm(f => ({ ...f, date: e.target.value }))} />
              </div>
              <div>
                <label style={labelStyle}>Reference</label>
                <input style={inputStyle} placeholder="JE-001" value={form.reference} onChange={e => setForm(f => ({ ...f, reference: e.target.value }))} />
              </div>
              <div style={{ gridColumn: "1/-1" }}>
                <label style={labelStyle}>Description *</label>
                <input style={inputStyle} placeholder="e.g. Office rent payment for March" value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />
              </div>
            </div>

            {/* Entry Rows */}
            <div style={{ marginBottom: 14 }}>
              <div style={{ display: "grid", gridTemplateColumns: "120px 1fr 90px 110px 32px", gap: 8, marginBottom: 8 }}>
                {["Account Code", "Account Name", "Type", "Amount (₹)", ""].map(h => (
                  <div key={h} style={{ fontSize: 11, fontWeight: 600, color: "var(--text-secondary)", textTransform: "uppercase" }}>{h}</div>
                ))}
              </div>
              {form.entries.map((entry, i) => (
                <div key={i} style={{ display: "grid", gridTemplateColumns: "120px 1fr 90px 110px 32px", gap: 8, marginBottom: 8 }}>
                  <select style={inputStyle} value={entry.account} onChange={e => updateEntry(i, "account", e.target.value)}>
                    <option value="">Code</option>
                    {accounts.map(a => <option key={a.code} value={a.code}>{a.code}</option>)}
                  </select>
                  <input style={{ ...inputStyle, background: "var(--bg)" }} value={entry.accountName} placeholder="Account name" readOnly />
                  <select style={inputStyle} value={entry.type} onChange={e => updateEntry(i, "type", e.target.value)}>
                    <option value="debit">Dr</option>
                    <option value="credit">Cr</option>
                  </select>
                  <input style={inputStyle} type="number" value={entry.amount} onChange={e => updateEntry(i, "amount", e.target.value)} placeholder="0.00" min="0" />
                  <button onClick={() => removeEntryRow(i)} disabled={form.entries.length <= 2}
                    style={{ background: "#fef2f2", border: "1px solid #fecaca", borderRadius: 8, cursor: "pointer", color: "#dc2626", display: "flex", alignItems: "center", justifyContent: "center", opacity: form.entries.length <= 2 ? 0.4 : 1 }}>
                    <X size={12} />
                  </button>
                </div>
              ))}
              <button onClick={addEntryRow}
                style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 4, background: "none", border: "1px dashed var(--border)", borderRadius: 8, padding: "7px 14px", cursor: "pointer", color: "var(--text-secondary)", fontSize: 13 }}>
                <Plus size={13} /> Add Row
              </button>
            </div>

            {/* Balance Check */}
            <div style={{ background: isBalanced ? "#f0fdf4" : "#fef2f2", border: `1px solid ${isBalanced ? "#bbf7d0" : "#fecaca"}`, borderRadius: 10, padding: "12px 16px", marginBottom: 16, display: "flex", justifyContent: "space-between", fontSize: 13 }}>
              <span>Total Debits: <strong>{fmt(totalDebits)}</strong></span>
              <span style={{ fontWeight: 700, color: isBalanced ? "#16a34a" : "#dc2626" }}>
                {isBalanced ? "✓ Balanced" : "✗ Not Balanced"}
              </span>
              <span>Total Credits: <strong>{fmt(totalCredits)}</strong></span>
            </div>

            <div style={{ display: "flex", gap: 10 }}>
              <button onClick={() => setShowForm(false)} style={{ flex: 1, padding: "9px", borderRadius: 8, border: "1px solid var(--border)", background: "var(--bg)", cursor: "pointer", fontSize: 13 }}>Cancel</button>
              <button onClick={handleSave} disabled={saving || !isBalanced}
                style={{ flex: 2, padding: "9px", borderRadius: 8, border: "none", background: isBalanced ? "var(--accent)" : "#94a3b8", color: "#fff", cursor: isBalanced ? "pointer" : "not-allowed", fontSize: 13, fontWeight: 600 }}>
                {saving ? "Posting..." : "Post Journal Entry"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Journal Entries List */}
      <div style={{ display: "grid", gap: 12 }}>
        {loading ? (
          <div style={{ padding: 40, textAlign: "center", color: "var(--text-secondary)" }}>Loading entries...</div>
        ) : entries.length === 0 ? (
          <div style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 14, padding: 48, textAlign: "center" }}>
            <BookOpen size={32} color="var(--text-secondary)" style={{ margin: "0 auto 12px" }} />
            <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 4 }}>No journal entries yet</div>
            <div style={{ fontSize: 13, color: "var(--text-secondary)" }}>Entries are auto-created when you record payments or add expenses.</div>
          </div>
        ) : entries.map(entry => (
          <div key={entry.id} style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 12, overflow: "hidden" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "12px 18px", borderBottom: "1px solid var(--border)", background: "var(--bg)" }}>
              <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
                <div style={{ width: 8, height: 8, borderRadius: "50%", background: entry.type === "manual" ? "#8b5cf6" : entry.type === "invoice_payment" ? "#16a34a" : "#f59e0b", flexShrink: 0 }} />
                <div>
                  <div style={{ fontSize: 13, fontWeight: 600 }}>{entry.description}</div>
                  <div style={{ fontSize: 11, color: "var(--text-secondary)" }}>{entry.date} {entry.reference ? `· ${entry.reference}` : ""}</div>
                </div>
              </div>
              <span style={{ fontSize: 11, background: "var(--surface)", border: "1px solid var(--border)", padding: "2px 10px", borderRadius: 20, color: "var(--text-secondary)", textTransform: "capitalize" }}>
                {entry.type?.replace("_", " ")}
              </span>
            </div>
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <tbody>
                {(entry.entries || []).map((line, i) => (
                  <tr key={i} style={{ borderBottom: i < entry.entries.length - 1 ? "1px solid var(--border)" : "none" }}>
                    <td style={{ padding: "9px 18px", fontSize: 12, color: "var(--text-secondary)", width: 80, fontFamily: "'DM Mono', monospace" }}>{line.account}</td>
                    <td style={{ padding: "9px 18px", fontSize: 13, paddingLeft: line.type === "credit" ? 40 : 18 }}>{line.accountName}</td>
                    <td style={{ padding: "9px 18px", fontSize: 13, textAlign: "right", fontWeight: 600, color: line.type === "debit" ? "#2563eb" : "#16a34a" }}>
                      {line.type === "debit" ? fmt(line.amount) : ""}
                    </td>
                    <td style={{ padding: "9px 18px", fontSize: 13, textAlign: "right", fontWeight: 600, color: line.type === "credit" ? "#16a34a" : "#2563eb" }}>
                      {line.type === "credit" ? fmt(line.amount) : ""}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ))}
      </div>
    </div>
  );
}