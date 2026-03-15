export default function FinancePage() {
  return (
    <div
      style={{
        background: "var(--surface)",
        border: "1px solid var(--border)",
        borderRadius: 14,
        padding: 32,
        textAlign: "center",
      }}
    >
      <div style={{ fontSize: 32, marginBottom: 8 }}>💰</div>
      <h2 style={{ fontSize: 18, fontWeight: 700, marginBottom: 4 }}>
        Finance Module
      </h2>
      <p style={{ color: "var(--text-secondary)", fontSize: 13 }}>
        Coming in Phase 3
      </p>
    </div>
  );
}