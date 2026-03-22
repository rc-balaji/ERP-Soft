// lib/firestore/overdue.js
import {
    collection, getDocs, updateDoc,
    doc, query, where, serverTimestamp,
  } from "firebase/firestore";
  import { db } from "../firebase";
  
  // Run this on app load + on Finance page load
  export async function checkAndMarkOverdueInvoices() {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
  
    try {
      // Get all "sent" invoices
      const q = query(
        collection(db, "invoices"),
        where("status", "==", "sent")
      );
      const snap = await getDocs(q);
  
      const overdueUpdates = [];
  
      snap.docs.forEach(docSnap => {
        const inv = docSnap.data();
        if (!inv.dueDate) return;
  
        const due = new Date(inv.dueDate);
        due.setHours(0, 0, 0, 0);
  
        if (due < today) {
          overdueUpdates.push(
            updateDoc(doc(db, "invoices", docSnap.id), {
              status: "overdue",
              markedOverdueAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            })
          );
        }
      });
  
      if (overdueUpdates.length > 0) {
        await Promise.all(overdueUpdates);
        console.log(`✅ Marked ${overdueUpdates.length} invoice(s) as overdue`);
      }
  
      return overdueUpdates.length;
    } catch (e) {
      console.error("Overdue check failed:", e);
      return 0;
    }
  }
  
  // Get overdue summary for KPI
  export async function getOverdueSummary() {
    const q = query(
      collection(db, "invoices"),
      where("status", "==", "overdue")
    );
    const snap = await getDocs(q);
    const invoices = snap.docs.map(d => ({ id: d.id, ...d.data() }));
  
    const totalAmount = invoices.reduce((s, i) => s + (i.total || 0), 0);
    const count = invoices.length;
  
    // Days overdue per invoice
    const today = new Date();
    const withDays = invoices.map(inv => {
      const due = new Date(inv.dueDate);
      const daysOverdue = Math.floor((today - due) / (1000 * 60 * 60 * 24));
      return { ...inv, daysOverdue };
    });
  
    return { totalAmount, count, invoices: withDays };
  }