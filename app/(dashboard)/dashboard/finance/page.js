// app/(dashboard)/dashboard/finance/page.js
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getFinanceKpis, getMonthlyChartData } from "@/lib/firestore/finance";
import { checkAndMarkOverdueInvoices } from "@/lib/firestore/overdue";
import KpiCard from "@/components/dashboard/KpiCard";
import RevenueChart from "@/components/finance/RevenueChart";
import InvoiceDonut from "@/components/finance/InvoiceDonut";
import { DollarSign, TrendingUp, TrendingDown, AlertCircle,
         Plus, FileText, Receipt, BookOpen, BookMarked, Scale, BarChart3 } from "lucide-react";

const NAV = [
  { label: "Invoices",          href: "/dashboard/finance/invoices",      icon: FileText,   color: "#3b82f6" },
  { label: "Expenses",          href: "/dashboard/finance/expenses",      icon: Receipt,    color: "#f59e0b" },
  { label: "Chart of Accounts", href: "/dashboard/finance/accounts",      icon: BookOpen,   color: "#8b5cf6" },
  { label: "Journal Entries",   href: "/dashboard/finance/journal",       icon: BookMarked, color: "#06b6d4" },
  { label: "Balance Sheet",     href: "/dashboard/finance/balance-sheet", icon: Scale,      color: "#10b981" },
  { label: "GST Report",        href: "/dashboard/finance/gst",           icon: Receipt,    color: "#f43f5e" },
  { label: "P&L Report",        href: "/dashboard/finance/reports",       icon: BarChart3,  color: "#10b981" },
];

function fmt(n) { return "₹" + (n || 0).toLocaleString("en-IN", { maximumFractionDigits: 0 }); }

export default function FinancePage() {
  const router = useRouter();
  const [kpis, setKpis]         = useState(null);
  const [chartData, setChartData] = useState(null);
  const [loading, setLoading]   = useState(true);

  useEffect(() => {
    async function load() {
      await checkAndMarkOverdueInvoices();
      const [k, c] = await Promise.all([getFinanceKpis(), getMonthlyChartData()]);
      setKpis(k);
      setChartData(c);
      setLoading(false);
    }
    load();
  }, []);

  return (
    <div>
      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
        <div>
          <h2 style={{ fontSize: 20, fontWeight: 700 }}>Finance & Accounting</h2>
          <p style={{ fontSize: 13, color: "var(--text-secondary)", marginTop: 2 }}>
            Invoices, expenses, and financial reports
          </p>
        </div>
        <button
          onClick={() => router.push("/dashboard/finance/invoices/new")}
          style={{ display: "flex", alignItems: "center", gap: 6, background: "var(--accent)", color: "#fff", border: "none", borderRadius: 8, padding: "9px 16px", fontSize: 13, fontWeight: 600, cursor: "pointer" }}
        >
          <Plus size={15} /> New Invoice
        </button>
      </div>

      {/* KPI Cards */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 16, marginBottom: 24 }}>
        <KpiCard title="Total Revenue"    value={loading ? "—" : fmt(kpis?.totalRevenue)}   subtitle="Paid invoices"        icon={DollarSign}   color="blue"   loading={loading} delay={0}   />
        <KpiCard title="Net Profit"       value={loading ? "—" : fmt(kpis?.netProfit)}      subtitle="Revenue - Expenses"   icon={TrendingUp}   color="green"  loading={loading} delay={80}  />
        <KpiCard title="Total Expenses"   value={loading ? "—" : fmt(kpis?.totalExpenses)}  subtitle="All recorded"         icon={TrendingDown} color="orange" loading={loading} delay={160} />
        <KpiCard title="Overdue Amount"   value={loading ? "—" : fmt(kpis?.totalOverdue)}
          subtitle={loading ? "" : kpis?.overdueCount > 0 ? `${kpis.overdueCount} invoice${kpis.overdueCount > 1 ? "s" : ""} overdue` : "No overdue ✅"}
          icon={AlertCircle} color="red" loading={loading} delay={240} />
      </div>

      {/* Charts Row */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 300px", gap: 16, marginBottom: 24 }}>
        {/* Revenue vs Expenses */}
        <div style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 14, padding: 20 }}>
          <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 4 }}>Revenue vs Expenses</div>
          <div style={{ fontSize: 12, color: "var(--text-secondary)", marginBottom: 16 }}>Sep 2024 — Mar 2025</div>
          <RevenueChart data={chartData?.monthly} loading={loading} />
        </div>

        {/* Invoice Status Donut */}
        <div style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 14, padding: 20 }}>
          <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 4 }}>Invoice Status</div>
          <div style={{ fontSize: 12, color: "var(--text-secondary)", marginBottom: 16 }}>All time breakdown</div>
          <InvoiceDonut data={chartData?.status} loading={loading} />
        </div>
      </div>

      {/* Sub-module Nav */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: 14 }}>
        {NAV.map(({ label, href, icon: Icon, color }) => (
          <button key={href} onClick={() => router.push(href)}
            style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 14, padding: "20px 16px", display: "flex", flexDirection: "column", alignItems: "flex-start", gap: 12, cursor: "pointer", transition: "all 0.15s", textAlign: "left" }}
            onMouseEnter={e => { e.currentTarget.style.borderColor = color; e.currentTarget.style.transform = "translateY(-2px)"; }}
            onMouseLeave={e => { e.currentTarget.style.borderColor = "var(--border)"; e.currentTarget.style.transform = "translateY(0)"; }}
          >
            <div style={{ width: 40, height: 40, borderRadius: 10, background: color + "18", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <Icon size={20} color={color} />
            </div>
            <div style={{ fontSize: 13, fontWeight: 600, color: "var(--text-primary)" }}>{label}</div>
          </button>
        ))}
      </div>
    </div>
  );
}