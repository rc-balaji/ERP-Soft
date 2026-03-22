// app/(dashboard)/dashboard/finance/accounts/page.js
"use client";

import { useEffect, useState } from "react";
import { getAccounts, addAccount } from "@/lib/firestore/finance";
import { Plus, X } from "lucide-react";

const ACCOUNT_TYPES = ["asset", "liability", "equity", "revenue", "expense"];
const TYPE_COLORS = {
  asset:     { bg: "#eff6ff", color: "#2563eb" },
  liability: { bg: "#fef2f2", color: "#dc2626" },
  equity:    { bg: "#f0fdf4", color: "#16a34a" },
  revenue:   { bg: "#f0fdf4", color: "#16a34a" },
  expense:   { bg: "#fff7ed", color: "#ea580c" },
};

// Default chart of accounts
const DEFAULTS = [
  { code: "1001", name: "Cash & Bank", type: "asset" },
  { code: "1002", name: "Accounts Receivable", type: "asset" },
  { code: "1003", name: "Inventory", type: "asset" },
  { code: "2001", name: "Accounts Payable", type: "liability" },
  { code: "2002", name: "Tax Payable", type: "liability" },
  { code: "3001", name: "Owner's Equity", type: "equity" },
  { code: "4001", name: "Sales Revenue", type: "revenue" },
  { code: "5001", name: "Cost of Goods Sold", type: "expense" },
  { code: "5002", name: "Operating Expenses", type: "expense" },
  { code: "5003", name: "Payroll Expense", type: "expense" },
];

export default function AccountsPage() {
  const [accounts, setAccounts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ code: "", name: "", type: "asset", description: "" });
  const [saving, setSaving] = useState(false);

  async function load() {
    setLoading(true);
    let data = await getAccounts();
    if (data.length === 0) {
      // Seed defaults
      for (const acc of DEFAULTS) { await addAccount(acc); }
      data = await getAccounts();
    }
    setAccounts(data);
    setLoading(false);
  }

  useEffect(() => { load(); }, []);

  async function handleAdd() {
    if (!form.code || !form.name) return alert("Code and name are required");
    setSaving(true);
    try {
      await addAccount(form);
      setForm({ code: "", name: "", type: "asset", description: "" });
      setShowForm(false);
      load();
    } finally { setSaving(false); }
  }

  const grouped = ACCOUNT_TYPES.reduce((acc, type) => {
    acc[type] = accounts.filter(a => a.type === type);
    return acc;
  }, {});

  const inputStyle = { width: "100%", border: "1px solid var(--border)", borderRadius: 8, padding: "8px 12px", fontSize: 13, background: "var(--bg)", color: "var(--text-primary)", outline: "none" };

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
        <div>
          <h2 style={{ fontSize: 18, fontWeight: 700 }}>Chart of Accounts</h2>
          <p style={{ fontSize: 13, color: "var(--text-secondary)" }}>{accounts.length} accounts</p>
        </div>
        <button onClick={() => setShowForm(true)}
          style={{ display: "flex", alignItems: "center", gap: 6, background: "var(--accent)", color: "#fff", border: "none", borderRadius: 8, padding: "9px 16px", fontSize: 13, fontWeight: 600, cursor: "pointer" }}>
          <Plus size={15} /> Add Account
        </button>
      </div>

      {showForm && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", zIndex: 100, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <div style={{ background: "var(--surface)", borderRadius: 16, padding: 28, width: 420, maxWidth: "90vw" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
              <h3 style={{ fontSize: 16, fontWeight: 700 }}>New Account</h3>
              <button onClick={() => setShowForm(false)} style={{ background: "none", border: "none", cursor: "pointer", color: "var(--text-secondary)" }}><X size={18} /></button>
            </div>
            <div style={{ display: "grid", gap: 14 }}>
              {[
                { label: "Account Code *", key: "code", placeholder: "e.g. 1004" },
                { label: "Account Name *", key: "name", placeholder: "e.g. Petty Cash" },
              ].map(({ label, key, placeholder }) => (
                <div key={key}>
                  <label style={{ fontSize: 12, fontWeight: 500, color: "var(--text-secondary)", marginBottom: 4, display: "block" }}>{label}</label>
                  <input style={inputStyle} placeholder={placeholder} value={form[key]} onChange={e => setForm(f => ({ ...f, [key]: e.target.value }))} />
                </div>
              ))}
              <div>
                <label style={{ fontSize: 12, fontWeight: 500, color: "var(--text-secondary)", marginBottom: 4, display: "block" }}>Type</label>
                <select style={inputStyle} value={form.type} onChange={e => setForm(f => ({ ...f, type: e.target.value }))}>
                  {ACCOUNT_TYPES.map(t => <option key={t} value={t} style={{ textTransform: "capitalize" }}>{t}</option>)}
                </select>
              </div>
              <div style={{ display: "flex", gap: 10 }}>
                <button onClick={() => setShowForm(false)} style={{ flex: 1, padding: "9px", borderRadius: 8, border: "1px solid var(--border)", background: "var(--bg)", cursor: "pointer", fontSize: 13 }}>Cancel</button>
                <button onClick={handleAdd} disabled={saving} style={{ flex: 1, padding: "9px", borderRadius: 8, border: "none", background: "var(--accent)", color: "#fff", cursor: "pointer", fontSize: 13, fontWeight: 600 }}>
                  {saving ? "Saving..." : "Add Account"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Grouped Accounts */}
      {loading ? (
        <div style={{ padding: 40, textAlign: "center", color: "var(--text-secondary)" }}>Loading accounts...</div>
      ) : (
        <div style={{ display: "grid", gap: 16 }}>
          {ACCOUNT_TYPES.map(type => {
            const list = grouped[type];
            if (!list?.length) return null;
            const s = TYPE_COLORS[type];
            return (
              <div key={type} style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 14, overflow: "hidden" }}>
                <div style={{ padding: "12px 20px", background: s.bg, borderBottom: "1px solid var(--border)", display: "flex", alignItems: "center", gap: 8 }}>
                  <span style={{ width: 8, height: 8, borderRadius: "50%", background: s.color, display: "inline-block" }} />
                  <span style={{ fontSize: 12, fontWeight: 700, color: s.color, textTransform: "capitalize", letterSpacing: "0.05em" }}>{type} Accounts</span>
                  <span style={{ fontSize: 11, color: s.color, opacity: 0.7, marginLeft: "auto" }}>{list.length} accounts</span>
                </div>
                {list.map((acc, i) => (
                  <div key={acc.id} style={{ display: "flex", alignItems: "center", padding: "11px 20px", borderBottom: i < list.length - 1 ? "1px solid var(--border)" : "none", fontSize: 13 }}>
                    <span style={{ fontFamily: "'DM Mono', monospace", fontSize: 12, color: "var(--text-secondary)", width: 60 }}>{acc.code}</span>
                    <span style={{ fontWeight: 500 }}>{acc.name}</span>
                  </div>
                ))}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}