const router = require("express").Router();
const Insurance = require("../models/Insurance");

/* POST /api/insurance/add */
router.post("/add", async (req, res) => {
  try {
    const insurance = new Insurance(req.body);
    await insurance.save();
    res.json({ message: "Insurance added successfully" });
  } catch (err) {
    console.log(err);
    res.status(500).json({ error: "Failed to add insurance" });
  }
});

/* GET /api/insurance/:userId */
router.get("/:userId", async (req, res) => {
  try {
    const insuranceList = await Insurance.find({ userId: req.params.userId });
    res.json(insuranceList);
  } catch (err) {
    console.log(err);
    res.status(500).json({ error: "Failed to get insurance details" });
  }
});

/* PUT /api/insurance/:id */
router.put("/:id", async (req, res) => {
  try {
    await Insurance.findByIdAndUpdate(req.params.id, req.body);
    res.json({ message: "Insurance updated successfully" });
  } catch (err) {
    console.log(err);
    res.status(500).json({ error: "Failed to update insurance policy" });
  }
});

/* DELETE /api/insurance/:id */
router.delete("/:id", async (req, res) => {
  try {
    await Insurance.findByIdAndDelete(req.params.id);
    res.json({ message: "Insurance deleted successfully" });
  } catch (err) {
    console.log(err);
    res.status(500).json({ error: "Failed to delete insurance policy" });
  }
});

module.exports = router;