// lib/chartUtils.js
// Shared colors and helpers for all charts

export const CHART_COLORS = {
    blue:    "#3b82f6",
    green:   "#10b981",
    red:     "#ef4444",
    orange:  "#f59e0b",
    purple:  "#8b5cf6",
    cyan:    "#06b6d4",
    pink:    "#ec4899",
    gray:    "#6b7280",
  
    blueAlpha:   "rgba(59,130,246,0.15)",
    greenAlpha:  "rgba(16,185,129,0.15)",
    redAlpha:    "rgba(239,68,68,0.15)",
    orangeAlpha: "rgba(245,158,11,0.15)",
  };
  
  export const BASE_OPTIONS = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: "#1e293b",
        titleColor: "#f1f5f9",
        bodyColor:  "#94a3b8",
        borderColor: "#334155",
        borderWidth: 1,
        padding: 10,
        cornerRadius: 8,
      },
    },
  };
  
  export const AXIS_STYLE = {
    grid: { color: "rgba(148,163,184,0.1)", drawBorder: false },
    ticks: { color: "#94a3b8", font: { size: 11, family: "'DM Sans', sans-serif" } },
    border: { display: false },
  };
  
  export function fmtRupee(n) {
    if (n >= 10000000) return "₹" + (n / 10000000).toFixed(1) + "Cr";
    if (n >= 100000)   return "₹" + (n / 100000).toFixed(1)   + "L";
    if (n >= 1000)     return "₹" + (n / 1000).toFixed(0)     + "K";
    return "₹" + (n || 0).toLocaleString("en-IN");
  }
  
  export function getMonthLabels(startMonth = 8, count = 7) {
    const months = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
    return Array.from({ length: count }, (_, i) => months[(startMonth + i) % 12]);
  }