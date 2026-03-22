// components/finance/BalanceDonut.js
"use client";

import { useEffect, useRef } from "react";
import { BASE_OPTIONS, fmtRupee } from "@/lib/chartUtils";

export default function BalanceDonut({ assets, liabilities, equity, loading }) {
  const canvasRef = useRef(null);
  const chartRef  = useRef(null);

  useEffect(() => {
    if (loading || typeof window === "undefined") return;

    async function init() {
      const Chart = (await import("chart.js/auto")).default;
      if (chartRef.current) { chartRef.current.destroy(); chartRef.current = null; }
      const ctx = canvasRef.current?.getContext("2d");
      if (!ctx) return;

      chartRef.current = new Chart(ctx, {
        type: "doughnut",
        data: {
          labels: ["Assets", "Liabilities", "Equity"],
          datasets: [{
            data: [assets, liabilities, equity],
            backgroundColor: ["#3b82f6", "#ef4444", "#10b981"],
            borderWidth: 0,
            hoverOffset: 8,
          }],
        },
        options: {
          ...BASE_OPTIONS,
          cutout: "68%",
          plugins: {
            ...BASE_OPTIONS.plugins,
            tooltip: {
              ...BASE_OPTIONS.plugins.tooltip,
              callbacks: { label: ctx => ` ${ctx.label}: ${fmtRupee(ctx.raw)}` },
            },
          },
        },
      });
    }

    init();
    return () => { if (chartRef.current) { chartRef.current.destroy(); chartRef.current = null; } };
  }, [assets, liabilities, equity, loading]);

  return (
    <div>
      <div style={{ position: "relative", height: 220, width: 220, margin: "0 auto" }}>
        {loading ? <div style={{ height: "100%", background: "var(--bg)", borderRadius: "50%" }} /> : <canvas ref={canvasRef} />}
        <div style={{ position: "absolute", top: "50%", left: "50%", transform: "translate(-50%,-50%)", textAlign: "center" }}>
          <div style={{ fontSize: 13, fontWeight: 700, color: "var(--text-primary)" }}>{fmtRupee(assets)}</div>
          <div style={{ fontSize: 10, color: "var(--text-secondary)" }}>total assets</div>
        </div>
      </div>
      <div style={{ display: "flex", justifyContent: "center", gap: 16, marginTop: 12 }}>
        {[
          { label: "Assets",      value: assets,      color: "#3b82f6" },
          { label: "Liabilities", value: liabilities, color: "#ef4444" },
          { label: "Equity",      value: equity,      color: "#10b981" },
        ].map(({ label, value, color }) => (
          <div key={label} style={{ textAlign: "center" }}>
            <div style={{ width: 8, height: 8, borderRadius: "50%", background: color, margin: "0 auto 4px" }} />
            <div style={{ fontSize: 11, color: "var(--text-secondary)" }}>{label}</div>
            <div style={{ fontSize: 12, fontWeight: 600, color: "var(--text-primary)" }}>{fmtRupee(value)}</div>
          </div>
        ))}
      </div>
    </div>
  );
}