/**
 * One-off script that creates/updates the database schema.
 * Run with: npm run migrate
 * (Safe to re-run — every statement uses CREATE ... IF NOT EXISTS.)
 */

require("dotenv").config();
const fs = require("fs");
const path = require("path");
const pool = require("./pool");

async function migrate() {
  const sql = fs.readFileSync(path.join(__dirname, "schema.sql"), "utf-8");
  await pool.query(sql);
  console.log("✅ Database schema is up to date.");
  await pool.end();
}

migrate().catch((err) => {
  console.error("❌ Migration failed:", err);
  process.exit(1);
});
