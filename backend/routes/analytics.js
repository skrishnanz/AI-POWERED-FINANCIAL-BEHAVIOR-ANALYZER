const router = require("express").Router();
const Expense = require("../models/Expense");
const Income = require("../models/Income");
const Loan = require("../models/Loan");
const Insurance = require("../models/Insurance");
const Asset = require("../models/Asset");
const Goal = require("../models/Goal");
const Family = require("../models/FamilyMember");

/* ─────────────────────────────────────────────────────────
   GET /api/analytics/:userId
   Returns per-child education spending + category totals
───────────────────────────────────────────────────────── */
router.get("/:userId", async (req, res) => {
  try {
    const { userId } = req.params;

    /* 1. Load all expenses and family members */
    const [expenses, members] = await Promise.all([
      Expense.find({ userId }),
      Family.find({ userId })
    ]);

    /* 2. Per-child spending */
    const children = members.filter(m =>
      ["Son", "Daughter"].includes(m.relation)
    );

    const EDUCATION_CATS = [
      "Tuition Fees", "School Fees", "Transport Fees",
      "Education Other", "Education"
    ];

    const childStats = children.map(child => {
      const linked = expenses.filter(
        e =>
          (e.memberId && e.memberId === String(child._id)) ||
          (!e.memberId && e.member === child.name)
      );
      const eduSpend = linked
        .filter(e => EDUCATION_CATS.includes(e.category))
        .reduce((a, c) => a + c.amount, 0);
      const totalSpend = linked.reduce((a, c) => a + c.amount, 0);
      const profileAnnualCost =
        (child.schoolFees || 0) + (child.tuitionFees || 0) +
        (child.transportFees || 0) + (child.otherExpenses || 0);
      return {
        _id: child._id, name: child.name, relation: child.relation,
        age: child.age, educationLevel: child.educationLevel,
        schoolOrCollege: child.schoolOrCollege,
        schoolFees: child.schoolFees || 0,
        tuitionFees: child.tuitionFees || 0,
        transportFees: child.transportFees || 0,
        otherExpenses: child.otherExpenses || 0,
        profileAnnualCost, trackedEduSpend: eduSpend, totalSpend
      };
    });

    /* 3. Category-wise totals */
    const categoryMap = {};
    expenses.forEach(e => {
      categoryMap[e.category] = (categoryMap[e.category] || 0) + e.amount;
    });

    /* 4. Monthly expense totals */
    const monthlyMap = {};
    expenses.forEach(e => {
      const key = `${new Date(e.date).getFullYear()}-${new Date(e.date).getMonth()}`;
      monthlyMap[key] = (monthlyMap[key] || 0) + e.amount;
    });
    const monthlyTotals = Object.entries(monthlyMap)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([key, amount]) => ({ key, amount }));

    res.json({ childStats, categoryMap, monthlyTotals });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Analytics fetch failed" });
  }
});

/* ─────────────────────────────────────────────────────────
   GET /api/analytics/full/:userId
   Full financial analytics for the Analytics page
   Query params: ?person=&from=YYYY-MM-DD&to=YYYY-MM-DD
───────────────────────────────────────────────────────── */
router.get("/full/:userId", async (req, res) => {
  try {
    const { userId } = req.params;
    const { person, from, to } = req.query;

    let [incomes, expenses, loans, insurances, assets, goals] = await Promise.all([
      Income.find({ userId }).sort({ date: 1 }),
      Expense.find({ userId }).sort({ date: 1 }),
      Loan.find({ userId }),
      Insurance.find({ userId }),
      Asset.find({ userId }),
      Goal.find({ userId })
    ]);

    // Apply person filter
    if (person) {
        expenses = expenses.filter(e => e.member === person || e.memberId === person);
        incomes = incomes.filter(i => i.earnedBy === person || (!i.earnedBy && person === 'Self'));
    }

    // Apply date range filter (from / to)
    if (from || to) {
      const fromDate = from ? new Date(from) : new Date('2000-01-01');
      const toDate   = to   ? new Date(to + 'T23:59:59') : new Date();
      incomes  = incomes.filter(i => { const d = new Date(i.date); return d >= fromDate && d <= toDate; });
      expenses = expenses.filter(e => { const d = new Date(e.date); return d >= fromDate && d <= toDate; });
    }

    /* ── Monthly income & expense trend (last 12 calendar months) ── */
    const MONTH_NAMES = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const now = new Date();
    const monthlyKeys = [];
    for (let i = 11; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      monthlyKeys.push(`${d.getFullYear()}-${d.getMonth()}`);
    }

    const incomeByMonth = {};
    const expenseByMonth = {};
    monthlyKeys.forEach(k => { incomeByMonth[k] = 0; expenseByMonth[k] = 0; });

    incomes.forEach(i => {
      const k = `${new Date(i.date).getFullYear()}-${new Date(i.date).getMonth()}`;
      if (incomeByMonth[k] !== undefined) incomeByMonth[k] += i.amount;
    });
    expenses.forEach(e => {
      const k = `${new Date(e.date).getFullYear()}-${new Date(e.date).getMonth()}`;
      if (expenseByMonth[k] !== undefined) expenseByMonth[k] += e.amount;
    });

    /* Add EMI + insurance to every month */
    // Option: If we filter by person, we might not include EMI/Insurance unless it belongs to them.
    // However, the data model doesn't link Loan/Insurance directly to Members, so we will only include it if NOT filtering (person is null), to prevent inaccurate charts for children.
    const totalEMI = person ? 0 : loans.reduce((a, l) => a + Number(l.emi || 0), 0);
    const monthlyInsurance = person ? 0 : Math.round(insurances.reduce((a, i) => a + Number(i.premium || 0), 0) / 12);

    const monthlyLabels = monthlyKeys.map(k => {
      const [y, m] = k.split("-");
      return `${MONTH_NAMES[Number(m)]} ${y}`;
    });
    const monthlyIncomeSeries = monthlyKeys.map(k => incomeByMonth[k]);
    const monthlyExpenseSeries = monthlyKeys.map(k => expenseByMonth[k] + totalEMI + monthlyInsurance);
    const monthlySavingsSeries = monthlyKeys.map((k, i) => monthlyIncomeSeries[i] - monthlyExpenseSeries[i]);

    /* ── Total summaries ── */
    const totalIncome = incomes.reduce((a, i) => a + i.amount, 0);
    const totalExpense = expenses.reduce((a, e) => a + e.amount, 0);
    const totalEMIAll = totalEMI;
    const totalInsuranceAnnual = person ? 0 : insurances.reduce((a, i) => a + Number(i.premium || 0), 0);
    const totalExpenseFull = totalExpense + totalEMIAll + monthlyInsurance;
    const totalSavings = totalIncome - totalExpenseFull;
    const savingsRatio = totalIncome > 0 ? (totalSavings / totalIncome * 100) : 0;

    /* ── Category map ── */
    const categoryMap = {};
    expenses.forEach(e => {
      categoryMap[e.category] = (categoryMap[e.category] || 0) + e.amount;
    });
    if (totalEMIAll > 0) categoryMap["Loan EMI"] = totalEMIAll;
    if (monthlyInsurance > 0) categoryMap["Insurance"] = monthlyInsurance;

    /* ── Assets ── */
    const totalAssetValue = assets.reduce((a, c) => a + c.currentValue, 0);
    const totalAssetPurchase = assets.reduce((a, c) => a + c.purchaseValue, 0);
    const totalAssetGain = totalAssetValue - totalAssetPurchase;

    /* ── Earner breakdown ── */
    const earnerMap = {};
    incomes.forEach(i => {
      const name = i.earnedBy || "Self";
      earnerMap[name] = (earnerMap[name] || 0) + i.amount;
    });

    /* ── Spender breakdown & Type Split ── */
    const spenderMap = {};
    const typeSplit = { PERSONAL: 0, FAMILY: 0 };
    expenses.forEach(e => {
      // EMI and Insurance aren't in `expenses` array, they are tracked separately in Loans/Insurance
      const name = e.member === 'Self' ? 'Self' : (e.member || "Self");  
      spenderMap[name] = (spenderMap[name] || 0) + e.amount;
      typeSplit[e.type || 'PERSONAL'] = (typeSplit[e.type || 'PERSONAL'] || 0) + e.amount;
    });

    /* ── Goals summary ── */
    const goalsSummary = goals.map(g => ({
      _id: g._id, goalName: g.goalName || g.name, category: g.category,
      targetAmount: g.targetAmount || g.target_amount, currentSavings: g.currentAmount || g.saved_amount,
      priority: g.priority, deadline: g.deadline,
      progress: (g.targetAmount || g.target_amount) > 0
        ? Math.min(100, ((g.currentAmount || g.saved_amount || 0) / (g.targetAmount || g.target_amount)) * 100)
        : 0
    }));
    const completedGoals = goalsSummary.filter(g => g.progress >= 100).length;
    const totalSaved = goals.reduce((acc, g) => acc + (g.currentAmount || g.saved_amount || 0), 0);
    const completionRate = goals.length > 0 ? Math.round((completedGoals / goals.length) * 100) : 0;

    /* ── Income category breakdown ── */
    const incomeCategoryMap = {};
    incomes.forEach(i => {
      const cat = i.category || i.source || 'Other';
      incomeCategoryMap[cat] = (incomeCategoryMap[cat] || 0) + i.amount;
    });

    res.json({
      monthlyLabels, monthlyIncomeSeries, monthlyExpenseSeries, monthlySavingsSeries,
      totalIncome, totalExpense, totalExpenseFull, totalSavings, savingsRatio,
      totalEMI: totalEMIAll, monthlyInsurance, totalInsuranceAnnual,
      categoryMap, incomeCategoryMap, earnerMap, spenderMap, typeSplit,
      assets: assets.map(a => ({ _id: a._id, assetName: a.assetName || a.name, assetType: a.assetType || a.type, purchaseValue: a.purchaseValue || a.purchase_value, currentValue: a.currentValue || a.current_value })),
      totalAssetValue, totalAssetPurchase, totalAssetGain,
      goalsSummary, completedGoals, totalGoals: goals.length,
      totalSaved, completionRate,
      dateRange: { from: from || null, to: to || null }
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Full analytics fetch failed" });
  }
});

module.exports = router;

