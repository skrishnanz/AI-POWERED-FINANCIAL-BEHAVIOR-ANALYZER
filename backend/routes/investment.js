const router = require("express").Router();
const Investment = require("../models/Investment");

// Add investment
router.post("/", async (req, res) => {
  try {
    const newInvestment = new Investment(req.body);
    const savedInvestment = await newInvestment.save();
    res.status(201).json(savedInvestment);
  } catch (err) {
    res.status(500).json(err);
  }
});

// Get user investments
router.get("/:userId", async (req, res) => {
  try {
    const investments = await Investment.find({ userId: req.params.userId }).sort({ date: -1 });
    res.status(200).json(investments);
  } catch (err) {
    res.status(500).json(err);
  }
});

// Delete investment
router.delete("/:id", async (req, res) => {
  try {
    await Investment.findByIdAndDelete(req.params.id);
    res.status(200).json("Investment deleted successfully");
  } catch (err) {
    res.status(500).json(err);
  }
});

module.exports = router;
