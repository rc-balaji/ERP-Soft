// app/dashboard/page.js
"use client";

import { useAuth } from "@/context/AuthContext";
import { logout } from "@/lib/auth";
import { useRouter } from "next/navigation";

export default function DashboardPage() {
  const { profile, role, isAdmin } = useAuth();
  const router = useRouter();

  async function handleLogout() {
    await logout();
    router.push("/login");
  }

  const roleColors = {
    admin: "bg-red-100 text-red-700",
    manager: "bg-yellow-100 text-yellow-700",
    staff: "bg-green-100 text-green-700",
  };

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
            <p className="text-gray-500 text-sm mt-1">Welcome back, {profile?.name}</p>
          </div>
          <button
            onClick={handleLogout}
            className="text-sm text-gray-600 hover:text-red-600 border border-gray-300 px-4 py-2 rounded-lg transition"
          >
            Sign out
          </button>
        </div>

        <div className="bg-white rounded-2xl shadow p-6 mb-6">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-full bg-blue-100 flex items-center justify-center text-xl font-bold text-blue-600">
              {profile?.name?.[0]?.toUpperCase() || "?"}
            </div>
            <div>
              <p className="font-semibold text-gray-900">{profile?.name}</p>
              <p className="text-sm text-gray-500">{profile?.email}</p>
              <span className={`text-xs px-2 py-0.5 rounded-full font-medium mt-1 inline-block capitalize ${roleColors[role] || "bg-gray-100 text-gray-600"}`}>
                {role}
              </span>
            </div>
          </div>
        </div>

        {/* Role-based content */}
        {isAdmin && (
          <div className="bg-red-50 border border-red-100 rounded-xl p-4 text-sm text-red-800">
            🔑 <strong>Admin Panel</strong> — You have full access to all modules, user management, and audit logs.
          </div>
        )}
      </div>
    </div>
  );
}