/**
 * AI Lecture Support - Backend entry point
 *
 * Run: npm run dev  (or npm start)
 * By default the server runs at http://localhost:5000
 */

require("dotenv").config();
const express = require("express");
const cors = require("cors");

const lectureRoutes = require("./src/routes/lecture");
const { STORAGE_DIR } = require("./src/middleware/uploadMiddleware");

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// Serve rendered PDF page images (slide-1.png, slide-2.png, ...) so the
// frontend can display the lecture as a slide deck, e.g.
// GET /slides/{fileId}/slide-1.png
app.use("/slides", express.static(STORAGE_DIR));

app.get("/", (req, res) => {
  res.json({ status: "ok", message: "AI Lecture Support API is running" });
});

app.get("/health", (req, res) => {
  res.json({ status: "healthy" });
});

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
  console.log(`✅ AI Lecture Support API is running at http://localhost:${PORT}`);
});
