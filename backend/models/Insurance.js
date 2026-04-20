const mongoose = require("mongoose");

/**
 * Insurance model — unified schema matching frontend fields.
 * Accepts both new-style (policyType, members, ownedBy, renewalDate)
 * and legacy fields.
 */
const InsuranceSchema = new mongoose.Schema({
  userId:           { type: String,  required: true },

  // Core fields sent by frontend
  type:             { type: String,  required: true }, // Health, Term Life, Vehicle, etc.
  premium:          { type: Number,  required: true }, // annual premium (₹)
  renewalDate:      { type: Date },
  policyType:       { type: String,  default: 'Individual' }, // Individual | Family
  members:          [{ type: String }],                // covered member names (Family floater)
  ownedBy:          { type: String,  default: 'Self' }, // Self | family member name

  // Optional/legacy fields (kept for backward-compat)
  policyName:       { type: String },
  name:             { type: String },
  insuredName:      { type: String },
  owned_by:         [{ type: String }],
  coverage_amount:  { type: Number,  default: 0 },
  renewal_date:     { type: Date },
  startDate:        { type: Date },
  duration:         { type: Number },
}, { timestamps: true });

module.exports = mongoose.model("Insurance", InsuranceSchema);