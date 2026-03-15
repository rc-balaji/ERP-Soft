// context/AuthContext.js
"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { onAuthChange } from "@/lib/auth";
import { getUserProfile } from "@/lib/firestore/users";
import Cookies from "js-cookie";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);      // Firebase Auth user
  const [profile, setProfile] = useState(null); // Firestore profile
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthChange(async (firebaseUser) => {
      if (firebaseUser) {
        setUser(firebaseUser);
        const p = await getUserProfile(firebaseUser.uid);
        setProfile(p);
        if (p) {
          Cookies.set("user-role", p.role, { expires: 7 });
          Cookies.set("user-uid", firebaseUser.uid, { expires: 7 });
        }
      } else {
        setUser(null);
        setProfile(null);
        Cookies.remove("user-role");
        Cookies.remove("user-uid");
      }
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const value = {
    user,
    profile,
    loading,
    role: profile?.role || null,
    isAdmin: profile?.role === "admin",
    isManager: profile?.role === "manager",
    isStaff: profile?.role === "staff",
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}