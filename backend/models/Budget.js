const mongoose = require("mongoose");

const BudgetSchema = new mongoose.Schema({
  userId: { type: String, required: true },
  month: { type: Number, required: true },
  year: { type: Number, required: true },
  category: { type: String, required: true },
  budgetAmount: { type: Number, required: true }
}, { timestamps: true });

BudgetSchema.index({ userId: 1, month: 1, year: 1, category: 1 }, { unique: true });

module.exports = mongoose.model("Budget", BudgetSchema);
