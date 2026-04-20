const router = require("express").Router();
const Income = require("../models/Income");

/* POST /api/income/add */
router.post("/add", async (req, res) => {
  try {
    const newIncome = new Income(req.body);
    await newIncome.save();
    res.json({ message: "Income added successfully" });
  } catch (err) {
    console.log(err);
    res.status(500).json({ error: "Failed to add income" });
  }
});

/* GET /api/income/:userId */
router.get("/:userId", async (req, res) => {
  try {
    const incomes = await Income.find({ userId: req.params.userId }).sort({ date: -1 });
    res.json(incomes);
  } catch (err) {
    console.log(err);
    res.status(500).json({ error: "Failed to get income" });
  }
});

/* PUT /api/income/:id */
router.put("/:id", async (req, res) => {
  try {
    await Income.findByIdAndUpdate(req.params.id, req.body);
    res.json({ message: "Income updated successfully" });
  } catch (err) {
    console.log(err);
    res.status(500).json({ error: "Failed to update income" });
  }
});

/* DELETE /api/income/:id */
router.delete("/:id", async (req, res) => {
  try {
    await Income.findByIdAndDelete(req.params.id);
    res.json({ message: "Income deleted successfully" });
  } catch (err) {
    console.log(err);
    res.status(500).json({ error: "Failed to delete income" });
  }
});

module.exports = router;
