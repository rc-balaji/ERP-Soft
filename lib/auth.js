// lib/auth.js
import {
    signInWithEmailAndPassword,
    createUserWithEmailAndPassword,
    signInWithPopup,
    GoogleAuthProvider,
    signOut,
    sendPasswordResetEmail,
    onAuthStateChanged,
  } from "firebase/auth";
  import { auth } from "./firebase";
  import { createUserProfile, getUserProfile } from "./firestore/users";
  import Cookies from "js-cookie";
  
  const googleProvider = new GoogleAuthProvider();
  
  // Email + Password Login
  export async function loginWithEmail(email, password) {
    const result = await signInWithEmailAndPassword(auth, email, password);
    const profile = await getUserProfile(result.user.uid);
    if (profile) {
      Cookies.set("user-role", profile.role, { expires: 7 });
      Cookies.set("user-uid", result.user.uid, { expires: 7 });
      await logAudit(result.user.uid, "email_login");
    }
    return { user: result.user, profile };
  }
  
  // Email + Password Register
  export async function registerWithEmail(email, password, name) {
    const result = await createUserWithEmailAndPassword(auth, email, password);
    const profile = await createUserProfile(result.user.uid, {
      name,
      email,
      role: "staff",
      department: "",
      avatar: "",
      createdAt: new Date(),
    });
    Cookies.set("user-role", "staff", { expires: 7 });
    Cookies.set("user-uid", result.user.uid, { expires: 7 });
    return { user: result.user, profile };
  }
  
  // Google SSO
  export async function loginWithGoogle() {
    const result = await signInWithPopup(auth, googleProvider);
    let profile = await getUserProfile(result.user.uid);
    if (!profile) {
      profile = await createUserProfile(result.user.uid, {
        name: result.user.displayName || "",
        email: result.user.email || "",
        role: "staff",
        department: "",
        avatar: result.user.photoURL || "",
        createdAt: new Date(),
      });
    }
    Cookies.set("user-role", profile.role, { expires: 7 });
    Cookies.set("user-uid", result.user.uid, { expires: 7 });
    await logAudit(result.user.uid, "google_login");
    return { user: result.user, profile };
  }
  
  // Logout
  export async function logout() {
    if (auth.currentUser) {
      await logAudit(auth.currentUser.uid, "logout");
    }
    await signOut(auth);
    Cookies.remove("user-role");
    Cookies.remove("user-uid");
  }
  
  // Password Reset
  export async function resetPassword(email) {
    await sendPasswordResetEmail(auth, email);
  }
  
  // Auth state observer
  export function onAuthChange(callback) {
    return onAuthStateChanged(auth, callback);
  }
  
  // Audit log helper
  async function logAudit(uid, action) {
    try {
      const { addDoc, collection, serverTimestamp } = await import("firebase/firestore");
      const { db } = await import("./firebase");
      await addDoc(collection(db, "audit_logs"), {
        uid,
        action,
        timestamp: serverTimestamp(),
        userAgent: typeof window !== "undefined" ? navigator.userAgent : "",
      });
    } catch (e) {
      console.error("Audit log failed:", e);
    }
  }