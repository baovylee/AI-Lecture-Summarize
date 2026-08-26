/**
 * Authentication routes: signup, login, and a "me" endpoint the frontend
 * uses on load to check whether a stored token is still valid.
 */

const express = require("express");
const pool = require("../db/pool");
const { hashPassword, verifyPassword, generateToken } = require("../services/authService");
const { requireAuth } = require("../middleware/authMiddleware");

const router = express.Router();

router.post("/signup", express.json(), async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password || password.length < 8) {
    return res.status(400).json({
      error: "Email and a password of at least 8 characters are required.",
    });
  }

  const normalizedEmail = email.trim().toLowerCase();

  try {
    const existing = await pool.query("SELECT id FROM users WHERE email = $1", [normalizedEmail]);
    if (existing.rows.length > 0) {
      return res.status(409).json({ error: "An account with this email already exists." });
    }

    const passwordHash = await hashPassword(password);
    const result = await pool.query(
      "INSERT INTO users (email, password_hash) VALUES ($1, $2) RETURNING id, email",
      [normalizedEmail, passwordHash]
    );

    const user = result.rows[0];
    const token = generateToken(user.id);

    return res.status(201).json({ token, user: { id: user.id, email: user.email } });
  } catch (err) {
    console.error("Signup error:", err);
    return res.status(500).json({ error: "Could not create your account. Please try again." });
  }
});

router.post("/login", express.json(), async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: "Email and password are required." });
  }

  const normalizedEmail = email.trim().toLowerCase();

  try {
    const result = await pool.query(
      "SELECT id, email, password_hash FROM users WHERE email = $1",
      [normalizedEmail]
    );
    const user = result.rows[0];

    if (!user || !(await verifyPassword(password, user.password_hash))) {
      return res.status(401).json({ error: "Incorrect email or password." });
    }

    const token = generateToken(user.id);
    return res.json({ token, user: { id: user.id, email: user.email } });
  } catch (err) {
    console.error("Login error:", err);
    return res.status(500).json({ error: "Could not log you in. Please try again." });
  }
});

/**
 * GET /api/auth/me
 * Used by the frontend on app load to verify a stored token is still valid
 * and fetch the current user's info.
 */
router.get("/me", requireAuth, async (req, res) => {
  try {
    const result = await pool.query("SELECT id, email FROM users WHERE id = $1", [req.userId]);
    const user = result.rows[0];
    if (!user) return res.status(404).json({ error: "User not found." });
    return res.json({ user });
  } catch (err) {
    console.error("Error in /me:", err);
    return res.status(500).json({ error: "Could not load your account." });
  }
});

module.exports = router;
