// app/(dashboard)/dashboard/finance/invoices/page.js
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getInvoices, updateInvoiceStatus, deleteInvoice } from "@/lib/firestore/finance";
import { Plus, Search, Eye, Trash2, CheckCircle, Send } from "lucide-react";

// Add import at top
import { checkAndMarkOverdueInvoices } from "@/lib/firestore/overdue";

const STATUS_STYLES = {
    draft: { bg: "#f1f5f9", color: "#475569" },
    sent: { bg: "#eff6ff", color: "#2563eb" },
    paid: { bg: "#f0fdf4", color: "#16a34a" },
    overdue: { bg: "#fef2f2", color: "#dc2626" },
};

function fmt(n) { return "₹" + (n || 0).toLocaleString("en-IN"); }

export default function InvoicesPage() {
    const router = useRouter();
    const [invoices, setInvoices] = useState([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState("");
    const [filter, setFilter] = useState("all");


    // Replace the load function
    async function load() {
        setLoading(true);
        await checkAndMarkOverdueInvoices();
        const data = await getInvoices();
        setInvoices(data);
        setLoading(false);
    }

    useEffect(() => { load(); }, []);

    const filtered = invoices.filter(inv => {
        const matchSearch = inv.invoiceNumber?.toLowerCase().includes(search.toLowerCase()) ||
            inv.customerName?.toLowerCase().includes(search.toLowerCase());
        const matchFilter = filter === "all" || inv.status === filter;
        return matchSearch && matchFilter;
    });


    // Add this function
    async function handleSend(id) {
        await updateInvoiceStatus(id, "sent");
        load();
    }

    async function handleMarkPaid(id) {
        await updateInvoiceStatus(id, "paid", { paidAt: new Date().toISOString() });
        load();
    }

    async function handleDelete(id) {
        if (!confirm("Delete this invoice?")) return;
        await deleteInvoice(id);
        load();
    }

    return (
        <div>
            {/* Header */}
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
                <div>
                    <h2 style={{ fontSize: 18, fontWeight: 700 }}>Invoices</h2>
                    <p style={{ fontSize: 13, color: "var(--text-secondary)" }}>{invoices.length} total invoices</p>
                </div>
                <button
                    onClick={() => router.push("/dashboard/finance/invoices/new")}
                    style={{ display: "flex", alignItems: "center", gap: 6, background: "var(--accent)", color: "#fff", border: "none", borderRadius: 8, padding: "9px 16px", fontSize: 13, fontWeight: 600, cursor: "pointer" }}
                >
                    <Plus size={15} /> New Invoice
                </button>
            </div>

            {/* Filters */}
            <div style={{ display: "flex", gap: 10, marginBottom: 16, flexWrap: "wrap" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8, background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 8, padding: "7px 12px", flex: 1, minWidth: 200 }}>
                    <Search size={14} color="var(--text-secondary)" />
                    <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search invoices..." style={{ background: "none", border: "none", outline: "none", fontSize: 13, color: "var(--text-primary)", width: "100%" }} />
                </div>
                {["all", "draft", "sent", "paid", "overdue"].map(s => (
                    <button key={s} onClick={() => setFilter(s)}
                        style={{
                            padding: "7px 14px", borderRadius: 8, border: "1px solid", fontSize: 12, fontWeight: 500, cursor: "pointer", textTransform: "capitalize",
                            background: filter === s ? "var(--accent)" : "var(--surface)",
                            color: filter === s ? "#fff" : "var(--text-secondary)",
                            borderColor: filter === s ? "var(--accent)" : "var(--border)",
                        }}
                    >{s}</button>
                ))}
            </div>

            {/* Table */}
            <div style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 14, overflow: "hidden" }}>
                <table style={{ width: "100%", borderCollapse: "collapse" }}>
                    <thead>
                        <tr style={{ background: "var(--bg)" }}>
                            {["Invoice #", "Customer", "Amount", "Due Date", "Status", "Actions"].map(h => (
                                <th key={h} style={{ padding: "11px 16px", textAlign: "left", fontSize: 11, fontWeight: 600, color: "var(--text-secondary)", textTransform: "uppercase", letterSpacing: "0.05em", borderBottom: "1px solid var(--border)" }}>{h}</th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {loading ? (
                            <tr><td colSpan={6} style={{ padding: 40, textAlign: "center", color: "var(--text-secondary)", fontSize: 13 }}>Loading...</td></tr>
                        ) : filtered.length === 0 ? (
                            <tr><td colSpan={6} style={{ padding: 40, textAlign: "center", color: "var(--text-secondary)", fontSize: 13 }}>No invoices found</td></tr>
                        ) : filtered.map((inv, i) => {
                            const s = STATUS_STYLES[inv.status] || STATUS_STYLES.draft;
                            return (
                                <tr key={inv.id} style={{ borderBottom: i < filtered.length - 1 ? "1px solid var(--border)" : "none" }}
                                    onMouseEnter={e => e.currentTarget.style.background = "var(--bg)"}
                                    onMouseLeave={e => e.currentTarget.style.background = "transparent"}
                                >
                                    <td style={{ padding: "12px 16px", fontSize: 13, fontWeight: 600, color: "var(--accent)" }}>{inv.invoiceNumber}</td>
                                    <td style={{ padding: "12px 16px", fontSize: 13 }}>{inv.customerName || "—"}</td>
                                    <td style={{ padding: "12px 16px", fontSize: 13, fontWeight: 600 }}>{fmt(inv.total)}</td>
                                    <td style={{ padding: "12px 16px", fontSize: 13, color: "var(--text-secondary)" }}>{inv.dueDate || "—"}</td>
                                    <td style={{ padding: "12px 16px" }}>
    <div style={{ display: "flex", flexDirection: "column", gap: 3 }}>
        {/* Status Badge */}
        <span style={{
            background: s.bg, color: s.color,
            padding: "3px 10px", borderRadius: 20,
            fontSize: 11, fontWeight: 600,
            textTransform: "capitalize",
            display: "inline-block", width: "fit-content",
        }}>
            {inv.status}
        </span>

        {/* Days overdue — only for overdue invoices */}
        {inv.status === "overdue" && inv.dueDate && (() => {
            const days = Math.floor(
                (new Date() - new Date(inv.dueDate)) / (1000 * 60 * 60 * 24)
            );
            return (
                <span style={{ fontSize: 10, color: "#dc2626", fontWeight: 600 }}>
                    {days} day{days !== 1 ? "s" : ""} overdue
                </span>
            );
        })()}

        {/* Days until due — only for sent invoices */}
        {inv.status === "sent" && inv.dueDate && (() => {
            const days = Math.floor(
                (new Date(inv.dueDate) - new Date()) / (1000 * 60 * 60 * 24)
            );
            return (
                <span style={{
                    fontSize: 10,
                    color: days <= 3 ? "#f59e0b" : "var(--text-secondary)",
                    fontWeight: days <= 3 ? 600 : 400,
                }}>
                    {days <= 0 ? "Due today" : `Due in ${days} day${days !== 1 ? "s" : ""}`}
                </span>
            );
        })()}
    </div>
</td>
                                    <td style={{ padding: "12px 16px" }}>
                                        <div style={{ display: "flex", gap: 6 }}>
                                            {/* View */}
                                            <button onClick={() => router.push(`/dashboard/finance/invoices/${inv.id}`)}
                                                style={{ background: "var(--bg)", border: "1px solid var(--border)", borderRadius: 6, padding: "5px 8px", cursor: "pointer", color: "var(--text-secondary)", display: "flex" }}
                                                title="View Invoice">
                                                <Eye size={13} />
                                            </button>

                                            {/* Send — only for draft */}
                                            {inv.status === "draft" && (
                                                <button onClick={() => handleSend(inv.id)}
                                                    style={{ background: "#eff6ff", border: "1px solid #bfdbfe", borderRadius: 6, padding: "5px 8px", cursor: "pointer", color: "#2563eb", display: "flex" }}
                                                    title="Send Invoice">
                                                    <Send size={13} />
                                                </button>
                                            )}

                                            {/* Mark Paid — for sent or overdue */}
                                            {["sent", "overdue"].includes(inv.status) && (
                                                <button onClick={() => handleMarkPaid(inv.id)}
                                                    style={{ background: "#f0fdf4", border: "1px solid #bbf7d0", borderRadius: 6, padding: "5px 8px", cursor: "pointer", color: "#16a34a", display: "flex" }}
                                                    title="Mark Paid">
                                                    <CheckCircle size={13} />
                                                </button>
                                            )}

                                            {/* Delete — only drafts */}
                                            {inv.status === "draft" && (
                                                <button onClick={() => handleDelete(inv.id)}
                                                    style={{ background: "#fef2f2", border: "1px solid #fecaca", borderRadius: 6, padding: "5px 8px", cursor: "pointer", color: "#dc2626", display: "flex" }}
                                                    title="Delete">
                                                    <Trash2 size={13} />
                                                </button>
                                            )}
                                        </div>
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>
        </div>
    );
}