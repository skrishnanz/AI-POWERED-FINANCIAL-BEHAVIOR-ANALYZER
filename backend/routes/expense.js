const router = require("express").Router();
const Expense = require("../models/Expense");

const FamilyMember = require("../models/FamilyMember");

/* POST /api/expense/add */
router.post("/add", async (req, res) => {
  try {
    const data = { ...req.body };
    if (data.type === 'FAMILY') {
      const family = await FamilyMember.find({ userId: data.userId });
      const totalPeople = family.length + 1;
      const splitAmount = data.amount / totalPeople;
      data.splitBetween = family.map(f => ({ member: f.name, memberId: f._id.toString(), amount: splitAmount }));
      data.splitBetween.push({ member: 'Self', amount: splitAmount });
      data.isShared = true;
    }
    const expense = new Expense(data);
    await expense.save();
    res.json({ message: "Expense added successfully" });
  } catch (err) {
    console.log(err);
    res.status(500).json({ error: "Failed to add expense" });
  }
});

/* GET /api/expense/:userId */
router.get("/:userId", async (req, res) => {
  try {
    const expenses = await Expense.find({ userId: req.params.userId }).sort({ date: -1 });
    res.json(expenses);
  } catch (err) {
    console.log(err);
    res.status(500).json({ error: "Failed to get expenses" });
  }
});

/* PUT /api/expense/:id */
router.put("/:id", async (req, res) => {
  try {
    const data = { ...req.body };
    if (data.type === 'FAMILY') {
      const existing = await Expense.findById(req.params.id);
      const userId = existing ? existing.userId : data.userId;
      const family = await FamilyMember.find({ userId });
      const totalPeople = family.length + 1;
      const splitAmount = data.amount / totalPeople;
      data.splitBetween = family.map(f => ({ member: f.name, memberId: f._id.toString(), amount: splitAmount }));
      data.splitBetween.push({ member: 'Self', amount: splitAmount });
      data.isShared = true;
      data.member = '';
      data.memberId = '';
    } else if (data.type === 'PERSONAL') {
      data.splitBetween = [];
      data.isShared = false;
    }
    await Expense.findByIdAndUpdate(req.params.id, data);
    res.json({ message: "Expense updated successfully" });
  } catch (err) {
    console.log(err);
    res.status(500).json({ error: "Failed to update expense" });
  }
});

/* DELETE /api/expense/:id */
router.delete("/:id", async (req, res) => {
  try {
    await Expense.findByIdAndDelete(req.params.id);
    res.json({ message: "Expense deleted successfully" });
  } catch (err) {
    console.log(err);
    res.status(500).json({ error: "Failed to delete expense" });
  }
});

module.exports = router;