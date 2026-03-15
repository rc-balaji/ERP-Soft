// components/dashboard/KpiCard.js
"use client";

import { TrendingUp, TrendingDown } from "lucide-react";

export default function KpiCard({ title, value, subtitle, change, changeType, icon: Icon, color, loading, delay = 0 }) {
  const colors = {
    blue:   { bg: "#eff6ff", icon: "#2563eb", border: "#bfdbfe" },
    green:  { bg: "#f0fdf4", icon: "#16a34a", border: "#bbf7d0" },
    orange: { bg: "#fff7ed", icon: "#ea580c", border: "#fed7aa" },
    red:    { bg: "#fef2f2", icon: "#dc2626", border: "#fecaca" },
  };
  const c = colors[color] || colors.blue;

  if (loading) {
    return (
      <div style={{
        background: "var(--surface)", border: "1px solid var(--border)",
        borderRadius: 14, padding: 20, minHeight: 110,
      }}>
        <div className="kpi-loading" style={{ height: 12, width: "40%", marginBottom: 12 }} />
        <div className="kpi-loading" style={{ height: 28, width: "60%", marginBottom: 8 }} />
        <div className="kpi-loading" style={{ height: 10, width: "80%" }} />
      </div>
    );
  }

  return (
    <div
      className="fade-up"
      style={{
        background: "var(--surface)",
        border: "1px solid var(--border)",
        borderRadius: 14, padding: 20,
        animationDelay: `${delay}ms`,
        transition: "transform 0.15s, box-shadow 0.15s",
        cursor: "default",
      }}
      onMouseEnter={e => {
        e.currentTarget.style.transform = "translateY(-2px)";
        e.currentTarget.style.boxShadow = "0 8px 24px rgba(0,0,0,0.08)";
      }}
      onMouseLeave={e => {
        e.currentTarget.style.transform = "translateY(0)";
        e.currentTarget.style.boxShadow = "none";
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 12, color: "var(--text-secondary)", fontWeight: 500, marginBottom: 6 }}>
            {title}
          </div>
          <div style={{ fontSize: 26, fontWeight: 700, color: "var(--text-primary)", lineHeight: 1, marginBottom: 6 }}>
            {value}
          </div>
          {subtitle && (
            <div style={{ fontSize: 11, color: "var(--text-secondary)" }}>{subtitle}</div>
          )}
          {change !== undefined && (
            <div style={{
              display: "inline-flex", alignItems: "center", gap: 3,
              marginTop: 6, fontSize: 11, fontWeight: 600,
              color: changeType === "up" ? "#16a34a" : "#dc2626",
            }}>
              {changeType === "up" ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
              {change}% vs last month
            </div>
          )}
        </div>
        <div style={{
          width: 42, height: 42, borderRadius: 10,
          background: c.bg, border: `1px solid ${c.border}`,
          display: "flex", alignItems: "center", justifyContent: "center",
          flexShrink: 0,
        }}>
          <Icon size={20} color={c.icon} />
        </div>
      </div>
    </div>
  );
}