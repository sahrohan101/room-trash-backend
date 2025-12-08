const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
require("dotenv").config();

const app = express();
app.use(express.json());

// ---- CORS Allowed Origins ----
const allowedOrigins = [
  "http://localhost:3000",
  "https://room-trash-tracking.vercel.app"
];

app.use(
  cors({
    origin: allowedOrigins,
    methods: ["GET", "POST"],
    allowedHeaders: ["Content-Type"],
  })
);

// ---- MongoDB Connect ----
mongoose
  .connect(process.env.MONGO_URI)
  .then(() => console.log("MongoDB connected 🚀"))
  .catch((err) => console.error("MongoDB error:", err));

// ---- Schema ----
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

// ---- Members ----
const MEMBERS = ["Rohan", "Saurav", "Sajan", "Amit", "Rajan", "Kuldeep"];

// ---- Ensure Totals Exist ----
async function initTotals() {
  for (let name of MEMBERS) {
    const exists = await Total.findOne({ name });
    if (!exists) {
      await Total.create({ name, count: 0 });
    }
  }
}
initTotals();

// ---- ADD THROW ----
app.post("/api/add-throw", async (req, res) => {
  try {
    const { name } = req.body;
    const today = new Date().toISOString().split("T")[0];

    await Throw.create({ name, date: today });
    await Total.updateOne({ name }, { $inc: { count: 1 } });

    res.json({ message: `${name} throw added 👍` });
  } catch (err) {
    res.status(500).json({ message: "Failed to add throw ❌", err });
  }
});

// ---- GET SUMMARY ----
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
    res.status(500).json({ message: "Server error ❌" });
  }
});

// ---- RESET ALL (Protected by PIN) ----
app.post("/api/reset-all", async (req, res) => {
  const { pin } = req.body;

  if (pin !== "1234") {
    return res.status(401).json({ message: "Invalid PIN ❌" });
  }

  try {
    await Throw.deleteMany({});
    await Total.updateMany({}, { $set: { count: 0 } });

    // Important Fix: recreate if totals missing
    await initTotals();

    res.json({ message: "All data reset successfully 🎉" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Reset failed ❌", error: err });
  }
});

// ---- Test Route ----
app.get("/", (req, res) => {
  res.send("Kachra Tracker API is running ♻️");
});

// ---- Start Server ----
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT} 🚀`));
