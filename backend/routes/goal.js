const router   = require("express").Router();
const Goal     = require("../models/Goal");

/* ─── helpers ──────────────────────────────────────────── */
/** Resolve field names for backward compat with old documents */
const resolveGoal = (g) => ({
  _id:                 g._id,
  userId:              g.userId,
  goalName:            g.goalName || g.name || "Unnamed Goal",
  name:                g.goalName || g.name || "Unnamed Goal",     // compat
  category:            g.category  || "Other",
  targetAmount:        g.targetAmount  || g.target_amount  || 0,
  target_amount:       g.targetAmount  || g.target_amount  || 0,   // compat
  currentAmount:       g.currentAmount || g.saved_amount   || 0,
  saved_amount:        g.currentAmount || g.saved_amount   || 0,   // compat
  monthlyContribution: g.monthlyContribution || 0,
  deadline:            g.deadline  || 12,
  priority:            g.priority  || "Medium",
  paidBy:              g.paidBy    || g.owned_by || "Self",
  owned_by:            g.paidBy    || g.owned_by || "Self",        // compat
  createdAt:           g.createdAt,
  updatedAt:           g.updatedAt,
});

/* POST /api/goal/add */
router.post("/add", async (req, res) => {
  try {
    const body = { ...req.body };
    /* Accept either field-name convention from frontend */
    if (!body.goalName && body.name)          body.goalName        = body.name;
    if (!body.targetAmount && body.target_amount)  body.targetAmount  = body.target_amount;
    if (!body.currentAmount && body.saved_amount)  body.currentAmount = body.saved_amount;

    if (!body.goalName)       return res.status(400).json({ error: "goalName is required" });
    if (!body.targetAmount)   return res.status(400).json({ error: "targetAmount is required" });

    const goal = new Goal(body);
    await goal.save();
    res.json({ message: "Goal added successfully", goal: resolveGoal(goal) });
  } catch (err) {
    console.error("[goal/add]", err);
    res.status(500).json({ error: "Failed to add goal", details: err.message });
  }
});

/* GET /api/goal/summary/:userId — aggregate overview */
router.get("/summary/:userId", async (req, res) => {
  try {
    const goals       = await Goal.find({ userId: req.params.userId });
    const totalGoals  = goals.length;
    const totalTarget = goals.reduce((a, g) => a + (g.targetAmount || g.target_amount || 0), 0);
    const totalSaved  = goals.reduce((a, g) => a + (g.currentAmount || g.saved_amount || 0), 0);
    const completionRate = totalTarget > 0 ? (totalSaved / totalTarget) * 100 : 0;

    res.json({ totalGoals, totalTarget, totalSaved, completionRate });
  } catch (err) {
    console.error("[goal/summary]", err);
    res.status(500).json({ error: "Failed to get goals summary" });
  }
});

/* GET /api/goal/:userId */
router.get("/:userId", async (req, res) => {
  try {
    const raw  = await Goal.find({ userId: req.params.userId });
    /* Sort: High → Medium → Low, then by createdAt */
    const ORDER = { High: 0, Medium: 1, Low: 2 };
    const goals = raw
      .map(resolveGoal)
      .sort((a, b) => (ORDER[a.priority] ?? 1) - (ORDER[b.priority] ?? 1));
    res.json(goals);
  } catch (err) {
    console.error("[goal/get]", err);
    res.status(500).json({ error: "Failed to get goals" });
  }
});

/* PUT /api/goal/:id */
router.put("/:id", async (req, res) => {
  try {
    const body = { ...req.body };
    /* Normalise field names */
    if (!body.goalName && body.name)              body.goalName        = body.name;
    if (!body.targetAmount && body.target_amount) body.targetAmount    = body.target_amount;
    if (!body.currentAmount && body.saved_amount) body.currentAmount   = body.saved_amount;

    const updated = await Goal.findByIdAndUpdate(req.params.id, body, { new: true });
    res.json({ message: "Goal updated successfully", goal: updated ? resolveGoal(updated) : null });
  } catch (err) {
    console.error("[goal/put]", err);
    res.status(500).json({ error: "Failed to update goal" });
  }
});

/* DELETE /api/goal/:id */
router.delete("/:id", async (req, res) => {
  try {
    await Goal.findByIdAndDelete(req.params.id);
    res.json({ message: "Goal deleted successfully" });
  } catch (err) {
    console.error("[goal/delete]", err);
    res.status(500).json({ error: "Failed to delete goal" });
  }
});

module.exports = router;
