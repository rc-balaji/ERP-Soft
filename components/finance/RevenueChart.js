// components/finance/RevenueChart.js
"use client";

import { useEffect, useRef } from "react";
import { BASE_OPTIONS, AXIS_STYLE, fmtRupee } from "@/lib/chartUtils";

export default function RevenueChart({ data, loading }) {
  const canvasRef = useRef(null);
  const chartRef  = useRef(null);

  useEffect(() => {
    if (loading || !data || typeof window === "undefined") return;

    async function init() {
      const Chart = (await import("chart.js/auto")).default;

      if (chartRef.current) {
        chartRef.current.destroy();
        chartRef.current = null;
      }

      const ctx = canvasRef.current?.getContext("2d");
      if (!ctx) return;

      chartRef.current = new Chart(ctx, {
        type: "bar",
        data: {
          labels: data.labels,
          datasets: [
            {
              label: "Revenue",
              data: data.revenue,
              backgroundColor: "rgba(59,130,246,0.85)",
              borderRadius: 6,
              borderSkipped: false,
              order: 2,
            },
            {
              label: "Expenses",
              data: data.expenses,
              backgroundColor: "rgba(239,68,68,0.75)",
              borderRadius: 6,
              borderSkipped: false,
              order: 2,
            },
            {
              label: "Net Profit",
              data: data.profit,
              type: "line",
              borderColor: "#10b981",
              backgroundColor: "rgba(16,185,129,0.1)",
              borderWidth: 2,
              pointBackgroundColor: "#10b981",
              pointRadius: 4,
              pointHoverRadius: 6,
              fill: true,
              tension: 0.4,
              order: 1,
            },
          ],
        },
        options: {
          ...BASE_OPTIONS,
          scales: {
            x: { ...AXIS_STYLE, ticks: { ...AXIS_STYLE.ticks, maxRotation: 0 } },
            y: {
              ...AXIS_STYLE,
              ticks: {
                ...AXIS_STYLE.ticks,
                callback: v => fmtRupee(v),
              },
            },
          },
          plugins: {
            ...BASE_OPTIONS.plugins,
            tooltip: {
              ...BASE_OPTIONS.plugins.tooltip,
              callbacks: {
                label: ctx => ` ${ctx.dataset.label}: ${fmtRupee(ctx.raw)}`,
              },
            },
          },
        },
      });
    }

    init();
    return () => { if (chartRef.current) { chartRef.current.destroy(); chartRef.current = null; } };
  }, [data, loading]);

  if (loading) return (
    <div style={{ height: 280, display: "flex", alignItems: "center", justifyContent: "center" }}>
      <div style={{ width: "100%", height: "100%", background: "var(--bg)", borderRadius: 8, animation: "shimmer 1.5s infinite", backgroundImage: "linear-gradient(90deg, var(--border) 25%, var(--bg) 50%, var(--border) 75%)", backgroundSize: "200% 100%" }} />
    </div>
  );

  return (
    <div>
      {/* Custom Legend */}
      <div style={{ display: "flex", gap: 16, marginBottom: 12, fontSize: 12, color: "var(--text-secondary)" }}>
        {[
          { color: "#3b82f6", label: "Revenue" },
          { color: "#ef4444", label: "Expenses" },
          { color: "#10b981", label: "Net Profit" },
        ].map(({ color, label }) => (
          <span key={label} style={{ display: "flex", alignItems: "center", gap: 5 }}>
            <span style={{ width: 10, height: 10, borderRadius: 2, background: color, display: "inline-block" }} />
            {label}
          </span>
        ))}
      </div>
      <div style={{ position: "relative", height: 280 }}>
        <canvas ref={canvasRef} />
      </div>
    </div>
  );
}