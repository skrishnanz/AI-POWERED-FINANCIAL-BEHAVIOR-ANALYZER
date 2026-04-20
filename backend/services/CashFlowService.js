const Income = require("../models/Income");
const Expense = require("../models/Expense");
const Loan = require("../models/Loan");
const Insurance = require("../models/Insurance");

class CashFlowService {
  async calculateMetrics(userId) {
    const incomes = await Income.find({ userId });
    const expenses = await Expense.find({ userId });
    const loans = await Loan.find({ userId });
    const insurances = await Insurance.find({ userId });

    const totalIncome = incomes.reduce((sum, i) => sum + (i.amount || 0), 0);
    
    // Core accounting rules: EMI interest = expense, premium = expense
    const baseExpense = expenses.reduce((sum, e) => sum + (e.amount || 0), 0);
    const totalEmiHistoryInterest = loans.reduce((sum, l) => {
        return sum + (l.emi_history || []).reduce((ah, h) => ah + (Math.max(0, h.interest_paid || 0)), 0);
    }, 0);
    
    // Simplification for cash flow metrics if relying on the EMI outflow:
    // If we count total outflow vs cash savings:
    const emiOutflow = loans.reduce((sum, l) => sum + (l.emi || 0), 0);
    const premiumOutflow = insurances.reduce((sum, i) => sum + ((i.premium || 0) / 12), 0);

    const totalExpense = baseExpense + emiOutflow + premiumOutflow;
    const netSavings = totalIncome - totalExpense;

    return { totalIncome, totalExpense, netSavings };
  }
}

module.exports = new CashFlowService();
