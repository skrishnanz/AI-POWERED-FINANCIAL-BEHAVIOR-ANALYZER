const mongoose = require("mongoose");

/**
 * Expense model — includes member/memberId for personal vs family tracking,
 * splitBetween for family expense distribution, paidBy and isRecurring.
 */
const ExpenseSchema = new mongoose.Schema({
  userId:   { type: String, required: true },
  name:     { type: String },                                   // expense label
  amount:   { type: Number, required: true },
  category: { type: String, required: true },
  paid_by:  { type: String },                                   // legacy payer field
  paidBy:   { type: String, default: 'Self' },                 // who paid (frontend field)
  member:   { type: String, default: "Self" },                  // who spent it (name)
  memberId: { type: String },                                   // who spent it (_id ref)
  type:     { type: String, enum: ["PERSONAL", "FAMILY"], default: "PERSONAL" },
  date:     { type: Date, default: Date.now },
  note:     { type: String },
  isRecurring: { type: Boolean, default: false },              // recurring monthly expense

  /* Family split details */
  isShared:     { type: Boolean, default: false },
  splitBetween: [{
    member:   { type: String },
    memberId: { type: String },
    amount:   { type: Number },
  }],
}, { timestamps: true });

module.exports = mongoose.model("Expense", ExpenseSchema);