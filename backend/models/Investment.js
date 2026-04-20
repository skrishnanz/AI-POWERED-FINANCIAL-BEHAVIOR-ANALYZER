const mongoose = require("mongoose");
const InvestmentSchema = new mongoose.Schema({
  userId: { type: String, required: true },
  type: { type: String, required: true },
  monthly_amount: { type: Number, required: true },
  expected_return: { type: Number, required: true },
  duration: { type: Number, required: true },
  step_up: { type: Number, default: 0 }
});
module.exports = mongoose.model("Investment", InvestmentSchema);
