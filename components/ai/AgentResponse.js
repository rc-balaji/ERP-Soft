// components/ai/AgentResponse.js
"use client";

import { useEffect, useRef } from "react";
import { TrendingUp, TrendingDown, AlertTriangle,
         Info, CheckCircle, Lightbulb, BarChart2 } from "lucide-react";

const SEVERITY = {
  info:     { bg: "#eff6ff", color: "#2563eb", border: "#bfdbfe", icon: Info },
  success:  { bg: "#f0fdf4", color: "#16a34a", border: "#bbf7d0", icon: CheckCircle },
  warning:  { bg: "#fff7ed", color: "#ea580c", border: "#fed7aa", icon: AlertTriangle },
  critical: { bg: "#fef2f2", color: "#dc2626", border: "#fecaca", icon: AlertTriangle },
};

// ─── Sanitize chart config — re-attach formatters lost in JSON.parse ──────────
function sanitizeChartConfig(config) {
  if (!config) return null;

  try {
    const cfg = JSON.parse(JSON.stringify(config));

    if (!cfg.options) cfg.options = {};

    // Rupee formatter for Y axis
    if (cfg.options.scales?.y) {
      cfg.options.scales.y.ticks = {
        color: "#94a3b8",
        font: { size: 11 },
        callback: (value) => {
          const v = Math.abs(value);
          if (v >= 10000000) return "₹" + (value / 10000000).toFixed(1) + "Cr";
          if (v >= 100000)   return "₹" + (value / 100000).toFixed(1)   + "L";
          if (v >= 1000)     return "₹" + (value / 1000).toFixed(0)     + "K";
          return "₹" + value;
        },
      };
      cfg.options.scales.y.grid   = { color: "rgba(148,163,184,0.1)" };
      cfg.options.scales.y.border = { display: false };
    }

    if (cfg.options.scales?.x) {
      cfg.options.scales.x.ticks  = {
        color: "#94a3b8",
        font: { size: 11 },
        maxRotation: 0,
      };
      cfg.options.scales.x.grid   = { display: false };
      cfg.options.scales.x.border = { display: false };
    }

    // Tooltip formatter
    cfg.options.plugins = {
      ...cfg.options.plugins,
      legend: { display: false },
      tooltip: {
        backgroundColor: "#1e293b",
        titleColor:      "#f1f5f9",
        bodyColor:       "#94a3b8",
        borderColor:     "#334155",
        borderWidth:     1,
        padding:         10,
        cornerRadius:    8,
        callbacks: {
          label: (ctx) => {
            const v = ctx.raw;
            if (typeof v !== "number") return ` ${ctx.dataset.label}: ${v}`;
            const abs = Math.abs(v);
            if (abs >= 10000000) return ` ${ctx.dataset.label}: ₹${(v / 10000000).toFixed(2)}Cr`;
            if (abs >= 100000)   return ` ${ctx.dataset.label}: ₹${(v / 100000).toFixed(1)}L`;
            if (abs >= 1000)     return ` ${ctx.dataset.label}: ₹${(v / 1000).toFixed(0)}K`;
            return ` ${ctx.dataset.label}: ₹${v}`;
          },
        },
      },
    };

    cfg.options.responsive          = true;
    cfg.options.maintainAspectRatio = false;

    return cfg;
  } catch (e) {
    console.error("sanitizeChartConfig error:", e);
    return config;
  }
}

// ─── Chart Widget ─────────────────────────────────────────────────────────────
function ChartWidget({ config, title }) {
  const canvasRef = useRef(null);
  const chartRef  = useRef(null);

  useEffect(() => {
    if (!config || typeof window === "undefined") return;

    async function init() {
      const Chart = (await import("chart.js/auto")).default;
      if (chartRef.current) { chartRef.current.destroy(); chartRef.current = null; }

      const ctx = canvasRef.current?.getContext("2d");
      if (!ctx) return;

      const safeConfig = sanitizeChartConfig(config);

      chartRef.current = new Chart(ctx, {
        type:    safeConfig.type || "bar",
        data:    safeConfig.data,
        options: safeConfig.options || {},
      });
    }

    init();

    return () => {
      if (chartRef.current) { chartRef.current.destroy(); chartRef.current = null; }
    };
  }, [config]);

  // Dynamic height based on chart type
  const isHorizontalBar = config?.options?.indexAxis === "y";
  const numBars         = config?.data?.labels?.length || 7;
  const height          = isHorizontalBar
    ? Math.max(200, numBars * 44 + 60)
    : config?.type === "doughnut" ? 240 : 280;

  // Build custom legend
  const datasets   = config?.data?.datasets || [];
  const showLegend = datasets.length > 1 ||
    (datasets.length === 1 && config?.type === "doughnut");

  const legendColors = [
    "#3b82f6","#ef4444","#10b981",
    "#8b5cf6","#f59e0b","#06b6d4","#ec4899",
  ];

  return (
    <div style={{
      background: "var(--surface)",
      border: "1px solid var(--border)",
      borderRadius: 12,
      padding: 16,
      marginTop: 16,
    }}>
      {/* Chart header */}
      <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 12 }}>
        <BarChart2 size={14} color="var(--accent)" />
        <span style={{ fontSize: 13, fontWeight: 600, color: "var(--text-primary)" }}>
          {title || "Chart"}
        </span>
        <span style={{
          fontSize: 10, color: "var(--text-secondary)",
          marginLeft: "auto",
          background: "var(--bg)",
          border: "1px solid var(--border)",
          padding: "2px 8px",
          borderRadius: 20,
        }}>
          AI Generated · Live Data
        </span>
      </div>

      {/* Custom Legend */}
      {showLegend && (
        <div style={{
          display: "flex", flexWrap: "wrap",
          gap: "6px 16px", marginBottom: 12,
        }}>
          {datasets.map((ds, i) => (
            <span key={i} style={{
              display: "flex", alignItems: "center", gap: 5,
              fontSize: 12, color: "var(--text-secondary)",
            }}>
              <span style={{
                width: 10, height: 10,
                borderRadius: config?.type === "line" ? "50%" : 2,
                background: ds.borderColor || ds.backgroundColor || legendColors[i],
                display: "inline-block",
                flexShrink: 0,
              }} />
              {ds.label}
            </span>
          ))}
        </div>
      )}

      {/* Canvas */}
      <div style={{ position: "relative", height }}>
        <canvas ref={canvasRef} />
      </div>
    </div>
  );
}

// ─── Markdown renderer ────────────────────────────────────────────────────────
function MarkdownText({ text }) {
  const lines = (text || "").split("\n");
  return (
    <div style={{ fontSize: 13, color: "var(--text-primary)", lineHeight: 1.7 }}>
      {lines.map((line, i) => {
        if (!line.trim()) return <br key={i} />;
        if (line.startsWith("### ")) return (
          <h3 key={i} style={{ fontSize: 14, fontWeight: 700, margin: "10px 0 4px" }}>
            {line.slice(4)}
          </h3>
        );
        if (line.startsWith("## ")) return (
          <h2 key={i} style={{ fontSize: 15, fontWeight: 700, margin: "12px 0 6px" }}>
            {line.slice(3)}
          </h2>
        );
        if (line.startsWith("- ") || line.startsWith("• ")) return (
          <div key={i} style={{ display: "flex", gap: 8, margin: "3px 0", paddingLeft: 8 }}>
            <span style={{ color: "var(--accent)", flexShrink: 0 }}>•</span>
            <span>{line.slice(2)}</span>
          </div>
        );
        if (line.match(/^\d+\./)) return (
          <div key={i} style={{ display: "flex", gap: 8, margin: "3px 0", paddingLeft: 8 }}>
            <span style={{ color: "var(--accent)", flexShrink: 0, fontWeight: 600 }}>
              {line.match(/^\d+/)[0]}.
            </span>
            <span>{line.replace(/^\d+\.\s*/, "")}</span>
          </div>
        );
        // Inline bold **text**
        const parts = line.split(/\*\*(.*?)\*\*/g);
        return (
          <p key={i} style={{ margin: "3px 0" }}>
            {parts.map((p, j) =>
              j % 2 === 1
                ? <strong key={j} style={{ fontWeight: 700 }}>{p}</strong>
                : p
            )}
          </p>
        );
      })}
    </div>
  );
}

// ─── Main AgentResponse component ────────────────────────────────────────────
export default function AgentResponse({ response, isLoading }) {
  // Loading state
  if (isLoading) {
    return (
      <div style={{ padding: 20 }}>
        <div style={{ display: "flex", gap: 10, alignItems: "center", marginBottom: 16 }}>
          <div style={{
            width: 30, height: 30, borderRadius: "50%",
            background: "linear-gradient(135deg, #3b82f6, #8b5cf6)",
            display: "flex", alignItems: "center",
            justifyContent: "center", fontSize: 15, flexShrink: 0,
          }}>🤖</div>
          <div style={{ fontSize: 13, color: "var(--text-secondary)" }}>
            FinanceAI is analyzing your data...
          </div>
          <div style={{ display: "flex", gap: 4, marginLeft: 4 }}>
            {[0, 1, 2].map(i => (
              <div key={i} style={{
                width: 6, height: 6, borderRadius: "50%",
                background: "var(--accent)",
                animation: `pulse 1.2s ease-in-out ${i * 0.2}s infinite`,
              }} />
            ))}
          </div>
        </div>
        {[80, 100, 60, 90].map((w, i) => (
          <div key={i} style={{
            height: 12, width: `${w}%`,
            borderRadius: 6,
            marginBottom: 8,
            background: "var(--border)",
            animation: "shimmer 1.5s infinite",
            backgroundImage: "linear-gradient(90deg, var(--border) 25%, var(--bg) 50%, var(--border) 75%)",
            backgroundSize: "200% 100%",
          }} />
        ))}
      </div>
    );
  }

  if (!response) return null;

  const sev     = SEVERITY[response.severity] || SEVERITY.info;
  const SevIcon = sev.icon;

  return (
    <div style={{ padding: "16px 20px" }}>

      {/* Agent header */}
      <div style={{ display: "flex", gap: 10, alignItems: "center", marginBottom: 14 }}>
        <div style={{
          width: 30, height: 30, borderRadius: "50%",
          background: "linear-gradient(135deg, #3b82f6, #8b5cf6)",
          display: "flex", alignItems: "center",
          justifyContent: "center", fontSize: 15, flexShrink: 0,
        }}>🤖</div>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 13, fontWeight: 700, color: "var(--text-primary)" }}>
            FinanceAI
          </div>
          <div style={{ fontSize: 11, color: "var(--text-secondary)" }}>
            Live data analysis
          </div>
        </div>
        <span style={{
          background:  sev.bg,
          color:       sev.color,
          border:      `1px solid ${sev.border}`,
          padding:     "3px 10px",
          borderRadius: 20,
          fontSize:    11,
          fontWeight:  600,
          display:     "flex",
          alignItems:  "center",
          gap:         4,
        }}>
          <SevIcon size={11} /> {response.severity}
        </span>
      </div>

      {/* Metrics pills */}
      {response.metrics && Object.keys(response.metrics).length > 0 && (
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 14 }}>
          {Object.entries(response.metrics).map(([key, value]) => (
            <div key={key} style={{
              background:   "var(--bg)",
              border:       "1px solid var(--border)",
              borderRadius: 8,
              padding:      "5px 12px",
              fontSize:     12,
            }}>
              <span style={{ color: "var(--text-secondary)" }}>{key}: </span>
              <span style={{ fontWeight: 700, color: "var(--text-primary)" }}>{value}</span>
            </div>
          ))}
        </div>
      )}

      {/* Main answer */}
      <div style={{
        background:   "var(--bg)",
        borderRadius: 10,
        padding:      14,
        marginBottom: response.chartConfig ? 0 : 14,
      }}>
        <MarkdownText text={response.answer} />
      </div>

      {/* Chart */}
      {response.chartConfig && (
        <ChartWidget
          config={response.chartConfig}
          title={response.chartTitle}
        />
      )}

      {/* Suggestions */}
      {response.suggestions?.length > 0 && (
        <div style={{ marginTop: 14 }}>
          <div style={{
            display:    "flex",
            alignItems: "center",
            gap:        6,
            marginBottom: 8,
            fontSize:   11,
            fontWeight: 700,
            color:      "var(--text-secondary)",
            textTransform: "uppercase",
            letterSpacing: "0.05em",
          }}>
            <Lightbulb size={12} /> AI Recommendations
          </div>
          <div style={{ display: "grid", gap: 8 }}>
            {response.suggestions.map((s, i) => (
              <div key={i} style={{
                display:      "flex",
                gap:          10,
                background:   "var(--bg)",
                border:       "1px solid var(--border)",
                borderRadius: 8,
                padding:      "10px 14px",
              }}>
                <span style={{
                  fontSize:   11,
                  color:      "var(--accent)",
                  fontWeight: 700,
                  flexShrink: 0,
                  marginTop:  1,
                }}>
                  0{i + 1}
                </span>
                <span style={{
                  fontSize:   13,
                  color:      "var(--text-primary)",
                  lineHeight: 1.5,
                }}>
                  {s}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}