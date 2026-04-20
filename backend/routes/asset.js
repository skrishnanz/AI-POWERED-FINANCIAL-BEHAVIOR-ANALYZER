const router = require("express").Router();
const Asset  = require("../models/Asset");

/* ─── helper ────────────────────────────────────────────── */
/** Normalise an asset document — resolves both old and new field names */
const resolveAsset = (a) => ({
  _id:           a._id,
  userId:        a.userId,
  assetName:     a.assetName  || a.name  || "Unnamed Asset",
  name:          a.assetName  || a.name  || "Unnamed Asset",   // compat
  assetType:     a.assetType  || a.type  || "Other",
  type:          a.assetType  || a.type  || "Other",           // compat
  purchaseValue: a.purchaseValue || a.purchase_value || 0,
  purchase_value:a.purchaseValue || a.purchase_value || 0,     // compat
  currentValue:  a.currentValue  || a.current_value  || 0,
  current_value: a.currentValue  || a.current_value  || 0,     // compat
  ownedBy:       a.ownedBy || a.owned_by || "Self",
  owned_by:      a.ownedBy || a.owned_by || "Self",            // compat
  createdAt:     a.createdAt,
  updatedAt:     a.updatedAt,
});

/* POST /api/asset/add */
router.post("/add", async (req, res) => {
  try {
    const body = { ...req.body };
    /* Accept either convention */
    if (!body.assetName    && body.name)           body.assetName     = body.name;
    if (!body.assetType    && body.type)           body.assetType     = body.type;
    if (!body.purchaseValue && body.purchase_value) body.purchaseValue = body.purchase_value;
    if (!body.currentValue  && body.current_value)  body.currentValue  = body.current_value;

    if (!body.assetName)    return res.status(400).json({ error: "assetName is required" });
    if (!body.assetType)    return res.status(400).json({ error: "assetType is required" });

    const asset = new Asset(body);
    await asset.save();
    res.json({ message: "Asset added successfully", asset: resolveAsset(asset) });
  } catch (err) {
    console.error("[asset/add]", err);
    res.status(500).json({ error: "Failed to add asset", details: err.message });
  }
});

/* GET /api/asset/:userId */
router.get("/:userId", async (req, res) => {
  try {
    const raw    = await Asset.find({ userId: req.params.userId });
    /* Sort by current value descending (handles both old and new field names) */
    const assets = raw
      .map(resolveAsset)
      .sort((a, b) => b.currentValue - a.currentValue);
    res.json(assets);
  } catch (err) {
    console.error("[asset/get]", err);
    res.status(500).json({ error: "Failed to get assets" });
  }
});

/* PUT /api/asset/:id */
router.put("/:id", async (req, res) => {
  try {
    const body = { ...req.body };
    if (!body.assetName    && body.name)           body.assetName     = body.name;
    if (!body.assetType    && body.type)           body.assetType     = body.type;
    if (!body.purchaseValue && body.purchase_value) body.purchaseValue = body.purchase_value;
    if (!body.currentValue  && body.current_value)  body.currentValue  = body.current_value;

    const updated = await Asset.findByIdAndUpdate(req.params.id, body, { new: true });
    res.json({ message: "Asset updated successfully", asset: updated ? resolveAsset(updated) : null });
  } catch (err) {
    console.error("[asset/put]", err);
    res.status(500).json({ error: "Failed to update asset" });
  }
});

/* DELETE /api/asset/:id */
router.delete("/:id", async (req, res) => {
  try {
    await Asset.findByIdAndDelete(req.params.id);
    res.json({ message: "Asset deleted successfully" });
  } catch (err) {
    console.error("[asset/delete]", err);
    res.status(500).json({ error: "Failed to delete asset" });
  }
});

module.exports = router;
