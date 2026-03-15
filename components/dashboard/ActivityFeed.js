// components/dashboard/ActivityFeed.js
"use client";

import { useEffect, useState } from "react";
import { collection, query, orderBy, limit, getDocs } from "firebase/firestore";
import { db } from "@/lib/firebase";

const ACTION_LABELS = {
  email_login: { label: "Signed in via email", color: "#3b82f6" },
  google_login: { label: "Signed in via Google", color: "#10b981" },
  logout: { label: "Signed out", color: "#6b7280" },
};

function timeAgo(date) {
  const now = Date.now();
  const ts = date?.toDate ? date.toDate().getTime() : new Date(date).getTime();
  const diff = Math.floor((now - ts) / 1000);
  if (diff < 60) return `${diff}s ago`;
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return `${Math.floor(diff / 86400)}d ago`;
}

export default function ActivityFeed() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchLogs() {
      try {
        const q = query(
          collection(db, "audit_logs"),
          orderBy("timestamp", "desc"),
          limit(8)
        );
        const snap = await getDocs(q);
        setLogs(snap.docs.map(d => ({ id: d.id, ...d.data() })));
      } catch (e) {
        console.error("Activity feed error:", e);
      } finally {
        setLoading(false);
      }
    }
    fetchLogs();
  }, []);

  return (
    <div style={{
      background: "var(--surface)", border: "1px solid var(--border)",
      borderRadius: 14, overflow: "hidden",
    }}>
      <div style={{ padding: "16px 20px", borderBottom: "1px solid var(--border)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div style={{ fontWeight: 700, fontSize: 14 }}>Recent Activity</div>
        <div style={{ fontSize: 11, color: "var(--text-secondary)" }}>Last 8 events</div>
      </div>

      {loading ? (
        <div style={{ padding: 20 }}>
          {[...Array(4)].map((_, i) => (
            <div key={i} style={{ display: "flex", gap: 12, marginBottom: 16 }}>
              <div className="kpi-loading" style={{ width: 32, height: 32, borderRadius: "50%", flexShrink: 0 }} />
              <div style={{ flex: 1 }}>
                <div className="kpi-loading" style={{ height: 11, width: "60%", marginBottom: 6 }} />
                <div className="kpi-loading" style={{ height: 10, width: "30%" }} />
              </div>
            </div>
          ))}
        </div>
      ) : logs.length === 0 ? (
        <div style={{ padding: 32, textAlign: "center", color: "var(--text-secondary)", fontSize: 13 }}>
          No activity yet
        </div>
      ) : (
        <div style={{ padding: "8px 0" }}>
          {logs.map((log, i) => {
            const meta = ACTION_LABELS[log.action] || { label: log.action, color: "#6b7280" };
            return (
              <div key={log.id} style={{
                display: "flex", alignItems: "center", gap: 12,
                padding: "10px 20px",
                borderBottom: i < logs.length - 1 ? "1px solid var(--border)" : "none",
              }}>
                <div style={{
                  width: 8, height: 8, borderRadius: "50%",
                  background: meta.color, flexShrink: 0,
                }} />
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 12, color: "var(--text-primary)", fontWeight: 500 }}>{meta.label}</div>
                  <div style={{ fontSize: 11, color: "var(--text-secondary)", marginTop: 1 }}>
                    UID: {log.uid?.slice(0, 8)}...
                  </div>
                </div>
                <div style={{ fontSize: 11, color: "var(--text-secondary)", flexShrink: 0 }}>
                  {log.timestamp ? timeAgo(log.timestamp) : "—"}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}