// lib/firestore/finance.js
import {
    collection, doc, addDoc, getDoc, getDocs, updateDoc,
    query, where, orderBy, serverTimestamp, writeBatch,
    deleteDoc, limit,
  } from "firebase/firestore";
  import { db } from "../firebase";
  
  // ─── INVOICES ───────────────────────────────────────────
  
  export async function createInvoice(data) {
    const { lineItems, ...invoiceData } = data;
  
    // ← Remove hardcoded status: "draft"
    // Use whatever status is passed in from the form
    const ref = await addDoc(collection(db, "invoices"), {
      ...invoiceData,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  
    // Store line items as subcollection
    if (lineItems?.length) {
      const batch = writeBatch(db);
      lineItems.forEach(item => {
        const itemRef = doc(collection(db, "invoices", ref.id, "lineItems"));
        batch.set(itemRef, item);
      });
      await batch.commit();
    }
  
    return ref.id;
  }
  
  export async function getInvoices(filters = {}) {
    let q = query(collection(db, "invoices"), orderBy("createdAt", "desc"));
    if (filters.status) q = query(q, where("status", "==", filters.status));
    const snap = await getDocs(q);
    return snap.docs.map(d => ({ id: d.id, ...d.data() }));
  }
  
  export async function getInvoice(id) {
    const snap = await getDoc(doc(db, "invoices", id));
    if (!snap.exists()) return null;
    const lineSnap = await getDocs(collection(db, "invoices", id, "lineItems"));
    const lineItems = lineSnap.docs.map(d => ({ id: d.id, ...d.data() }));
    return { id: snap.id, ...snap.data(), lineItems };
  }
  
  export async function updateInvoiceStatus(id, status, extra = {}) {
    await updateDoc(doc(db, "invoices", id), {
      status,
      ...extra,
      updatedAt: serverTimestamp(),
    });
  }
  
  export async function deleteInvoice(id) {
    await deleteDoc(doc(db, "invoices", id));
  }
  
  // Generate next invoice number
  export async function getNextInvoiceNumber() {
    const snap = await getDocs(
      query(collection(db, "invoices"), orderBy("createdAt", "desc"), limit(1))
    );
    if (snap.empty) return "INV-2025-001";
    const last = snap.docs[0].data().invoiceNumber || "INV-2025-000";
    const num = parseInt(last.split("-")[2] || "0") + 1;
    return `INV-2025-${String(num).padStart(3, "0")}`;
  }
  
  // ─── EXPENSES ────────────────────────────────────────────
  
  export async function addExpense(data) {
    return await addDoc(collection(db, "expenses"), {
      ...data,
      createdAt: serverTimestamp(),
    });
  }
  
  export async function getExpenses(filters = {}) {
    let q = query(collection(db, "expenses"), orderBy("createdAt", "desc"));
    if (filters.category) q = query(q, where("category", "==", filters.category));
    const snap = await getDocs(q);
    return snap.docs.map(d => ({ id: d.id, ...d.data() }));
  }
  
  export async function updateExpense(id, data) {
    await updateDoc(doc(db, "expenses", id), { ...data, updatedAt: serverTimestamp() });
  }
  
  export async function deleteExpense(id) {
    await deleteDoc(doc(db, "expenses", id));
  }
  
  // ─── ACCOUNTS ────────────────────────────────────────────
  
  export async function getAccounts() {
    const snap = await getDocs(query(collection(db, "accounts"), orderBy("code")));
    return snap.docs.map(d => ({ id: d.id, ...d.data() }));
  }
  
  export async function addAccount(data) {
    return await addDoc(collection(db, "accounts"), {
      ...data,
      createdAt: serverTimestamp(),
    });
  }
  
  // ─── KPI HELPERS ─────────────────────────────────────────
  
  export async function getFinanceKpis() {
    const [invoices, expenses] = await Promise.all([
      getDocs(collection(db, "invoices")),
      getDocs(collection(db, "expenses")),
    ]);
  
    let totalRevenue  = 0;
    let totalPaid     = 0;
    let totalOverdue  = 0;
    let totalPending  = 0;
    let overdueCount  = 0;
    let pendingCount  = 0;
  
    invoices.docs.forEach(d => {
      const inv = d.data();
      const amt = inv.total || 0;
  
      if (inv.status === "paid") {
        totalRevenue += amt;
        totalPaid    += amt;
      }
      if (inv.status === "overdue") {
        totalOverdue += amt;
        overdueCount++;
      }
      if (inv.status === "sent") {
        totalPending += amt;
        pendingCount++;
      }
    });
  
    let totalExpenses = 0;
    expenses.docs.forEach(d => {
      totalExpenses += d.data().amount || 0;
    });
  
    return {
      totalRevenue,
      totalPaid,
      totalOverdue,
      totalPending,
      totalExpenses,
      netProfit: totalRevenue - totalExpenses,
      overdueCount,
      pendingCount,
    };
  }


  // ─── JOURNAL ENTRIES ─────────────────────────────────────

export async function addJournalEntry(data) {
    return await addDoc(collection(db, "journal_entries"), {
      ...data,
      createdAt: serverTimestamp(),
    });
  }
  
  export async function getJournalEntries() {
    const snap = await getDocs(
      query(collection(db, "journal_entries"), orderBy("createdAt", "desc"))
    );
    return snap.docs.map(d => ({ id: d.id, ...d.data() }));
  }
  
  // Auto-post journal entry when invoice is paid
  export async function postInvoiceJournal(invoice) {
    await addJournalEntry({
      date: new Date().toISOString().split("T")[0],
      description: `Payment received — ${invoice.invoiceNumber}`,
      reference: invoice.invoiceNumber,
      type: "invoice_payment",
      entries: [
        { account: "1001", accountName: "Cash & Bank",          type: "debit",  amount: invoice.total },
        { account: "1002", accountName: "Accounts Receivable",  type: "credit", amount: invoice.total },
      ],
    });
  }
  
  // Auto-post journal entry when expense is added
  export async function postExpenseJournal(expense) {
    await addJournalEntry({
      date: expense.date || new Date().toISOString().split("T")[0],
      description: `Expense — ${expense.description}`,
      reference: expense.category,
      type: "expense",
      entries: [
        { account: "5002", accountName: "Operating Expenses", type: "debit",  amount: expense.amount },
        { account: "1001", accountName: "Cash & Bank",        type: "credit", amount: expense.amount },
      ],
    });
  }
  
  // ─── PAYMENTS ────────────────────────────────────────────
  
  export async function recordPayment(invoiceId, paymentData) {
    // Add payment record
    await addDoc(collection(db, "invoices", invoiceId, "payments"), {
      ...paymentData,
      createdAt: serverTimestamp(),
    });
    // Update invoice status
    await updateDoc(doc(db, "invoices", invoiceId), {
      status: "paid",
      paidAt: serverTimestamp(),
      paidAmount: paymentData.amount,
      paymentMethod: paymentData.method,
      updatedAt: serverTimestamp(),
    });
  }
  
  export async function getPayments(invoiceId) {
    const snap = await getDocs(
      collection(db, "invoices", invoiceId, "payments")
    );
    return snap.docs.map(d => ({ id: d.id, ...d.data() }));
  }
  
  // ─── BALANCE SHEET ───────────────────────────────────────
  
  export async function getBalanceSheetData() {
    const [invoices, expenses, accounts] = await Promise.all([
      getDocs(collection(db, "invoices")),
      getDocs(collection(db, "expenses")),
      getDocs(collection(db, "accounts")),
    ]);
  
    // Assets
    const cashReceived = invoices.docs
      .filter(d => d.data().status === "paid")
      .reduce((s, d) => s + (d.data().total || 0), 0);
  
    const accountsReceivable = invoices.docs
      .filter(d => ["sent", "overdue"].includes(d.data().status))
      .reduce((s, d) => s + (d.data().total || 0), 0);
  
    // Liabilities
    const totalExpenses = expenses.docs
      .reduce((s, d) => s + (d.data().amount || 0), 0);
  
    // Equity
    const netProfit = cashReceived - totalExpenses;
  
    return {
      assets: {
        cash: cashReceived,
        accountsReceivable,
        totalAssets: cashReceived + accountsReceivable,
      },
      liabilities: {
        accountsPayable: totalExpenses * 0.3, // unpaid portion estimate
        taxPayable: cashReceived * 0.18,
        totalLiabilities: totalExpenses * 0.3 + cashReceived * 0.18,
      },
      equity: {
        retainedEarnings: netProfit,
        totalEquity: netProfit,
      },
    };
  }
  
  // ─── GST REPORT ──────────────────────────────────────────
  
  export async function getGSTReport() {
    const snap = await getDocs(collection(db, "invoices"));
    const invoices = snap.docs.map(d => ({ id: d.id, ...d.data() }));
  
    const paid    = invoices.filter(i => i.status === "paid");
    const sent    = invoices.filter(i => i.status === "sent");
    const overdue = invoices.filter(i => i.status === "overdue");
  
    function calcGST(list) {
      return list.reduce((acc, inv) => {
        const taxable = (inv.subtotal || 0) - (inv.discountAmt || 0);
        const gst     = inv.taxAmt || 0;
        const cgst    = gst / 2;
        const sgst    = gst / 2;
        return {
          taxable:  acc.taxable  + taxable,
          gst:      acc.gst      + gst,
          cgst:     acc.cgst     + cgst,
          sgst:     acc.sgst     + sgst,
          total:    acc.total    + (inv.total || 0),
          count:    acc.count    + 1,
        };
      }, { taxable: 0, gst: 0, cgst: 0, sgst: 0, total: 0, count: 0 });
    }
  
    // Group by GST rate
    const byRate = {};
    invoices.forEach(inv => {
      const rate = inv.taxRate || 0;
      if (!byRate[rate]) byRate[rate] = { rate, taxable: 0, gst: 0, count: 0 };
      byRate[rate].taxable += (inv.subtotal || 0) - (inv.discountAmt || 0);
      byRate[rate].gst     += inv.taxAmt || 0;
      byRate[rate].count   += 1;
    });
  
    return {
      gstr1: calcGST(paid),       // Output tax (collected)
      gstr3b: {
        outputTax:  calcGST(paid).gst,
        inputCredit: 0,           // Would come from purchase invoices
        netPayable:  calcGST(paid).gst,
      },
      pending:  calcGST(sent),
      overdue:  calcGST(overdue),
      byRate:   Object.values(byRate).sort((a, b) => a.rate - b.rate),
      allInvoices: invoices,
    };
  }


  // Add to lib/firestore/finance.js

export async function getMonthlyChartData() {
  const [invoicesSnap, expensesSnap] = await Promise.all([
    getDocs(collection(db, "invoices")),
    getDocs(collection(db, "expenses")),
  ]);

  const months = ["Sep","Oct","Nov","Dec","Jan","Feb","Mar"];
  const monthMap = {
    "2024-09": 0, "2024-10": 1, "2024-11": 2, "2024-12": 3,
    "2025-01": 4, "2025-02": 5, "2025-03": 6,
  };

  const revenue  = new Array(7).fill(0);
  const expenses = new Array(7).fill(0);
  const cgst     = new Array(7).fill(0);
  const sgst     = new Array(7).fill(0);

  // Invoice status counts
  const statusCount = { paid: 0, sent: 0, overdue: 0, draft: 0 };

  invoicesSnap.docs.forEach(d => {
    const inv = d.data();
    const key = inv.issueDate?.slice(0, 7);
    const idx = monthMap[key];

    if (inv.status) statusCount[inv.status] = (statusCount[inv.status] || 0) + 1;

    if (idx !== undefined && inv.status === "paid") {
      revenue[idx]  += inv.total   || 0;
      cgst[idx]     += (inv.taxAmt || 0) / 2;
      sgst[idx]     += (inv.taxAmt || 0) / 2;
    }
  });

  expensesSnap.docs.forEach(d => {
    const exp = d.data();
    const key = exp.date?.slice(0, 7);
    const idx = monthMap[key];
    if (idx !== undefined) expenses[idx] += exp.amount || 0;
  });

  const profit = revenue.map((r, i) => r - expenses[i]);

  // Expense by category
  const catMap = {};
  expensesSnap.docs.forEach(d => {
    const { category, amount } = d.data();
    catMap[category] = (catMap[category] || 0) + (amount || 0);
  });
  const sortedCats = Object.entries(catMap).sort((a, b) => b[1] - a[1]);

  return {
    monthly: { labels: months, revenue, expenses, profit },
    gst:     { labels: months, cgst, sgst },
    status:  { labels: Object.keys(statusCount), values: Object.values(statusCount) },
    expenseByCategory: {
      labels: sortedCats.map(([k]) => k),
      values: sortedCats.map(([, v]) => v),
    },
  };
}