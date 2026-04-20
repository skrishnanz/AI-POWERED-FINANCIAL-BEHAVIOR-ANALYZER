const router = require('express').Router();
const Income = require('../models/Income');
const Expense = require('../models/Expense');
const Loan = require('../models/Loan');
const Insurance = require('../models/Insurance');
const Budget = require('../models/Budget');
const aiService = require('../services/AIService');


router.get('/monthly/:userId', async (req, res) => {
    try {
        const userId = req.params.userId;
        const month = parseInt(req.query.month); // 1-12
        const year = parseInt(req.query.year);

        if (!userId || isNaN(month) || isNaN(year)) {
             return res.status(400).json({ error: 'Missing parameters month and year' });
        }

        // Fetch user data
        const incomes = await Income.find({ userId });
        const expenses = await Expense.find({ userId });
        const loans = await Loan.find({ userId });
        // The user's prompt mentions "Insurance", but not all models map to exact names. Let's assume Insurance model is correct as per typical.
        const insurances = await Insurance.find({ userId });

        // Filter by month/year for incomes and expenses
        const filteredIncomes = incomes.filter(i => {
             const d = new Date(i.date);
             return d.getMonth() + 1 === month && d.getFullYear() === year;
        });

        const filteredExpenses = expenses.filter(e => {
             const d = new Date(e.date);
             return d.getMonth() + 1 === month && d.getFullYear() === year;
        });

        // 3. AUTO INCOME SECTION
        const groupedIncome = {};
        filteredIncomes.forEach(inc => {
            const key = `${inc.source} (${inc.earnedBy || 'Self'})`;
            groupedIncome[key] = (groupedIncome[key] || 0) + inc.amount;
        });
        const incomeArray = Object.keys(groupedIncome).map(desc => ({ description: desc, amount: groupedIncome[desc] }));

        // 4. AUTO EXPENSE CLASSIFICATION
        const fixedCategories = ["Rent", "Loan EMI", "Insurance", "Education"];
        const fixedExpenses = [];
        const variableExpenses = [];

        filteredExpenses.forEach(exp => {
           const desc = `${exp.category} (${exp.paidBy || 'Self'})`;
           const item = { 
               description: desc, 
               date: exp.date, 
               amount: exp.amount 
           };
           
           if (fixedCategories.includes(exp.category)) {
               fixedExpenses.push(item);
           } else {
               variableExpenses.push(item);
           }
        });

        // 6. INCLUDE LOAN + INSURANCE
        loans.forEach(loan => {
            fixedExpenses.push({
               description: `Loan EMI - ${loan.loanType || loan.lender || 'Bank'}`,
               date: new Date(year, month - 1, 1).toISOString(),
               amount: loan.emi || 0
            });
        });
        
        insurances.forEach(ins => {
            fixedExpenses.push({
               description: `Insurance - ${ins.policyType || ins.provider || 'Provider'}`,
               date: new Date(year, month - 1, 1).toISOString(),
               amount: ins.premium || 0 
            });
        });

        // 7. OVERVIEW SECTION
        const totalIncome = incomeArray.reduce((acc, curr) => acc + curr.amount, 0);
        const totalFixed = fixedExpenses.reduce((acc, curr) => acc + curr.amount, 0);
        const totalVariable = variableExpenses.reduce((acc, curr) => acc + curr.amount, 0);
        const totalExpense = totalFixed + totalVariable;
        const savings = totalIncome - totalExpense;

        // 9. NOTES SECTION — instant deterministic analysis (no AI wait)
        let aiNotes;
        const savingsRatio = totalIncome > 0 ? ((savings / totalIncome) * 100).toFixed(1) : 0;
        if (savings > totalIncome * 0.2) {
            aiNotes = `Excellent! Your savings of Rs. ${savings.toLocaleString()} represent ${savingsRatio}% of income — well above the 20% target. Consider directing the surplus into SIP investments or building your emergency fund.`;
        } else if (savings > 0) {
            aiNotes = `You saved Rs. ${savings.toLocaleString()} this month (${savingsRatio}% of income). Try to push this above 20% by reviewing variable expenses of Rs. ${totalVariable.toLocaleString()}.`;
        } else {
            aiNotes = `Your expenses of Rs. ${totalExpense.toLocaleString()} exceed your income by Rs. ${Math.abs(savings).toLocaleString()}. Prioritise reducing variable spending (currently Rs. ${totalVariable.toLocaleString()}) and review fixed commitments.`;
        }

        res.json({
           income: incomeArray,
           fixedExpenses,
           variableExpenses,
           totalIncome,
           totalExpense,
           savings,
           notes: aiNotes
        });

    } catch(err) {
        console.error(err);
        res.status(500).json({ error: "Failed to generate monthly budget" });
    }
});

// POST /api/budget - Set or updating a budget
router.post('/', async (req, res) => {
    try {
        const { userId, month, year, category, budgetAmount } = req.body;
        if (!userId || !month || !year || !category || budgetAmount === undefined) {
             return res.status(400).json({ error: "Missing required fields" });
        }
        const updated = await Budget.findOneAndUpdate(
             { userId, month, year, category },
             { budgetAmount },
             { upsert: true, new: true }
        );
        res.json(updated);
    } catch(err) {
        console.error("Set budget error", err);
        res.status(500).json({ error: "Failed to set budget" });
    }
});

// GET /api/budget/compare/:userId - Compare Budget vs Actual
router.get('/compare/:userId', async (req, res) => {
    try {
        const userId = req.params.userId;
        const month = parseInt(req.query.month);
        const year = parseInt(req.query.year);

        if (!userId || isNaN(month) || isNaN(year)) {
             return res.status(400).json({ error: "Missing parameters" });
        }

        const budgets = await Budget.find({ userId, month, year });
        const expenses = await Expense.find({ userId });
        
        const monthlyExpenses = expenses.filter(e => {
             const d = new Date(e.date);
             return d.getMonth() + 1 === month && d.getFullYear() === year;
        });

        const categorySums = {};
        monthlyExpenses.forEach(e => {
             categorySums[e.category] = (categorySums[e.category] || 0) + e.amount;
        });

        const allCategories = new Set([...budgets.map(b=>b.category), ...Object.keys(categorySums)]);
        const comparison = [];

        allCategories.forEach(cat => {
             const b = budgets.find(b=>b.category === cat);
             const budgetAmount = b ? b.budgetAmount : 0;
             const actualAmount = categorySums[cat] || 0;
             
             let status = "UNDER BUDGET";
             if(actualAmount > budgetAmount) {
                 status = actualAmount > (budgetAmount * 1.2) ? "CRITICAL" : "OVERSPENT";
             } else if (actualAmount === budgetAmount && budgetAmount > 0) {
                 status = "AT BUDGET";
             }
             
             comparison.push({
                 category: cat,
                 budget: budgetAmount,
                 actual: actualAmount,
                 status
             });
        });

        res.json(comparison);
    } catch(err) {
        console.error("Budget compare error", err);
        res.status(500).json({ error: "Failed to compare budget" });
    }
});

module.exports = router;
