const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
require("dotenv").config();

const app = express();

// Middlewares
const allowedOrigins = [
  "http://localhost:3000",
  "https://room-trash-tracking.vercel.app"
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
      enum: MEMBERS,
    },
  },
  { timestamps: true }
);

const Throw = mongoose.model("Throw", throwSchema);

// --- Today Time Range ---
function getTodayRange() {
  const start = new Date();
  start.setHours(0, 0, 0, 0);

  const end = new Date();
  end.setHours(23, 59, 59, 999);

  return { start, end };
}

// ---- ROUTES ----

// Health check
app.get("/", (req, res) => {
  res.send("Kachra Tracker API is running 🚮");
});

// Add new throw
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

// Summary (today + totals + leaderboard)
app.get("/api/summary", async (req, res) => {
  try {
    const allThrows = await Throw.find().sort({ createdAt: -1 });

    const { start, end } = getTodayRange();
    const todayThrows = await Throw.find({
      createdAt: { $gte: start, $lte: end },
    }).sort({ createdAt: -1 });

    const totalsMap = {};
    MEMBERS.forEach((m) => (totalsMap[m] = 0));

    allThrows.forEach((t) => {
      totalsMap[t.name]++;
    });

    const totalsArray = MEMBERS.map((m) => ({
      name: m,
      count: totalsMap[m],
    }));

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

// 🔐 RESET ALL (Everything to Zero)
app.post("/api/reset-all", async (req, res) => {
  const { pin } = req.body;

  if (pin !== "1234") {
    return res.status(401).json({ message: "Wrong PIN ❌" });
  }

  try {
    await Throw.deleteMany({}); // All data deleted
    res.json({ message: "All data reset successfully! 🎉" });
  } catch (err) {
    console.error("Reset Error:", err);
    res.status(500).json({ message: "Reset failed ❌" });
  }
});

// Start Server
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
