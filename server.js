const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
require("dotenv").config();

const app = express();
app.use(express.json());

// --- Allow Frontend ---
const allowedOrigins = [
  "http://localhost:3000",
  "https://room-trash-tracking.vercel.app",
];

app.use(
  cors({
    origin: allowedOrigins,
    methods: ["GET", "POST"],
    allowedHeaders: ["Content-Type"],
  })
);

// --- MongoDB Connect ---
mongoose
  .connect(process.env.MONGO_URI)
  .then(() => console.log("MongoDB connected"))
  .catch((err) => console.error("MongoDB error:", err));

// --- Schema ---
const ThrowSchema = new mongoose.Schema({
  name: String,
  date: String,
});

const TotalSchema = new mongoose.Schema({
  name: String,
  count: Number,
});

const Throw = mongoose.model("Throw", ThrowSchema);
const Total = mongoose.model("Total", TotalSchema);

// --- Fixed Members ---
const MEMBERS = ["Rohan", "Saurav", "Sajan", "Amit", "Rajan", "Kuldeep"];

// --- Initialize Totals If Missing ---
async function initTotals() {
  for (let name of MEMBERS) {
    const exists = await Total.findOne({ name });
    if (!exists) {
      await Total.create({ name, count: 0 });
    }
  }
}
initTotals();

// --- Add Throw API ---
app.post("/api/add-throw", async (req, res) => {
  try {
    const { name } = req.body;
    const today = new Date().toISOString().split("T")[0];

    await Throw.create({ name, date: today });
    await Total.updateOne({ name }, { $inc: { count: 1 } });

    res.json({ message: "Throw added!" });
  } catch (err) {
    res.status(500).json({ message: "Server error", err });
  }
});

// --- Summary API ---
app.get("/api/summary", async (req, res) => {
  try {
    const today = new Date().toISOString().split("T")[0];

    const todayThrows = await Throw.find({ date: today });
    const totals = await Total.find().sort({ count: -1 });

    res.json({
      todayThrows,
      totals,
      leaderboard: totals,
    });
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
});

// --- Protected Full Reset API ---
app.post("/api/reset-all", async (req, res) => {
  const { pin } = req.body;

  if (pin !== "1234") {
    return res.status(401).json({ message: "Invalid PIN ❌" });
  }

  try {
    await Throw.deleteMany({});
    await Total.updateMany({}, { $set: { count: 0 } });

    res.json({ message: "All data reset successfully! 🎉" });
  } catch (err) {
    res.status(500).json({ message: "Reset failed ❌", error: err });
  }
});

// --- Root API Route ---
app.get("/", (req, res) => {
  res.send("Kachra Tracker API is running ♻️");
});

// --- Server Listen ---
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
