// lib/firestore/users.js
import {
    doc,
    getDoc,
    setDoc,
    updateDoc,
    collection,
    getDocs,
    query,
    where,
    serverTimestamp,
  } from "firebase/firestore";
  import { db } from "../firebase";
  
  export async function createUserProfile(uid, data) {
    const ref = doc(db, "users", uid);
    const profile = { ...data, uid, createdAt: serverTimestamp() };
    await setDoc(ref, profile);
    return profile;
  }
  
  export async function getUserProfile(uid) {
    const ref = doc(db, "users", uid);
    const snap = await getDoc(ref);
    return snap.exists() ? snap.data() : null;
  }
  
  export async function updateUserRole(uid, role) {
    const ref = doc(db, "users", uid);
    await updateDoc(ref, { role });
  }
  
  export async function updateUserDepartment(uid, department) {
    const ref = doc(db, "users", uid);
    await updateDoc(ref, { department });
  }
  
  export async function updateUserProfile(uid, data) {
    const ref = doc(db, "users", uid);
    await updateDoc(ref, data);
  }
  
  export async function getAllUsers() {
    const snap = await getDocs(collection(db, "users"));
    return snap.docs.map((d) => d.data());
  }
  
  export async function getUsersByDepartment(department) {
    const q = query(collection(db, "users"), where("department", "==", department));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data());
  }