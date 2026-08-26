/**
 * Password hashing + JWT helpers for authentication.
 * Uses bcryptjs (pure JS, no native build step — safer for hosts like Render)
 * and jsonwebtoken for signing/verifying session tokens.
 */

const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const JWT_SECRET = process.env.JWT_SECRET;
const TOKEN_EXPIRES_IN = "7d";
const SALT_ROUNDS = 10;

if (!JWT_SECRET) {
  console.warn(
    "⚠️  JWT_SECRET is not set. Set a long random string in your .env file before deploying — " +
      "without it, auth tokens are signed with 'undefined' and are not secure."
  );
}

async function hashPassword(password) {
  return bcrypt.hash(password, SALT_ROUNDS);
}

async function verifyPassword(password, hash) {
  return bcrypt.compare(password, hash);
}

function generateToken(userId) {
  return jwt.sign({ userId }, JWT_SECRET, { expiresIn: TOKEN_EXPIRES_IN });
}

/** Throws if the token is missing, malformed, expired, or has a bad signature. */
function verifyToken(token) {
  return jwt.verify(token, JWT_SECRET);
}

module.exports = { hashPassword, verifyPassword, generateToken, verifyToken };
