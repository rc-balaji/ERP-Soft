// app/(dashboard)/page.js
"use client";

import { useEffect, useState } from "react";
import { collection, query, where, getDocs } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useAuth } from "@/context/AuthContext";
import KpiCard from "@/components/dashboard/KpiCard";
import ActivityFeed from "@/components/dashboard/ActivityFeed";
import QuickActions from "@/components/dashboard/QuickActions";
import { DollarSign, Users, Package, ShoppingCart } from "lucide-react";

export default function HomePage() {
  const { profile } = useAuth();
  const [kpis, setKpis] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchKpis() {
      try {
        // Total employees
        let employeeCount = 0;
        try {
          const empSnap = await getDocs(
            query(collection(db, "hr/employees/list"), where("status", "==", "active"))
          );
          employeeCount = empSnap.size;
        } catch {}

        // Low stock alerts
        let lowStock = 0;
        try {
          const stockSnap = await getDocs(collection(db, "inventory/products/list"));
          stockSnap.forEach(doc => {
            const d = doc.data();
            if (d.quantity !== undefined && d.minStock !== undefined && d.quantity < d.minStock) {
              lowStock++;
            }
          });
        } catch {}

        // Open purchase orders
        let openOrders = 0;
        try {
          const poSnap = await getDocs(
            query(collection(db, "procurement/orders/list"), where("status", "==", "pending"))
          );
          openOrders = poSnap.size;
        } catch {}

        setKpis({ employeeCount, lowStock, openOrders });
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    }
    fetchKpis();
  }, []);

  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";

  return (
    <div>
      {/* Greeting */}
      <div className="fade-up" style={{ marginBottom: 24 }}>
        <h2 style={{ fontSize: 22, fontWeight: 700, color: "var(--text-primary)" }}>
          {greeting}, {profile?.name?.split(" ")[0] || "there"} 👋
        </h2>
        <p style={{ fontSize: 13, color: "var(--text-secondary)", marginTop: 4 }}>
          Here's what's happening across your business today.
        </p>
      </div>

      {/* KPI Cards */}
      <div style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
        gap: 16, marginBottom: 24,
      }}>
        <KpiCard
          title="Total Revenue (Month)"
          value="₹0"
          subtitle="No invoices yet"
          icon={DollarSign}
          color="blue"
          loading={loading}
          delay={0}
        />
        <KpiCard
          title="Total Employees"
          value={loading ? "—" : kpis?.employeeCount || 0}
          subtitle="Active headcount"
          icon={Users}
          color="green"
          loading={loading}
          delay={80}
        />
        <KpiCard
          title="Low Stock Alerts"
          value={loading ? "—" : kpis?.lowStock || 0}
          subtitle="Items below minimum"
          icon={Package}
          color="orange"
          loading={loading}
          delay={160}
        />
        <KpiCard
          title="Open Purchase Orders"
          value={loading ? "—" : kpis?.openOrders || 0}
          subtitle="Pending approval"
          icon={ShoppingCart}
          color="red"
          loading={loading}
          delay={240}
        />
      </div>

      {/* Bottom row */}
      <div style={{
        display: "grid",
        gridTemplateColumns: "1fr 320px",
        gap: 16,
      }}
      className="flex-col-mobile"
      >
        <ActivityFeed />
        <QuickActions />
      </div>
    </div>
  );
}