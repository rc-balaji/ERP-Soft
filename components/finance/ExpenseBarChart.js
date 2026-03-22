// components/finance/ExpenseBarChart.js
"use client";

import { useEffect, useRef } from "react";
import { BASE_OPTIONS, fmtRupee } from "@/lib/chartUtils";

const CAT_COLORS = {
  Payroll:   "#6366f1",
  Office:    "#3b82f6",
  Software:  "#06b6d4",
  Travel:    "#f59e0b",
  Marketing: "#ec4899",
  Equipment: "#8b5cf6",
  Utilities: "#10b981",
  Other:     "#6b7280",
};

export default function ExpenseBarChart({ data, loading }) {
  const canvasRef = useRef(null);
  const chartRef  = useRef(null);

  useEffect(() => {
    if (loading || !data || typeof window === "undefined") return;

    async function init() {
      const Chart = (await import("chart.js/auto")).default;
      if (chartRef.current) { chartRef.current.destroy(); chartRef.current = null; }
      const ctx = canvasRef.current?.getContext("2d");
      if (!ctx) return;

      chartRef.current = new Chart(ctx, {
        type: "bar",
        data: {
          labels: data.labels,
          datasets: [{
            label: "Amount",
            data: data.values,
            backgroundColor: data.labels.map(l => CAT_COLORS[l] || "#6b7280"),
            borderRadius: 6,
            borderSkipped: false,
          }],
        },
        options: {
          ...BASE_OPTIONS,
          indexAxis: "y",
          scales: {
            x: {
              grid: { color: "rgba(148,163,184,0.1)", drawBorder: false },
              ticks: {
                color: "#94a3b8",
                font: { size: 11 },
                callback: v => fmtRupee(v),
              },
              border: { display: false },
            },
            y: {
              grid: { display: false },
              ticks: { color: "#94a3b8", font: { size: 12 } },
              border: { display: false },
            },
          },
          plugins: {
            ...BASE_OPTIONS.plugins,
            tooltip: {
              ...BASE_OPTIONS.plugins.tooltip,
              callbacks: {
                label: ctx => ` ${fmtRupee(ctx.raw)}`,
              },
            },
          },
        },
      });
    }

    init();
    return () => { if (chartRef.current) { chartRef.current.destroy(); chartRef.current = null; } };
  }, [data, loading]);

  const barHeight = (data?.labels?.length || 6) * 44 + 60;

  return (
    <div style={{ position: "relative", height: barHeight }}>
      {loading ? (
        <div style={{ height: "100%", background: "var(--bg)", borderRadius: 8 }} />
      ) : (
        <canvas ref={canvasRef} />
      )}
    </div>
  );
}