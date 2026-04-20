const router = require("express").Router();
const FamilyMember = require("../models/FamilyMember");

/* POST /api/family/add */
router.post("/add", async (req, res) => {
  try {
    const member = new FamilyMember(req.body);
    await member.save();
    res.json({ message: "Family member added successfully" });
  } catch (err) {
    console.log(err);
    res.status(500).json({ error: "Failed to add family member" });
  }
});

/* GET /api/family/:userId */
router.get("/:userId", async (req, res) => {
  try {
    const members = await FamilyMember.find({ userId: req.params.userId });
    res.json(members);
  } catch (err) {
    console.log(err);
    res.status(500).json({ error: "Failed to get family members" });
  }
});

/* PUT /api/family/:id */
router.put("/:id", async (req, res) => {
  try {
    await FamilyMember.findByIdAndUpdate(req.params.id, req.body);
    res.json({ message: "Family member updated successfully" });
  } catch (err) {
    console.log(err);
    res.status(500).json({ error: "Failed to update family member" });
  }
});

/* DELETE /api/family/:id */
router.delete("/:id", async (req, res) => {
  try {
    await FamilyMember.findByIdAndDelete(req.params.id);
    res.json({ message: "Family member deleted successfully" });
  } catch (err) {
    console.log(err);
    res.status(500).json({ error: "Failed to delete family member" });
  }
});

module.exports = router;