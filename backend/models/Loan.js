const mongoose = require("mongoose");

const LoanSchema = new mongoose.Schema({
  userId:              { type: String, required: true },

  // Accept both camelCase (frontend) and snake_case (legacy) for all fields
  loanType:            { type: String, required: true },

  // Principal
  loanAmount:          { type: Number, default: 0 },  // camelCase from frontend
  total_amount:        { type: Number, default: 0 },  // legacy alias

  // Remaining balance
  remaining:           { type: Number, default: 0 },  // camelCase from frontend
  remaining_amount:    { type: Number, default: 0 },  // legacy alias

  // EMI
  emi:                 { type: Number, required: true },

  // Rate
  interestRate:        { type: Number, default: 0 },  // camelCase from frontend
  interest_rate:       { type: Number, default: 0 },  // legacy alias

  // Tenure
  tenure:              { type: Number, default: 0 },

  // Who took the loan
  takenBy:             { type: String, default: 'Self' },  // frontend field
  taken_by:            { type: String },                    // legacy alias

  // Collateral
  assetCollateral:     { type: String, default: '' },

  // Tracking
  total_interest_paid: { type: Number, default: 0 },
  emi_history: [{
    date:           { type: Date, default: Date.now },
    interest_paid:  Number,
    principal_paid: Number,
    amount:         Number
  }]
}, { timestamps: true });

module.exports = mongoose.model("Loan", LoanSchema);