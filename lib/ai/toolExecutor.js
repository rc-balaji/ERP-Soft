// lib/ai/toolExecutor.js
import {
    collection, getDocs, query,
    where, orderBy, limit as firestoreLimit,
  } from "firebase/firestore";
  import { db } from "@/lib/firebase";
  
  // ─── HELPERS ──────────────────────────────────────────────
  
  function inDateRange(dateStr, from, to) {
    if (!dateStr) return true;
    const d = new Date(dateStr);
    if (from && d < new Date(from)) return false;
    if (to   && d > new Date(to))   return false;
    return true;
  }
  
  // Uses actual latest date in DB — not today
  function getPeriodDates(period) {
    const ref = new Date("2025-03-31"); // End of seed data
    const map = {
      last_week:     new Date(ref - 7   * 864e5).toISOString().split("T")[0],
      last_2_weeks:  new Date(ref - 14  * 864e5).toISOString().split("T")[0],
      last_month:    new Date(ref - 30  * 864e5).toISOString().split("T")[0],
      last_3_months: new Date(ref - 90  * 864e5).toISOString().split("T")[0],
      last_6_months: new Date(ref - 180 * 864e5).toISOString().split("T")[0],
      all_time:      "2024-01-01",
    };
    return {
      from: map[period] || map.all_time,
      to:   "2025-03-31",
    };
  }
  
  // ─── TOOLS ────────────────────────────────────────────────
  
  async function get_invoices({ status, dateFrom, dateTo, customer, limit: lim = 200 }) {
    const snap = await getDocs(
      query(collection(db, "invoices"), orderBy("createdAt", "desc"))
    );
    let data = snap.docs.map(d => ({ id: d.id, ...d.data() }));
  
    if (status && status !== "all") data = data.filter(i => i.status === status);
    if (dateFrom || dateTo)         data = data.filter(i => inDateRange(i.issueDate, dateFrom, dateTo));
    if (customer)                   data = data.filter(i => i.customerName?.toLowerCase().includes(customer.toLowerCase()));
  
    console.log(`📋 get_invoices: ${data.length} results (status=${status}, from=${dateFrom}, to=${dateTo})`);
  
    return data.slice(0, lim).map(inv => ({
      invoiceNumber: inv.invoiceNumber,
      customerName:  inv.customerName,
      total:         inv.total,
      status:        inv.status,
      issueDate:     inv.issueDate,
      dueDate:       inv.dueDate,
      taxAmt:        inv.taxAmt,
      taxRate:       inv.taxRate,
      subtotal:      inv.subtotal,
      paidAt:        inv.paidAt,
      paymentMethod: inv.paymentMethod,
    }));
  }
  
  async function get_expenses({ category, dateFrom, dateTo, limit: lim = 200 }) {
    const snap = await getDocs(
      query(collection(db, "expenses"), orderBy("createdAt", "desc"))
    );
    let data = snap.docs.map(d => ({ id: d.id, ...d.data() }));
  
    if (category && category !== "all") data = data.filter(e => e.category === category);
    if (dateFrom || dateTo)             data = data.filter(e => inDateRange(e.date, dateFrom, dateTo));
  
    console.log(`💸 get_expenses: ${data.length} results (category=${category})`);
  
    return data.slice(0, lim).map(e => ({
      description: e.description,
      amount:      e.amount,
      category:    e.category,
      date:        e.date,
    }));
  }
  
  async function get_financial_summary({ period = "all_time" }) {
    const [invSnap, expSnap] = await Promise.all([
      getDocs(collection(db, "invoices")),
      getDocs(collection(db, "expenses")),
    ]);
  
    // Find actual data date range from DB
    const allDates = [
      ...invSnap.docs.map(d => d.data().issueDate),
      ...expSnap.docs.map(d => d.data().date),
    ].filter(Boolean).sort();
  
    const dataStart = allDates[0]                    || "2024-09-01";
    const dataEnd   = allDates[allDates.length - 1]  || "2025-03-31";
  
    // Calculate period relative to actual data end
    function getPeriodFromData(period, dataEnd) {
      const end = new Date(dataEnd);
      const map = {
        last_week:     new Date(end - 7   * 864e5),
        last_2_weeks:  new Date(end - 14  * 864e5),
        last_month:    new Date(end - 30  * 864e5),
        last_3_months: new Date(end - 90  * 864e5),
        last_6_months: new Date(end - 180 * 864e5),
        all_time:      new Date(dataStart),
      };
      return {
        from: (map[period] || map.all_time).toISOString().split("T")[0],
        to:   dataEnd,
      };
    }
  
    const { from, to } = getPeriodFromData(period, dataEnd);
  
    const invoices = invSnap.docs.map(d => d.data()).filter(i => inDateRange(i.issueDate, from, to));
    const expenses = expSnap.docs.map(d => d.data()).filter(e => inDateRange(e.date,      from, to));
  
    const revenue  = invoices.filter(i => i.status === "paid")   .reduce((s, i) => s + (i.total  || 0), 0);
    const pending  = invoices.filter(i => i.status === "sent")   .reduce((s, i) => s + (i.total  || 0), 0);
    const overdue  = invoices.filter(i => i.status === "overdue").reduce((s, i) => s + (i.total  || 0), 0);
    const totalExp = expenses.reduce((s, e) => s + (e.amount || 0), 0);
    const totalGST = invoices.filter(i => i.status === "paid").reduce((s, i) => s + (i.taxAmt || 0), 0);
  
    const statusCount = { paid: 0, sent: 0, overdue: 0, draft: 0 };
    invoices.forEach(i => {
      if (statusCount[i.status] !== undefined) statusCount[i.status]++;
    });
  
    console.log(`📊 get_financial_summary: period=${period}, from=${from}, to=${to}`);
    console.log(`   Revenue=₹${revenue.toLocaleString()}, Expenses=₹${totalExp.toLocaleString()}`);
  
    return {
      period,
      from,
      to,
      dataStart,
      dataEnd,
      totalRevenue:        revenue,
      totalExpenses:       totalExp,
      netProfit:           revenue - totalExp,
      profitMargin:        revenue > 0 ? ((revenue - totalExp) / revenue * 100).toFixed(1) : 0,
      pendingReceivables:  pending,
      overdueAmount:       overdue,
      totalGSTCollected:   totalGST,
      invoiceCounts:       statusCount,
      totalInvoices:       invoices.length,
      totalExpenseEntries: expenses.length,
      avgInvoiceValue:     statusCount.paid > 0 ? Math.round(revenue / statusCount.paid) : 0,
      collectionRate:      invoices.length > 0 ? ((statusCount.paid / invoices.length) * 100).toFixed(1) : 0,
    };
  }
  
  async function get_monthly_breakdown({ months: numMonths = 7 }) {
    const [invSnap, expSnap] = await Promise.all([
      getDocs(collection(db, "invoices")),
      getDocs(collection(db, "expenses")),
    ]);
  
    // CRITICAL: Use actual dates from DB, NOT today
    const allDates = [
      ...invSnap.docs.map(d => d.data().issueDate),
      ...expSnap.docs.map(d => d.data().date),
    ].filter(Boolean).sort();
  
    if (allDates.length === 0) {
      console.warn("⚠️ get_monthly_breakdown: No dates found in DB");
      return [];
    }
  
    const earliestDate = new Date(allDates[0]);
    const latestDate   = new Date(allDates[allDates.length - 1]);
  
    console.log(`📅 get_monthly_breakdown: data range ${allDates[0]} → ${allDates[allDates.length - 1]}`);
  
    // Build month buckets from actual data range
    const buckets = {};
    const cur = new Date(earliestDate.getFullYear(), earliestDate.getMonth(), 1);
  
    while (cur <= latestDate) {
      const key   = cur.toISOString().slice(0, 7);
      const label = cur.toLocaleString("default", { month: "short", year: "2-digit" });
      buckets[key] = {
        key,
        label,
        revenue:      0,
        expenses:     0,
        gst:          0,
        invoiceCount: 0,
      };
      cur.setMonth(cur.getMonth() + 1);
    }
  
    // Fill revenue from paid invoices
    invSnap.docs.forEach(d => {
      const inv = d.data();
      const key = inv.issueDate?.slice(0, 7);
      if (!buckets[key]) return;
      if (inv.status === "paid") {
        buckets[key].revenue      += inv.total  || 0;
        buckets[key].gst          += inv.taxAmt || 0;
        buckets[key].invoiceCount += 1;
      }
    });
  
    // Fill expenses
    expSnap.docs.forEach(d => {
      const exp = d.data();
      const key = exp.date?.slice(0, 7);
      if (buckets[key]) {
        buckets[key].expenses += exp.amount || 0;
      }
    });
  
    const allBuckets = Object.values(buckets).map(b => ({
      key:          b.key,
      label:        b.label,
      revenue:      Math.round(b.revenue),
      expenses:     Math.round(b.expenses),
      gst:          Math.round(b.gst),
      invoiceCount: b.invoiceCount,
      profit:       Math.round(b.revenue - b.expenses),
      profitMargin: b.revenue > 0
        ? ((b.revenue - b.expenses) / b.revenue * 100).toFixed(1)
        : "0",
    }));
  
    console.log(`📊 Monthly buckets built: ${allBuckets.length} months`);
    allBuckets.forEach(b => console.log(`   ${b.label}: rev=₹${b.revenue.toLocaleString()}, exp=₹${b.expenses.toLocaleString()}`));
  
    return numMonths ? allBuckets.slice(-numMonths) : allBuckets;
  }
  
  async function get_customer_analysis({ sortBy = "revenue", limit: lim = 10 }) {
    const snap      = await getDocs(collection(db, "invoices"));
    const customers = {};
  
    snap.docs.forEach(d => {
      const inv  = d.data();
      const name = inv.customerName || "Unknown";
      if (!customers[name]) {
        customers[name] = {
          name,
          revenue:         0,
          invoices:        0,
          overdue:         0,
          pending:         0,
          paid:            0,
          avgPaymentDays:  [],
        };
      }
      customers[name].invoices++;
      if (inv.status === "paid") {
        customers[name].revenue += inv.total || 0;
        customers[name].paid++;
        if (inv.paidAt && inv.issueDate) {
          const days = Math.round((new Date(inv.paidAt) - new Date(inv.issueDate)) / 864e5);
          if (days >= 0) customers[name].avgPaymentDays.push(days);
        }
      }
      if (inv.status === "overdue") customers[name].overdue  += inv.total || 0;
      if (inv.status === "sent")    customers[name].pending  += inv.total || 0;
    });
  
    const sorted = Object.values(customers)
      .map(c => ({
        ...c,
        avgPaymentDays: c.avgPaymentDays.length > 0
          ? Math.round(c.avgPaymentDays.reduce((s, d) => s + d, 0) / c.avgPaymentDays.length)
          : null,
      }))
      .sort((a, b) => {
        if (sortBy === "overdue_amount") return b.overdue  - a.overdue;
        if (sortBy === "invoice_count")  return b.invoices - a.invoices;
        return b.revenue - a.revenue;
      })
      .slice(0, lim);
  
    console.log(`👥 get_customer_analysis: ${sorted.length} customers (sortBy=${sortBy})`);
    return sorted;
  }
  
  async function get_expense_analysis({ period = "all_time" }) {
    const { from, to } = getPeriodDates(period);
    const snap         = await getDocs(collection(db, "expenses"));
    const data         = snap.docs.map(d => d.data()).filter(e => inDateRange(e.date, from, to));
  
    const catMap = {};
    let total    = 0;
    data.forEach(e => {
      catMap[e.category] = (catMap[e.category] || 0) + (e.amount || 0);
      total += e.amount || 0;
    });
  
    console.log(`💸 get_expense_analysis: period=${period}, total=₹${total.toLocaleString()}`);
  
    return {
      period, from, to, total,
      byCategory: Object.entries(catMap)
        .sort((a, b) => b[1] - a[1])
        .map(([category, amount]) => ({
          category,
          amount,
          percentage: total > 0 ? ((amount / total) * 100).toFixed(1) : 0,
        })),
    };
  }
  
  async function get_overdue_analysis() {
    const snap  = await getDocs(collection(db, "invoices"));
    const today = new Date("2025-03-31"); // Use data end date, not today
  
    const invoices = snap.docs
      .map(d => ({ id: d.id, ...d.data() }))
      .filter(i => i.status === "overdue")
      .map(inv => {
        const days = inv.dueDate
          ? Math.floor((today - new Date(inv.dueDate)) / 864e5)
          : 0;
        return { ...inv, daysOverdue: Math.max(0, days) };
      })
      .sort((a, b) => b.daysOverdue - a.daysOverdue);
  
    const buckets = {
      "0-15 days":  0,
      "16-30 days": 0,
      "31-60 days": 0,
      "60+ days":   0,
    };
  
    invoices.forEach(inv => {
      if      (inv.daysOverdue <= 15) buckets["0-15 days"]  += inv.total || 0;
      else if (inv.daysOverdue <= 30) buckets["16-30 days"] += inv.total || 0;
      else if (inv.daysOverdue <= 60) buckets["31-60 days"] += inv.total || 0;
      else                            buckets["60+ days"]   += inv.total || 0;
    });
  
    console.log(`⚠️ get_overdue_analysis: ${invoices.length} overdue invoices`);
  
    return {
      totalOverdue: invoices.reduce((s, i) => s + (i.total || 0), 0),
      count:        invoices.length,
      agingBuckets: buckets,
      invoices:     invoices.map(i => ({
        invoiceNumber: i.invoiceNumber,
        customerName:  i.customerName,
        total:         i.total,
        dueDate:       i.dueDate,
        daysOverdue:   i.daysOverdue,
      })),
    };
  }
  
  async function get_cashflow_forecast() {
    const [invSnap, expSnap] = await Promise.all([
      getDocs(collection(db, "invoices")),
      getDocs(collection(db, "expenses")),
    ]);
  
    // Last 3 months of expense data
    const threeMonthsAgo = "2024-12-31";
    const recentExp = expSnap.docs
      .map(d => d.data())
      .filter(e => inDateRange(e.date, threeMonthsAgo, "2025-03-31"));
  
    const avgMonthlyExp = recentExp.reduce((s, e) => s + (e.amount || 0), 0) / 3;
  
    // Pending invoices
    const pending = invSnap.docs
      .map(d => d.data())
      .filter(i => i.status === "sent" || i.status === "overdue");
  
    const expectedCollection = pending.reduce((s, i) => s + (i.total || 0), 0) * 0.65;
  
    // Historical avg monthly revenue
    const paidInvoices    = invSnap.docs.map(d => d.data()).filter(i => i.status === "paid");
    const avgMonthlyRev   = paidInvoices.reduce((s, i) => s + (i.total || 0), 0) / 7;
  
    console.log(`🔮 get_cashflow_forecast: avgRev=₹${Math.round(avgMonthlyRev).toLocaleString()}`);
  
    return {
      forecastRevenue:      Math.round(avgMonthlyRev),
      forecastExpenses:     Math.round(avgMonthlyExp),
      forecastProfit:       Math.round(avgMonthlyRev - avgMonthlyExp),
      expectedCollections:  Math.round(expectedCollection),
      pendingCount:         pending.length,
      pendingTotal:         pending.reduce((s, i) => s + (i.total || 0), 0),
      confidence:           "medium",
      basedOnMonths:        7,
    };
  }
  
  async function get_journal_entries({ type, dateFrom, dateTo }) {
    const snap = await getDocs(
      query(collection(db, "journal_entries"), orderBy("createdAt", "desc"))
    );
    let data = snap.docs.map(d => ({ id: d.id, ...d.data() }));
  
    if (type && type !== "all") data = data.filter(e => e.type === type);
    if (dateFrom || dateTo)     data = data.filter(e => inDateRange(e.date, dateFrom, dateTo));
  
    console.log(`📖 get_journal_entries: ${data.length} entries (type=${type})`);
    return data.slice(0, 50);
  }
  
  // ─── TOOL ROUTER ──────────────────────────────────────────
  
  export async function executeTool(name, params) {
    const tools = {
      get_invoices,
      get_expenses,
      get_financial_summary,
      get_monthly_breakdown,
      get_customer_analysis,
      get_expense_analysis,
      get_overdue_analysis,
      get_cashflow_forecast,
      get_journal_entries,
    };
  
    const fn = tools[name];
    if (!fn) throw new Error(`Unknown tool: ${name}`);
  
    return await fn(params || {});
  }