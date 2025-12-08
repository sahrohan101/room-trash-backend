const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
require("dotenv").config();

const app = express();

// Middlewares
const allowedOrigins = [
  "http://localhost:3000",
  "https://room-trash-frontend.vercel.app"
];

app.use(cors({
  origin: allowedOrigins,
  methods: ["GET", "POST"],
  allowedHeaders: ["Content-Type"],
}));

app.use(express.json());

// --- MongoDB Connect ---
mongoose
  .connect(process.env.MONGO_URI)
  .then(() => console.log("MongoDB connected"))
  .catch((err) => console.error("MongoDB error:", err));

// --- Fixed Members ---
const MEMBERS = ["Rohan", "Saurav", "Sajan", "Amit", "Rajan", "Kuldeep"];

// --- Schema & Model ---
const throwSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      enum: MEMBERS, // sirf inhi 6 logon ke naam valid
    },
  },
  { timestamps: true } // createdAt, updatedAt auto add
);

const Throw = mongoose.model("Throw", throwSchema);

// --- Helper: today start & end ---
function getTodayRange() {
  const start = new Date();
  start.setHours(0, 0, 0, 0);

  const end = new Date();
  end.setHours(23, 59, 59, 999);

  return { start, end };
}

// --- ROUTES ---

// 1) Health check
app.get("/", (req, res) => {
  res.send("Kachra Tracker API is running 🚮");
});

// 2) Add new throw (POST /api/throws)
app.post("/api/throws", async (req, res) => {
  try {
    const { name } = req.body;

    if (!name || !MEMBERS.includes(name)) {
      return res.status(400).json({ message: "Invalid member name" });
    }

    const newThrow = await Throw.create({ name });
    res.status(201).json(newThrow);
  } catch (err) {
    console.error("Error adding throw:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// 3) Get summary (today + totals + leaderboard)
app.get("/api/summary", async (req, res) => {
  try {
    // ALL THROWS
    const allThrows = await Throw.find().sort({ createdAt: -1 });

    // TODAY THROWS
    const { start, end } = getTodayRange();
    const todayThrows = await Throw.find({
      createdAt: { $gte: start, $lte: end },
    }).sort({ createdAt: -1 });

    // TOTAL COUNTS per member
    const totalsMap = {};
    MEMBERS.forEach((m) => (totalsMap[m] = 0));

    allThrows.forEach((t) => {
      if (totalsMap[t.name] !== undefined) {
        totalsMap[t.name] += 1;
      }
    });

    const totalsArray = MEMBERS.map((m) => ({
      name: m,
      count: totalsMap[m],
    }));

    // LEADERBOARD (same as totals, but sorted desc)
    const leaderboard = [...totalsArray].sort((a, b) => b.count - a.count);

    res.json({
      todayThrows,
      totals: totalsArray,
      leaderboard,
    });
  } catch (err) {
    console.error("Error getting summary:", err);
    res.status(500).json({ message: "Server error" });
  }
});

// Reset today's data
app.delete("/api/reset/today", async (req, res) => {
  try {
    await Throw.deleteMany({});
    res.json({ message: "Today data reset!" });
  } catch (err) {
    res.status(500).json({ message: "Error resetting today data" });
  }
});

// Reset all-time totals
app.delete("/api/reset/all", async (req, res) => {
  try {
    await Member.updateMany({}, { $set: { count: 0 } });
    await Throw.deleteMany({});
    res.json({ message: "All time data reset!" });
  } catch (err) {
    res.status(500).json({ message: "Error resetting all data" });
  }
});


// --- Start Server ---
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
