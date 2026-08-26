/**
 * Shared PostgreSQL connection pool, used by every route/service that
 * needs the database. Reads the connection string from DATABASE_URL
 * (e.g. the connection string Render's Postgres add-on gives you).
 */

const { Pool } = require("pg");

const useSSL = process.env.PGSSLMODE !== "disable"; // most hosted Postgres (incl. Render) require SSL

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: useSSL ? { rejectUnauthorized: false } : false,
});

pool.on("error", (err) => {
  console.error("Unexpected error on idle database client:", err);
});

module.exports = pool;
