const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
require("dotenv").config();

const app = express();
app.use(express.json());

// Allowed Origins
const allowedOrigins = [
  "http://localhost:3000",
  "https://room-trash-tracking.vercel.app"
];

app.use(cors({
  origin: allowedOrigins,
  methods: ["GET", "POST"],
  allowedHeaders: ["Content-Type"],
}));

// MongoDB Connect
mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log("MongoDB connected"))
  .catch(err => console.error("MongoDB error:", err));

// Schema
const ThrowSchema = new mongoose.Schema({
  name: String,
  date: String,
});
const Throw = mongoose.model("Throw", ThrowSchema);

const MEMBERS = ["Rohan", "Saurav", "Sajan", "Amit", "Rajan", "Kuldeep"];

// API — Summary
app.get("/api/summary", async (req, res) => {
  try {
    const all = await Throw.find();
    const todayDate = new Date().toDateString();
    const today = await Throw.find({ date: todayDate });

    const totals = MEMBERS.map(name => ({
      name,
      count: all.filter(t => t.name === name).length
    }));

    const leaderboard = [...totals].sort((a, b) => b.count - a.count);

    res.json({ todayThrows: today, totals, leaderboard });
  } catch {
    res.status(500).json({ message: "Server error" });
  }
});

// API — Add Throw (PIN Protected via Frontend)
app.post("/api/throws", async (req, res) => {
  const { name, pin } = req.body;
  if (pin !== "1234") return res.status(401).json({ message: "Invalid PIN" });

  try {
    const throwEntry = new Throw({ name, date: new Date().toDateString() });
    await throwEntry.save();
    res.json({ message: "Added!" });
  } catch {
    res.status(500).json({ message: "Error" });
  }
});

// RESET TODAY (Secure)
app.post("/api/resetToday", async (req, res) => {
  const { pin } = req.body;
  if (pin !== "1234") return res.status(401).json({ message: "Invalid PIN" });

  await Throw.deleteMany({ date: new Date().toDateString() });
  res.json({ message: "Aaj ka data reset ho gaya!" });
});

// RESET ALL TIME (Secure)
app.post("/api/resetAll", async (req, res) => {
  const { pin } = req.body;
  if (pin !== "1234") return res.status(401).json({ message: "Invalid PIN" });

  await Throw.deleteMany({});
  res.json({ message: "All time data reset!" });
});

// Reset ALL DATA (Today + Totals) - PIN Protected
app.post("/api/reset-all", async (req, res) => {
  const { pin } = req.body;
  
  if (pin !== "1234") {
    return res.status(403).json({ message: "Wrong PIN! Access denied." });
  }

  try {
    // Today Reset
    await Today.deleteMany({});

    // Totals reset → Set all counts to 0
    await Total.updateMany({}, { $set: { count: 0 } });

    res.json({ message: "All data reset successfully! 🎉" });
  } catch (err) {
    res.status(500).json({ message: "Reset failed", err });
  }
});

// Root check URL
app.get("/", (_, res) => res.send("Room Kachra API Running 🚮"));

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log("Server running on port", PORT));
