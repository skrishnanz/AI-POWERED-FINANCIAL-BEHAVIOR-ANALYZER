const router = require("express").Router();
const Loan   = require("../models/Loan");
const Expense = require("../models/Expense");

/* ─── helpers ──────────────────────────────────────────── */
/**
 * Resolves field aliases from the Loan document.
 * Model can store: remaining_amount OR remaining, interest_rate OR interestRate, taken_by OR takenBy
 */
const loanRemaining   = (l) => Number(l.remaining ?? l.remaining_amount ?? 0);
const loanRate        = (l) => Number(l.interestRate ?? l.interest_rate ?? 12);
const loanTakenBy     = (l) => l.takenBy || l.taken_by || "Self";

/* POST /api/loan/add */
router.post("/add", async (req, res) => {
  try {
    const body = { ...req.body };
    /* Normalise field names — accept both camelCase and snake_case from frontend */
    if (body.remainingAmount !== undefined && body.remaining_amount === undefined) {
      body.remaining_amount = body.remainingAmount;
    }
    if (body.totalAmount !== undefined && body.total_amount === undefined) {
      body.total_amount = body.totalAmount;
    }
    if (body.interestRate !== undefined && body.interest_rate === undefined) {
      body.interest_rate = body.interestRate;
    }
    if (body.takenBy !== undefined && body.taken_by === undefined) {
      body.taken_by = body.takenBy;
    }

    const loan = new Loan(body);
    await loan.save();
    res.json({ message: "Loan added successfully", loan });
  } catch (err) {
    console.error("[loan/add]", err);
    res.status(500).json({ error: "Failed to add loan", details: err.message });
  }
});

/* GET /api/loan/:userId */
router.get("/:userId", async (req, res) => {
  try {
    const loans = await Loan.find({ userId: req.params.userId });
    res.json(loans);
  } catch (err) {
    console.error("[loan/get]", err);
    res.status(500).json({ error: "Failed to get loans" });
  }
});

/* PUT /api/loan/:id */
router.put("/:id", async (req, res) => {
  try {
    await Loan.findByIdAndUpdate(req.params.id, req.body);
    res.json({ message: "Loan updated successfully" });
  } catch (err) {
    console.error("[loan/put]", err);
    res.status(500).json({ error: "Failed to update loan" });
  }
});

/* DELETE /api/loan/:id */
router.delete("/:id", async (req, res) => {
  try {
    await Loan.findByIdAndDelete(req.params.id);
    res.json({ message: "Loan deleted successfully" });
  } catch (err) {
    console.error("[loan/delete]", err);
    res.status(500).json({ error: "Failed to delete loan" });
  }
});

/* ─────────────────────────────────────────────────────────
   POST /api/loan/pay-emi/:id
   Accounting rules:
     • Interest portion  → added as Expense (category: "Loan EMI")
     • Principal portion → reduces Loan.remaining_amount (liability ↓)
───────────────────────────────────────────────────────── */
router.post("/pay-emi/:id", async (req, res) => {
  try {
    const loan = await Loan.findById(req.params.id);
    if (!loan) return res.status(404).json({ error: "Loan not found" });

    const emiAmount = Number(req.body.emi || loan.emi || 0);
    let interest    = Number(req.body.interest  || 0);
    let principal   = Number(req.body.principal || 0);

    /* If interest/principal not provided, compute from remaining balance & rate */
    if (!interest && !principal) {
      const annualRate   = loanRate(loan);
      const monthlyRate  = annualRate / 100 / 12;
      const currentBalance = loanRemaining(loan);

      interest  = Math.round(currentBalance * monthlyRate);
      // Guard: interest cannot exceed EMI (can happen on very small balances)
      if (interest > emiAmount) interest = Math.max(0, emiAmount - 1);
      principal = emiAmount - interest;
    }

    /* Cap principal to remaining balance */
    const currentRemaining = loanRemaining(loan);
    if (principal > currentRemaining) principal = currentRemaining;

    /* 1. Reduce liability (principal reduces remaining balance) */
    const newRemaining = Math.max(0, currentRemaining - principal);
    loan.remaining = newRemaining;
    loan.remaining_amount = newRemaining;


    /* 2. Record interest paid history */
    if (!Array.isArray(loan.emi_history)) loan.emi_history = [];
    loan.emi_history.push({
      date:           new Date(),
      interest_paid:  interest,
      principal_paid: principal,
      amount:         emiAmount,
    });

    /* 3. Accumulate total interest paid */
    loan.total_interest_paid = (Number(loan.total_interest_paid) || 0) + interest;

    await loan.save();

    /* 4. Log INTEREST as expense (principal is a balance-sheet movement, not an expense) */
    if (interest > 0) {
      await new Expense({
        userId:   loan.userId,
        name:     `${loan.loanType || "Loan"} EMI — Interest`,
        category: "Loan EMI",
        amount:   interest,
        type:     "PERSONAL",
        member:   loanTakenBy(loan),
        date:     new Date(),
        note:     `EMI payment: principal ₹${principal}, interest ₹${interest}`,
      }).save();
    }

    return res.json({
      message:      "EMI paid successfully",
      split:        { emi: emiAmount, interest, principal },
      newRemaining: newRemaining,
      interestLogged: interest > 0,
    });
  } catch (err) {
    console.error("[loan/pay-emi]", err);
    res.status(500).json({ error: "Failed to process EMI payment", details: err.message });
  }
});

module.exports = router;