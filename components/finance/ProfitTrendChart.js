// components/finance/ProfitTrendChart.js
"use client";

import { useEffect, useRef } from "react";
import { BASE_OPTIONS, AXIS_STYLE, fmtRupee } from "@/lib/chartUtils";

export default function ProfitTrendChart({ data, loading }) {
  const canvasRef = useRef(null);
  const chartRef  = useRef(null);

  useEffect(() => {
    if (loading || !data || typeof window === "undefined") return;

    async function init() {
      const Chart = (await import("chart.js/auto")).default;
      if (chartRef.current) { chartRef.current.destroy(); chartRef.current = null; }
      const ctx = canvasRef.current?.getContext("2d");
      if (!ctx) return;

      // Color each point green/red based on profit/loss
      const pointColors = data.profit.map(v => v >= 0 ? "#10b981" : "#ef4444");

      chartRef.current = new Chart(ctx, {
        type: "line",
        data: {
          labels: data.labels,
          datasets: [
            {
              label: "Net Profit",
              data: data.profit,
              borderColor: "#10b981",
              borderWidth: 2,
              backgroundColor: ctx => {
                const gradient = ctx.chart.ctx.createLinearGradient(0, 0, 0, 220);
                gradient.addColorStop(0, "rgba(16,185,129,0.2)");
                gradient.addColorStop(1, "rgba(16,185,129,0)");
                return gradient;
              },
              fill: true,
              tension: 0.4,
              pointBackgroundColor: pointColors,
              pointRadius: 5,
              pointHoverRadius: 7,
            },
            {
              label: "Zero Line",
              data: new Array(data.labels.length).fill(0),
              borderColor: "rgba(148,163,184,0.3)",
              borderWidth: 1,
              borderDash: [4, 4],
              pointRadius: 0,
              fill: false,
            },
          ],
        },
        options: {
          ...BASE_OPTIONS,
          scales: {
            x: { ...AXIS_STYLE },
            y: {
              ...AXIS_STYLE,
              ticks: { ...AXIS_STYLE.ticks, callback: v => fmtRupee(v) },
            },
          },
          plugins: {
            ...BASE_OPTIONS.plugins,
            tooltip: {
              ...BASE_OPTIONS.plugins.tooltip,
              filter: item => item.datasetIndex === 0,
              callbacks: {
                label: ctx => {
                  const v = ctx.raw;
                  return ` Net ${v >= 0 ? "Profit" : "Loss"}: ${fmtRupee(Math.abs(v))}`;
                },
                labelColor: ctx => ({
                  backgroundColor: ctx.raw >= 0 ? "#10b981" : "#ef4444",
                  borderColor: "transparent",
                }),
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
    <div style={{ position: "relative", height: 240 }}>
      {loading ? <div style={{ height: "100%", background: "var(--bg)", borderRadius: 8 }} /> : <canvas ref={canvasRef} />}
    </div>
  );
}