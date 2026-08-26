/**
 * Express middleware that requires a valid JWT in the Authorization header
 * (format: "Bearer <token>"). On success, attaches req.userId for downstream
 * routes to use when scoping queries to the current user's data.
 */

const { verifyToken } = require("../services/authService");

function requireAuth(req, res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;

  if (!token) {
    return res.status(401).json({ error: "Not authenticated. Please log in." });
  }

  try {
    const payload = verifyToken(token);
    req.userId = payload.userId;
    next();
  } catch (err) {
    return res.status(401).json({ error: "Your session has expired. Please log in again." });
  }
}

module.exports = { requireAuth };
