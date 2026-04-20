const mongoose = require("mongoose");

/**
 * Asset model — uses camelCase primary fields matching AssetManager frontend.
 * Backward-compat snake_case fields kept for any old documents.
 */
const AssetSchema = new mongoose.Schema({
  userId: { type: String, required: true },

  /* ── Primary camelCase fields (used by AssetManager + Analytics) ── */
  assetName:     { type: String },
  assetType:     { type: String },
  purchaseValue: { type: Number, default: 0 },
  currentValue:  { type: Number, default: 0 },
  ownedBy:       { type: String, default: "Self" },

  /* ── Backward-compat snake_case fields (old documents) ── */
  name:          { type: String },
  type:          { type: String },
  purchase_value:{ type: Number },
  current_value: { type: Number },
  owned_by:      { type: String },
}, { timestamps: true });

module.exports = mongoose.model("Asset", AssetSchema);
