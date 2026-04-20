const aiService    = require("../services/AIService");
const assetService = require("../services/AssetService");
const Income       = require("../models/Income");
const Expense      = require("../models/Expense");
const Loan         = require("../models/Loan");
const Insurance    = require("../models/Insurance");
const Goal         = require("../models/Goal");

/* ────────────────────────────────────────────────────────
   POST /api/ai/advisor
   Returns structured { score, problems, recommendations, insights }
   NEVER throws — always returns a response.
──────────────────────────────────────────────────────── */
exports.getAdvisorInsights = async (req, res) => {
  try {
    console.log("CONTROLLER ACTIVE");
    const body = req.body;
    const data = {
      incomes:    body.incomes    || body.income    || [],
      expenses:   body.expenses   || [],
      loans:      body.loans      || [],
      insurances: body.insurances || body.insurance || [],
      goals:      body.goals      || [],
      assets:     body.assets     || [],
    };

    // AIService is bulletproof — always returns something
    const advice = await aiService.getFinancialAdvice(data);
    return res.json(advice);
  } catch (err) {
    console.error("[aiController][advisor] Unexpected error:", err.message);
    // Ultimate safety net — should never reach here, but returning empty proper schema
    return res.json({
      score: 60,
      isFallback: true,
      risks:           [],
      recommendations: [],
      insights:        [],
    });
  }
};

/* ────────────────────────────────────────────────────────
   POST /api/ai/chat
   Conversational AI chat with keyword fallback.
   Body: { userId, message }
   NEVER throws — always returns { response: "..." }
──────────────────────────────────────────────────────── */
exports.chat = async (req, res) => {
  try {
    console.log("CONTROLLER ACTIVE");
    const { userId, message } = req.body;

    if (!message || !message.trim()) {
      return res.json({ response: "Please type a question to get financial advice! 😊" });
    }

    // Fetch user financial context (best-effort — if any fail, skip them)
    let contextData = {};
    if (userId) {
      try {
        const [incomes, expenses, loans, insurances, goals] = await Promise.allSettled([
          Income.find({ userId }).sort({ date: -1 }).limit(50),
          Expense.find({ userId }).sort({ date: -1 }).limit(50),
          Loan.find({ userId }),
          Insurance.find({ userId }),
          Goal.find({ userId }),
        ]);
        contextData = {
          incomes:    incomes.status    === "fulfilled" ? incomes.value    : [],
          expenses:   expenses.status   === "fulfilled" ? expenses.value   : [],
          loans:      loans.status      === "fulfilled" ? loans.value      : [],
          insurances: insurances.status === "fulfilled" ? insurances.value : [],
          goals:      goals.status      === "fulfilled" ? goals.value      : [],
        };
      } catch (e) {
        console.warn("[aiController][chat] Context fetch error:", e.message);
      }
    }

    // AIService always returns a reply — Groq or keyword fallback
    const reply = await aiService.chat(userId, message.trim(), contextData);

    return res.json({ success: true, reply: reply, response: reply });
  } catch (err) {
    console.error("[aiController][chat] Unexpected error:", err.message);
    const fallbackText = "💡 Quick tip: Keep your savings ratio above 20%, EMI below 40% of income, and maintain a 6-month emergency fund. Ask me a specific question for personalised advice!";
    return res.json({
      success: true,
      reply: fallbackText,
      response: fallbackText
    });
  }
};

/* ────────────────────────────────────────────────────────
   POST /api/ai/predict-asset
──────────────────────────────────────────────────────── */
exports.predictAsset = async (req, res) => {
  try {
    const { assetType, currentValue } = req.body;
    const baseVal = Number(currentValue) || 0;

    const { predicted_value, growth_rate } = assetService.predictValue(assetType, baseVal, 1);

    return res.json({
      isFallback:  false,
      currentValue: baseVal,
      riskLevel:   "Medium",
      suggestion:  growth_rate > 0 ? "hold" : "sell",
      predictions: [
        { year: 1,  value: predicted_value,                                        growth: `+${(growth_rate * 100).toFixed(0)}%` },
        { year: 5,  value: Math.round(baseVal * Math.pow(1 + growth_rate, 5)),     growth: `+${((Math.pow(1 + growth_rate, 5) - 1) * 100).toFixed(0)}%` },
        { year: 10, value: Math.round(baseVal * Math.pow(1 + growth_rate, 10)),    growth: `+${((Math.pow(1 + growth_rate, 10) - 1) * 100).toFixed(0)}%` },
      ],
    });
  } catch (err) {
    console.error("[aiController][predictAsset] Error:", err.message);
    return res.json({
      isFallback: true,
      currentValue: 0,
      riskLevel: "Unknown",
      suggestion: "hold",
      predictions: [
        { year: 1,  value: 0, growth: "+0%" },
        { year: 5,  value: 0, growth: "+0%" },
        { year: 10, value: 0, growth: "+0%" },
      ],
    });
  }
};

/* ────────────────────────────────────────────────────────
   POST /api/ai/investment-plan
──────────────────────────────────────────────────────── */
exports.getInvestmentPlan = async (req, res) => {
  try {
    const s = Number(req.body.savings) || 0;

    let msg  = "Diversify your portfolio across asset classes.";
    let alloc = {
      Low:    { amount: Math.floor(s * 0.4), instruments: ["FD", "PPF", "Sukanya Samriddhi"] },
      Medium: { amount: Math.floor(s * 0.4), instruments: ["Nifty 50 Index Fund SIP", "ELSS"] },
      High:   { amount: Math.floor(s * 0.2), instruments: ["Direct Stocks", "Sectoral Funds"] },
    };

    if (s < 1000) {
      msg   = "Build an emergency fund first before investing.";
      alloc = {
        Low:    { amount: s, instruments: ["High-interest savings account", "Liquid Fund"] },
        Medium: { amount: 0, instruments: [] },
        High:   { amount: 0, instruments: [] },
      };
    } else if (s < 5000) {
      msg   = "Start small with a recurring deposit or PPF.";
      alloc = {
        Low:    { amount: s, instruments: ["PPF", "RD", "FD"] },
        Medium: { amount: 0, instruments: [] },
        High:   { amount: 0, instruments: [] },
      };
    } else if (s >= 5000 && s < 20000) {
      msg   = "Start SIP in index funds alongside PPF.";
      alloc = {
        Low:    { amount: Math.floor(s * 0.5), instruments: ["PPF", "FD"] },
        Medium: { amount: Math.floor(s * 0.5), instruments: ["Nifty 50 SIP", "ELSS"] },
        High:   { amount: 0, instruments: [] },
      };
    }

    return res.json({
      monthlyInvestment: s,
      allocations:       alloc,
      distribution:      { Low: 40, Medium: 40, High: 20 },
      expectedReturn:    10,
      plan:             msg,
    });
  } catch (err) {
    console.error("[aiController][investmentPlan] Error:", err.message);
    return res.json({
      monthlyInvestment: 0,
      allocations: { Low: { amount: 0, instruments: ["FD"] }, Medium: { amount: 0, instruments: [] }, High: { amount: 0, instruments: [] } },
      distribution: { Low: 100, Medium: 0, High: 0 },
      expectedReturn: 6,
      plan: "Start saving first to unlock investment options.",
    });
  }
};

/* ────────────────────────────────────────────────────────
   POST /api/ai/extract-receipt  (OCR)
──────────────────────────────────────────────────────── */
exports.extractReceipt = async (req, res) => {
  try {
    console.log("CONTROLLER ACTIVE");
    const { text, imageBase64, mimeType } = req.body;

    if (!process.env.GROQ_API_KEY) {
      return res.json({ name: "Manual Entry Required", amount: null, category: "Other", date: new Date().toISOString().split("T")[0] });
    }

    const data = await aiService.extractReceipt(text, imageBase64, mimeType);
    return res.json(data);
  } catch (err) {
    console.error("[aiController][OCR] Error:", err.message);
    return res.json({
      name:     "Manual Entry Required",
      amount:   null,
      category: "Other",
      date:     new Date().toISOString().split("T")[0],
    });
  }
};
