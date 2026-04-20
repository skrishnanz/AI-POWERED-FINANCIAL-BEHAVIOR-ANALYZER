const router = require("express").Router();
const Household = require("../models/Household");

/* POST /api/household/setup */
router.post("/setup", async (req, res) => {
  try {
    const { userId, members, incomeEarners, rent, insurance, loan } = req.body;
    
    await Household.findOneAndUpdate(
      { userId },
      {
        members: Number(members),
        incomeEarners: Number(incomeEarners),
        rent: Number(rent),
        insurance: Number(insurance),
        loan: Number(loan)
      },
      { upsert: true, new: true }
    );
    res.json({ message: "Household setup successfully" });
  } catch (err) {
    console.log(err);
    res.status(500).json({ error: "Failed to setup household" });
  }
});

/* GET /api/household/:userId */
router.get("/:userId", async (req, res) => {
  try {
    const household = await Household.findOne({ userId: req.params.userId });
    res.json(household || {});
  } catch (err) {
    console.log(err);
    res.status(500).json({ error: "Failed to get household data" });
  }
});

module.exports = router;