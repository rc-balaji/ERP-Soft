// components/layout/TopBar.js
"use client";

import { useState, useEffect } from "react";
import { Menu, Search, Bell, Sun, Moon } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { usePathname } from "next/navigation";

const ROUTE_LABELS = {
  "/dashboard": "Dashboard",
  "/dashboard/finance": "Finance",
  "/dashboard/hr": "HR & Payroll",
  "/dashboard/inventory": "Inventory",
  "/dashboard/procurement": "Procurement",
  "/dashboard/sales": "Sales & CRM",
  "/dashboard/projects": "Projects",
  "/dashboard/reports": "Reports",
  "/dashboard/ai": "AI Assistant",
  "/dashboard/settings": "Settings",
};

export default function TopBar({ onMenuClick, darkMode, onDarkToggle }) {
  const { profile } = useAuth();
  const pathname = usePathname();

  const [mounted, setMounted] = useState(false);
  const [searchFocused, setSearchFocused] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  // ✅ Hydration fix
  useEffect(() => {
    setMounted(true);
  }, []);

  const pageTitle = ROUTE_LABELS[pathname] || "Dashboard";

  // ✅ Safe initials (no mismatch)
  const initials =
    mounted && profile?.name
      ? profile.name
          .split(" ")
          .map((n) => n[0])
          .join("")
          .toUpperCase()
          .slice(0, 2)
      : "?";

  return (
    <header
      suppressHydrationWarning
      style={{
        height: "var(--topbar-height)",
        background: "var(--surface)",
        borderBottom: "1px solid var(--border)",
        display: "flex",
        alignItems: "center",
        padding: "0 20px",
        gap: 16,
        position: "sticky",
        top: 0,
        zIndex: 10,
      }}
    >
      {/* Hamburger */}
      <button
        onClick={onMenuClick}
        className="lg:hidden"
        style={{
          background: "none",
          border: "none",
          cursor: "pointer",
          color: "var(--text-secondary)",
          padding: 4,
          borderRadius: 6,
        }}
      >
        <Menu size={20} />
      </button>

      {/* Title */}
      <div style={{ flex: 1 }}>
        <h1
          style={{
            fontSize: 16,
            fontWeight: 700,
            color: "var(--text-primary)",
          }}
        >
          {pageTitle}
        </h1>
        <div
          style={{
            fontSize: 11,
            color: "var(--text-secondary)",
          }}
        >
          Home / {pageTitle}
        </div>
      </div>

      {/* Search */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 8,
          background: "var(--bg)",
          border: `1px solid ${
            searchFocused ? "var(--accent)" : "var(--border)"
          }`,
          borderRadius: 8,
          padding: "6px 12px",
          width: searchFocused ? 260 : 200,
          transition: "all 0.2s ease",
        }}
      >
        <Search size={14} color="var(--text-secondary)" />
        <input
          placeholder="Search..."
          onFocus={() => setSearchFocused(true)}
          onBlur={() => setSearchFocused(false)}
          style={{
            background: "none",
            border: "none",
            outline: "none",
            fontSize: 13,
            color: "var(--text-primary)",
            width: "100%",
          }}
        />
      </div>

      {/* Dark Mode */}
      <button
        onClick={onDarkToggle}
        style={{
          background: "var(--bg)",
          border: "1px solid var(--border)",
          borderRadius: 8,
          padding: "7px 8px",
          cursor: "pointer",
          color: "var(--text-secondary)",
          display: "flex",
          alignItems: "center",
        }}
      >
        {darkMode ? <Sun size={15} /> : <Moon size={15} />}
      </button>

      {/* Notifications */}
      <div style={{ position: "relative" }}>
        <button
          onClick={() => setNotifOpen((prev) => !prev)}
          style={{
            background: "var(--bg)",
            border: "1px solid var(--border)",
            borderRadius: 8,
            padding: "7px 8px",
            cursor: "pointer",
            color: "var(--text-secondary)",
            display: "flex",
            alignItems: "center",
            position: "relative",
          }}
        >
          <Bell size={15} />
          <span
            style={{
              position: "absolute",
              top: 5,
              right: 5,
              width: 7,
              height: 7,
              borderRadius: "50%",
              background: "#ef4444",
              border: "1.5px solid var(--surface)",
            }}
          />
        </button>

        {notifOpen && (
          <div
            style={{
              position: "absolute",
              right: 0,
              top: "calc(100% + 8px)",
              background: "var(--surface)",
              border: "1px solid var(--border)",
              borderRadius: 12,
              width: 280,
              boxShadow: "0 8px 24px rgba(0,0,0,0.1)",
              zIndex: 50,
              overflow: "hidden",
            }}
          >
            <div
              style={{
                padding: "12px 16px",
                borderBottom: "1px solid var(--border)",
                fontWeight: 600,
                fontSize: 13,
              }}
            >
              Notifications
            </div>

            {[
              {
                msg: "Low stock alert: 3 items below minimum",
                time: "2m ago",
                dot: "#ef4444",
              },
              {
                msg: "New purchase order submitted",
                time: "1h ago",
                dot: "#f59e0b",
              },
              {
                msg: "Monthly report is ready",
                time: "3h ago",
                dot: "#10b981",
              },
            ].map((n, i) => (
              <div
                key={i}
                style={{
                  padding: "10px 16px",
                  display: "flex",
                  gap: 10,
                  alignItems: "flex-start",
                  borderBottom: "1px solid var(--border)",
                  cursor: "pointer",
                  fontSize: 12,
                }}
                className="hover:bg-gray-50 dark:hover:bg-slate-700"
              >
                <div
                  style={{
                    width: 7,
                    height: 7,
                    borderRadius: "50%",
                    background: n.dot,
                    marginTop: 4,
                    flexShrink: 0,
                  }}
                />
                <div style={{ flex: 1 }}>
                  <div
                    style={{
                      color: "var(--text-primary)",
                      lineHeight: 1.4,
                    }}
                  >
                    {n.msg}
                  </div>
                  <div
                    style={{
                      color: "var(--text-secondary)",
                      marginTop: 2,
                    }}
                  >
                    {n.time}
                  </div>
                </div>
              </div>
            ))}

            <div
              style={{
                padding: "10px 16px",
                textAlign: "center",
                fontSize: 12,
                color: "var(--accent)",
                cursor: "pointer",
              }}
            >
              View all notifications
            </div>
          </div>
        )}
      </div>

      {/* Avatar */}
      <div
        style={{
          width: 32,
          height: 32,
          borderRadius: "50%",
          background:
            "linear-gradient(135deg, #3b82f6, #8b5cf6)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          color: "#fff",
          fontSize: 12,
          fontWeight: 700,
          cursor: "pointer",
          flexShrink: 0,
        }}
      >
        {initials}
      </div>
    </header>
  );
}