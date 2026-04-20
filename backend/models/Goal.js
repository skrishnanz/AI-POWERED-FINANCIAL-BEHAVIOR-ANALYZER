const mongoose = require("mongoose");

/**
 * Goal model — uses camelCase fields matching the GoalPlanner frontend.
 * Backward-compat aliases (name, target_amount, saved_amount, owned_by) kept so
 * any old documents in the DB still return readable data.
 */
const GoalSchema = new mongoose.Schema({
  userId:              { type: String, required: true },

  /* ── Primary fields (used by GoalPlanner + Analytics) ── */
  goalName:            { type: String },
  category:            { type: String, default: "Other" },
  targetAmount:        { type: Number, default: 0 },
  currentAmount:       { type: Number, default: 0 },
  monthlyContribution: { type: Number, default: 0 },
  deadline:            { type: Number, default: 12 },   // months from now
  priority:            { type: String, enum: ["High", "Medium", "Low"], default: "Medium" },
  paidBy:              { type: String, default: "Self" },

  /* ── Backward-compat aliases (old documents) ── */
  name:         { type: String },       // old 'name' → read as goalName
  target_amount:{ type: Number },       // old field
  saved_amount: { type: Number },       // old field → currentAmount
  owned_by:     { type: String },
}, { timestamps: true });

/* Virtual getters so legacy documents always have the right shape */
GoalSchema.virtual("resolvedName").get(function () {
  return this.goalName || this.name || "Unnamed Goal";
});
GoalSchema.virtual("resolvedTarget").get(function () {
  return this.targetAmount || this.target_amount || 0;
});
GoalSchema.virtual("resolvedSaved").get(function () {
  return this.currentAmount || this.saved_amount || 0;
});

module.exports = mongoose.model("Goal", GoalSchema);
