const express = require("express");
const router = express.Router();
const aiController = require("../controllers/aiController");

// ✅ ADVISOR (Dashboard AI)
router.post("/advisor", aiController.getAdvisorInsights);

// ✅ CHAT (AI Copilot)
router.post("/chat", aiController.chat);

// OCR Receipt Extraction
router.post("/extract-receipt", aiController.extractReceipt);

// Predict Asset
router.post("/predict-asset", aiController.predictAsset);

// Investment Plan
router.post("/investment-plan", aiController.getInvestmentPlan);

module.exports = router;
