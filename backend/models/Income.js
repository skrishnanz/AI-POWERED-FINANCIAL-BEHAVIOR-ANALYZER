const mongoose = require("mongoose");

const IncomeSchema = new mongoose.Schema({
  userId:    { type: String, required: true },
  name:      { type: String },                                  // display name / label
  earnedBy:  { type: String, default: "Self" },                 // earner name
  earnerId:  { type: String },                                  // family member _id
  source:    { type: String, required: true },                  // e.g. "Salary", "Freelance"
  category:  {                                                  // HIGH-LEVEL category for analytics
    type: String,
    enum: ["Salary", "Business", "Freelance", "Rental", "Investment", "Bonus", "Pension", "Other"],
    default: "Other"
  },
  amount:    { type: Number, required: true },
  date:      { type: Date, default: Date.now }
}, { timestamps: true });

module.exports = mongoose.model("Income", IncomeSchema);
