// components/layout/Sidebar.js
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { logout } from "@/lib/auth";
import { useRouter } from "next/navigation";
import {
  LayoutDashboard, DollarSign, Users, Package,
  ShoppingCart, TrendingUp, FolderKanban,
  BarChart3, Bot, Settings, LogOut, Zap,
} from "lucide-react";

const ALL_MENU = [
  { label: "Dashboard",    icon: LayoutDashboard, href: "/dashboard",            roles: ["admin","manager","staff"] },
  { label: "Finance",      icon: DollarSign,      href: "/dashboard/finance",    roles: ["admin","manager"] },
  { label: "HR & Payroll", icon: Users,           href: "/dashboard/hr",         roles: ["admin","manager"] },
  { label: "Inventory",    icon: Package,         href: "/dashboard/inventory",  roles: ["admin","manager","staff"] },
  { label: "Procurement",  icon: ShoppingCart,    href: "/dashboard/procurement",roles: ["admin","manager"] },
  { label: "Sales & CRM",  icon: TrendingUp,      href: "/dashboard/sales",      roles: ["admin","manager"] },
  { label: "Projects",     icon: FolderKanban,    href: "/dashboard/projects",   roles: ["admin","manager","staff"] },
  { label: "Reports",      icon: BarChart3,       href: "/dashboard/reports",    roles: ["admin","manager"] },
  { label: "AI Assistant", icon: Bot,             href: "/dashboard/ai",         roles: ["admin","manager","staff"] },
  { label: "Settings",     icon: Settings,        href: "/dashboard/settings",   roles: ["admin"] },
];

export default function Sidebar({ isOpen, onClose }) {
  const pathname = usePathname();
  const { profile, role } = useAuth();
  const router = useRouter();

  const menu = ALL_MENU.filter(item => item.roles.includes(role));

  async function handleLogout() {
    await logout();
    router.push("/login");
  }

  const initials = profile?.name
    ? profile.name.split(" ").map(n => n[0]).join("").toUpperCase().slice(0, 2)
    : "?";

  return (
    <>
      {/* Mobile overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-20 lg:hidden"
          onClick={onClose}
        />
      )}

      {/* Sidebar */}
      <aside
        style={{
          width: "var(--sidebar-width)",
          background: "var(--sidebar-bg)",
          height: "100vh",
          position: "fixed",
          top: 0, left: 0,
          display: "flex",
          flexDirection: "column",
          zIndex: 30,
          transform: isOpen ? "translateX(0)" : "translateX(-100%)",
          transition: "transform 0.25s ease",
        }}
        className="lg:translate-x-0"
      >
        {/* Logo */}
        <div style={{
          padding: "20px 20px 16px",
          borderBottom: "1px solid #1e293b",
          display: "flex", alignItems: "center", gap: 10,
        }}>
          <div style={{
            width: 32, height: 32, borderRadius: 8,
            background: "linear-gradient(135deg, #3b82f6, #2563eb)",
            display: "flex", alignItems: "center", justifyContent: "center",
          }}>
            <Zap size={16} color="white" />
          </div>
          <div>
            <div style={{ color: "#fff", fontWeight: 700, fontSize: 15, lineHeight: 1 }}>NexERP</div>
            <div style={{ color: "#475569", fontSize: 10, marginTop: 2 }}>Enterprise Suite</div>
          </div>
        </div>

        {/* Nav */}
        <nav style={{ flex: 1, overflowY: "auto", padding: "12px 10px" }}>
          <div style={{ color: "#475569", fontSize: 10, fontWeight: 600, letterSpacing: "0.08em", padding: "8px 10px 6px", textTransform: "uppercase" }}>
            Main Menu
          </div>
          {menu.map(({ label, icon: Icon, href }) => {
            const isActive = pathname === href || (href !== "/dashboard" && pathname.startsWith(href));
            return (
              <Link
                key={href}
                href={href}
                onClick={onClose}
                style={{
                  display: "flex", alignItems: "center", gap: 10,
                  padding: "9px 10px", borderRadius: 8, marginBottom: 2,
                  color: isActive ? "#fff" : "var(--sidebar-text)",
                  background: isActive ? "var(--sidebar-active-bg)" : "transparent",
                  fontSize: 13, fontWeight: isActive ? 600 : 400,
                  textDecoration: "none", transition: "all 0.15s",
                  position: "relative",
                }}
                className={isActive ? "nav-active" : "hover:bg-slate-800"}
              >
                <Icon size={16} style={{ flexShrink: 0 }} />
                {label}
              </Link>
            );
          })}
        </nav>

        {/* User + Logout */}
        <div style={{ padding: "12px 10px", borderTop: "1px solid #1e293b" }}>
          <div style={{
            display: "flex", alignItems: "center", gap: 10,
            padding: "8px 10px", borderRadius: 8, marginBottom: 4,
          }}>
            <div style={{
              width: 30, height: 30, borderRadius: "50%",
              background: "linear-gradient(135deg, #3b82f6, #8b5cf6)",
              display: "flex", alignItems: "center", justifyContent: "center",
              color: "#fff", fontSize: 11, fontWeight: 700, flexShrink: 0,
            }}>
              {initials}
            </div>
            <div style={{ overflow: "hidden" }}>
              <div style={{ color: "#e2e8f0", fontSize: 12, fontWeight: 600, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                {profile?.name || "User"}
              </div>
              <div style={{ color: "#475569", fontSize: 10, textTransform: "capitalize" }}>{role}</div>
            </div>
          </div>
          <button
            onClick={handleLogout}
            style={{
              width: "100%", display: "flex", alignItems: "center", gap: 10,
              padding: "8px 10px", borderRadius: 8, background: "transparent",
              border: "none", cursor: "pointer", color: "#64748b", fontSize: 13,
              transition: "all 0.15s",
            }}
            className="hover:bg-slate-800 hover:text-red-400"
          >
            <LogOut size={15} />
            Sign out
          </button>
        </div>
      </aside>
    </>
  );
}