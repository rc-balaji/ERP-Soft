// components/finance/InvoiceDonut.js
"use client";

import { useEffect, useRef } from "react";
import { BASE_OPTIONS } from "@/lib/chartUtils";

const STATUS_COLORS = {
  paid:    "#10b981",
  sent:    "#3b82f6",
  overdue: "#ef4444",
  draft:   "#6b7280",
};

export default function InvoiceDonut({ data, loading }) {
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
        type: "doughnut",
        data: {
          labels: data.labels,
          datasets: [{
            data: data.values,
            backgroundColor: data.labels.map(l => STATUS_COLORS[l.toLowerCase()] || "#6b7280"),
            borderWidth: 0,
            hoverOffset: 8,
          }],
        },
        options: {
          ...BASE_OPTIONS,
          cutout: "72%",
          plugins: {
            ...BASE_OPTIONS.plugins,
            tooltip: {
              ...BASE_OPTIONS.plugins.tooltip,
              callbacks: {
                label: ctx => ` ${ctx.label}: ${ctx.raw} invoices`,
              },
            },
          },
        },
      });
    }

    init();
    return () => { if (chartRef.current) { chartRef.current.destroy(); chartRef.current = null; } };
  }, [data, loading]);

  if (loading) return <div style={{ height: 200 }} />;

  const total = data?.values?.reduce((s, v) => s + v, 0) || 0;

  return (
    <div>
      <div style={{ position: "relative", height: 200, width: 200, margin: "0 auto" }}>
        <canvas ref={canvasRef} />
        {/* Center label */}
        <div style={{ position: "absolute", top: "50%", left: "50%", transform: "translate(-50%,-50%)", textAlign: "center" }}>
          <div style={{ fontSize: 22, fontWeight: 700, color: "var(--text-primary)" }}>{total}</div>
          <div style={{ fontSize: 11, color: "var(--text-secondary)" }}>invoices</div>
        </div>
      </div>
      {/* Legend */}
      <div style={{ display: "flex", flexWrap: "wrap", gap: "8px 16px", justifyContent: "center", marginTop: 12 }}>
        {data?.labels?.map((label, i) => (
          <span key={label} style={{ display: "flex", alignItems: "center", gap: 5, fontSize: 12, color: "var(--text-secondary)", textTransform: "capitalize" }}>
            <span style={{ width: 8, height: 8, borderRadius: "50%", background: STATUS_COLORS[label.toLowerCase()], display: "inline-block" }} />
            {label} ({data.values[i]})
          </span>
        ))}
      </div>
    </div>
  );
}