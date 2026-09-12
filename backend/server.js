/**
 * AI Lecture Support - Backend entry point
 *
 * Run: npm run dev  (or npm start)
 * By default the server runs at http://localhost:5001
 *
 * Before first run: `npm run migrate` to create the database tables.
 */

require("dotenv").config();

// TEMPORARY DIAGNOSTIC — remove after confirming DATABASE_URL is correct
if (!process.env.DATABASE_URL) {
  console.warn("⚠️  DATABASE_URL is NOT set. The app will try localhost and fail.");
} else {
  const masked = process.env.DATABASE_URL.replace(/:\/\/([^:]+):([^@]+)@/, "://$1:****@");
  console.log(`✅ DATABASE_URL is set: ${masked}`);
}

const express = require("express");
const cors = require("cors");

const authRoutes = require("./src/routes/auth");
const lectureRoutes = require("./src/routes/lecture");

const app = express();
const PORT = process.env.PORT || 5001;

app.use(cors());
app.use(express.json());

app.get("/", (req, res) => {
  res.json({ status: "ok", message: "AI Lecture Support API is running" });
});

app.get("/health", (req, res) => {
  res.json({ status: "healthy" });
});

app.use("/api/auth", authRoutes);
app.use("/api/lecture", lectureRoutes);

// Generic error-handling middleware (also catches errors thrown by multer,
// e.g. file too large / wrong file type)
app.use((err, req, res, next) => {
  console.error(err);
  res.status(err.status || 500).json({
    error: err.message || "An unknown error occurred.",
  });
});

app.listen(PORT, () => {
  console.log(`AI Lecture Support API is running at http://localhost:${PORT}`);
});
