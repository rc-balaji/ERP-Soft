// components/dashboard/QuickActions.js
"use client";

import { useAuth } from "@/context/AuthContext";
import { useRouter } from "next/navigation";
import { UserPlus, PackagePlus, FileText, ShoppingBag, TrendingUp, Bot } from "lucide-react";

const ACTIONS = [
  { label: "Add Employee",    icon: UserPlus,    href: "/dashboard/hr",         roles: ["admin","manager"],        color: "#3b82f6" },
  { label: "Add Inventory",   icon: PackagePlus, href: "/dashboard/inventory",  roles: ["admin","manager","staff"], color: "#10b981" },
  { label: "New Invoice",     icon: FileText,    href: "/dashboard/finance",    roles: ["admin","manager"],        color: "#f59e0b" },
  { label: "New PO",          icon: ShoppingBag, href: "/dashboard/procurement",roles: ["admin","manager"],        color: "#8b5cf6" },
  { label: "View Reports",    icon: TrendingUp,  href: "/dashboard/reports",    roles: ["admin","manager"],        color: "#ef4444" },
  { label: "Ask AI",          icon: Bot,         href: "/dashboard/ai",         roles: ["admin","manager","staff"], color: "#06b6d4" },
];

export default function QuickActions() {
  const { role } = useAuth();
  const router = useRouter();

  const visible = ACTIONS.filter(a => a.roles.includes(role));

  return (
    <div style={{
      background: "var(--surface)", border: "1px solid var(--border)",
      borderRadius: 14, padding: 20,
    }}>
      <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 14 }}>Quick Actions</div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 10 }}>
        {visible.map(({ label, icon: Icon, href, color }) => (
          <button
            key={href}
            onClick={() => router.push(href)}
            style={{
              display: "flex", flexDirection: "column", alignItems: "center",
              gap: 8, padding: "14px 8px", borderRadius: 10,
              background: "var(--bg)", border: "1px solid var(--border)",
              cursor: "pointer", transition: "all 0.15s",
            }}
            onMouseEnter={e => {
              e.currentTarget.style.background = color + "15";
              e.currentTarget.style.borderColor = color + "50";
              e.currentTarget.style.transform = "scale(1.03)";
            }}
            onMouseLeave={e => {
              e.currentTarget.style.background = "var(--bg)";
              e.currentTarget.style.borderColor = "var(--border)";
              e.currentTarget.style.transform = "scale(1)";
            }}
          >
            <div style={{
              width: 36, height: 36, borderRadius: 8,
              background: color + "18",
              display: "flex", alignItems: "center", justifyContent: "center",
            }}>
              <Icon size={17} color={color} />
            </div>
            <span style={{ fontSize: 11, fontWeight: 500, color: "var(--text-primary)", textAlign: "center" }}>
              {label}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}