const mongoose = require("mongoose");

const HouseholdSchema = new mongoose.Schema({
  userId: { type: String, required: true },
  members: { type: Number, required: true },
  incomeEarners: { type: Number, required: true },
  rent: { type: Number, required: true },
  insurance: { type: Number, required: true },
  loan: { type: Number, required: true }
});

module.exports = mongoose.model("Household", HouseholdSchema);