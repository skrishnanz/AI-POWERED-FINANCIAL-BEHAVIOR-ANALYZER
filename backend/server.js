require("dotenv").config();

console.log("✅ ENV CHECK (GROQ):", process.env.GROQ_API_KEY ? "Loaded" : "Missing");

const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");

const householdRoutes = require("./routes/household");

const app = express();

app.use(cors());
app.use(express.json({ limit: '10mb' }));

mongoose.connect("mongodb://127.0.0.1:27017/financeDB")
  .then(() => console.log("✅ Database Connected"))
  .catch(err => console.log("❌ DB Error:", err));

// ── Graceful error handlers — log but NEVER crash the server ──
process.on('uncaughtException', (err) => {
  console.error("⚠️ Uncaught Exception (server continues):", err.message);
});

process.on('unhandledRejection', (reason) => {
  console.error("⚠️ Unhandled Rejection (server continues):", reason?.message || reason);
});

/* ROUTES */

app.use("/api/household", householdRoutes);
app.use("/api/family", require("./routes/family"));
app.use("/api/expense", require("./routes/expense"));
app.use("/api/loan", require("./routes/loan"));
app.use("/api/insurance", require("./routes/insurance"));
app.use("/api/auth", require("./routes/auth"));
app.use("/api/analytics", require("./routes/analytics"));
app.use("/api/goal", require("./routes/goal"));
app.use("/api/asset", require("./routes/asset"));
app.use("/api/investment", require("./routes/investment"));
app.use("/api/ai", require("./routes/ai"));
app.use("/api/budget", require("./routes/budget"));
app.use("/api/income", require("./routes/income"));

app.get("/", (req, res) => {
  res.send("Finance Manager API Running");
});

/* GLOBAL ERROR HANDLER */
const errorHandler = require("./middleware/errorHandler");
app.use(errorHandler);

/* SERVER */
app.listen(5000, () => {
  console.log("🚀 Server running on port 5000");
});