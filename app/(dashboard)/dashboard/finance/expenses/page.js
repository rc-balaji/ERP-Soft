// app/(dashboard)/dashboard/finance/expenses/page.js
"use client";

import { useEffect, useState } from "react";
import { getExpenses, addExpense, deleteExpense, postExpenseJournal } from "@/lib/firestore/finance";
import { Plus, Trash2, X } from "lucide-react";



const CATEGORIES = ["Travel", "Office", "Payroll", "Marketing", "Software", "Equipment", "Utilities", "Other"];

function fmt(n) { return "₹" + (n || 0).toLocaleString("en-IN"); }

export default function ExpensesPage() {
  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ description: "", amount: "", category: "Office", date: new Date().toISOString().split("T")[0], notes: "" });
  const [saving, setSaving] = useState(false);

  async function load() {
    setLoading(true);
    const data = await getExpenses();
    setExpenses(data);
    setLoading(false);
  }

  useEffect(() => { load(); }, []);

  // Replace handleAdd function
async function handleAdd() {
    if (!form.description || !form.amount) return alert("Fill in description and amount");
    setSaving(true);
    try {
      const expenseData = { ...form, amount: parseFloat(form.amount) };
      await addExpense(expenseData);
      await postExpenseJournal(expenseData); // ← auto journal entry
      setForm({ description: "", amount: "", category: "Office", date: new Date().toISOString().split("T")[0], notes: "" });
      setShowForm(false);
      load();
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id) {
    if (!confirm("Delete expense?")) return;
    await deleteExpense(id);
    load();
  }

  const total = expenses.reduce((s, e) => s + (e.amount || 0), 0);

  const inputStyle = { width: "100%", border: "1px solid var(--border)", borderRadius: 8, padding: "8px 12px", fontSize: 13, background: "var(--bg)", color: "var(--text-primary)", outline: "none" };

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
        <div>
          <h2 style={{ fontSize: 18, fontWeight: 700 }}>Expenses</h2>
          <p style={{ fontSize: 13, color: "var(--text-secondary)" }}>Total: <strong>{fmt(total)}</strong></p>
        </div>
        <button onClick={() => setShowForm(true)}
          style={{ display: "flex", alignItems: "center", gap: 6, background: "var(--accent)", color: "#fff", border: "none", borderRadius: 8, padding: "9px 16px", fontSize: 13, fontWeight: 600, cursor: "pointer" }}>
          <Plus size={15} /> Add Expense
        </button>
      </div>

      {/* Add Expense Modal */}
      {showForm && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", zIndex: 100, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <div style={{ background: "var(--surface)", borderRadius: 16, padding: 28, width: 440, maxWidth: "90vw" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
              <h3 style={{ fontSize: 16, fontWeight: 700 }}>Add Expense</h3>
              <button onClick={() => setShowForm(false)} style={{ background: "none", border: "none", cursor: "pointer", color: "var(--text-secondary)" }}><X size={18} /></button>
            </div>
            <div style={{ display: "grid", gap: 14 }}>
              {[
                { label: "Description *", key: "description", type: "text", placeholder: "Team lunch, AWS bill..." },
                { label: "Amount (₹) *", key: "amount", type: "number", placeholder: "0.00" },
                { label: "Date", key: "date", type: "date" },
              ].map(({ label, key, type, placeholder }) => (
                <div key={key}>
                  <label style={{ fontSize: 12, fontWeight: 500, color: "var(--text-secondary)", marginBottom: 4, display: "block" }}>{label}</label>
                  <input style={inputStyle} type={type} placeholder={placeholder} value={form[key]} onChange={e => setForm(f => ({ ...f, [key]: e.target.value }))} />
                </div>
              ))}
              <div>
                <label style={{ fontSize: 12, fontWeight: 500, color: "var(--text-secondary)", marginBottom: 4, display: "block" }}>Category</label>
                <select style={inputStyle} value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value }))}>
                  {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div style={{ display: "flex", gap: 10, marginTop: 4 }}>
                <button onClick={() => setShowForm(false)} style={{ flex: 1, padding: "9px", borderRadius: 8, border: "1px solid var(--border)", background: "var(--bg)", cursor: "pointer", fontSize: 13 }}>Cancel</button>
                <button onClick={handleAdd} disabled={saving} style={{ flex: 1, padding: "9px", borderRadius: 8, border: "none", background: "var(--accent)", color: "#fff", cursor: "pointer", fontSize: 13, fontWeight: 600 }}>
                  {saving ? "Saving..." : "Add Expense"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Expenses Table */}
      <div style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 14, overflow: "hidden" }}>
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead>
            <tr style={{ background: "var(--bg)" }}>
              {["Description", "Category", "Date", "Amount", ""].map(h => (
                <th key={h} style={{ padding: "11px 16px", textAlign: "left", fontSize: 11, fontWeight: 600, color: "var(--text-secondary)", textTransform: "uppercase", letterSpacing: "0.05em", borderBottom: "1px solid var(--border)" }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={5} style={{ padding: 40, textAlign: "center", color: "var(--text-secondary)" }}>Loading...</td></tr>
            ) : expenses.length === 0 ? (
              <tr><td colSpan={5} style={{ padding: 40, textAlign: "center", color: "var(--text-secondary)" }}>No expenses recorded</td></tr>
            ) : expenses.map((exp, i) => (
              <tr key={exp.id} style={{ borderBottom: i < expenses.length - 1 ? "1px solid var(--border)" : "none" }}
                onMouseEnter={e => e.currentTarget.style.background = "var(--bg)"}
                onMouseLeave={e => e.currentTarget.style.background = "transparent"}
              >
                <td style={{ padding: "12px 16px", fontSize: 13, fontWeight: 500 }}>{exp.description}</td>
                <td style={{ padding: "12px 16px" }}>
                  <span style={{ background: "var(--bg)", border: "1px solid var(--border)", padding: "2px 10px", borderRadius: 20, fontSize: 11, fontWeight: 500 }}>{exp.category}</span>
                </td>
                <td style={{ padding: "12px 16px", fontSize: 13, color: "var(--text-secondary)" }}>{exp.date}</td>
                <td style={{ padding: "12px 16px", fontSize: 13, fontWeight: 700 }}>{fmt(exp.amount)}</td>
                <td style={{ padding: "12px 16px" }}>
                  <button onClick={() => handleDelete(exp.id)} style={{ background: "#fef2f2", border: "1px solid #fecaca", borderRadius: 6, padding: "5px 8px", cursor: "pointer", color: "#dc2626", display: "flex" }}>
                    <Trash2 size={13} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}