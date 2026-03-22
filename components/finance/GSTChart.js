// components/finance/GSTChart.js
"use client";

import { useEffect, useRef } from "react";
import { BASE_OPTIONS, AXIS_STYLE, fmtRupee } from "@/lib/chartUtils";

export default function GSTChart({ data, loading }) {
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
          datasets: [
            {
              label: "CGST",
              data: data.cgst,
              backgroundColor: "#6366f1",
              borderRadius: 4,
              stack: "gst",
            },
            {
              label: "SGST",
              data: data.sgst,
              backgroundColor: "#8b5cf6",
              borderRadius: 4,
              stack: "gst",
            },
          ],
        },
        options: {
          ...BASE_OPTIONS,
          scales: {
            x: { ...AXIS_STYLE, stacked: true },
            y: {
              ...AXIS_STYLE,
              stacked: true,
              ticks: { ...AXIS_STYLE.ticks, callback: v => fmtRupee(v) },
            },
          },
          plugins: {
            ...BASE_OPTIONS.plugins,
            tooltip: {
              ...BASE_OPTIONS.plugins.tooltip,
              callbacks: {
                label: ctx => ` ${ctx.dataset.label}: ${fmtRupee(ctx.raw)}`,
                footer: items => ` Total GST: ${fmtRupee(items.reduce((s, i) => s + i.raw, 0))}`,
              },
            },
          },
        },
      });
    }

    init();
    return () => { if (chartRef.current) { chartRef.current.destroy(); chartRef.current = null; } };
  }, [data, loading]);

  return (
    <div>
      <div style={{ display: "flex", gap: 16, marginBottom: 10, fontSize: 12, color: "var(--text-secondary)" }}>
        {[{ color: "#6366f1", label: "CGST" }, { color: "#8b5cf6", label: "SGST" }].map(({ color, label }) => (
          <span key={label} style={{ display: "flex", alignItems: "center", gap: 5 }}>
            <span style={{ width: 10, height: 10, borderRadius: 2, background: color, display: "inline-block" }} />
            {label}
          </span>
        ))}
      </div>
      <div style={{ position: "relative", height: 240 }}>
        {loading ? <div style={{ height: "100%", background: "var(--bg)", borderRadius: 8 }} /> : <canvas ref={canvasRef} />}
      </div>
    </div>
  );
}