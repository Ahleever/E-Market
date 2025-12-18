// backend/db.js  <--- MySQL connection pool --->
import mysql from "mysql2/promise";
import dotenv from "dotenv";
dotenv.config();

const isProd = process.env.NODE_ENV === "production";

const poolConfig = {
  host: process.env.DB_HOST || "localhost",
  port: process.env.DB_PORT ? Number(process.env.DB_PORT) : 3306,
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD ?? "",
  database: process.env.DB_NAME || "db_ecommerce",
  waitForConnections: true,
  connectionLimit: Number(process.env.DB_POOL_SIZE || 10),
  queueLimit: 0,
  namedPlaceholders: true,
  multipleStatements: false,
  supportBigNumbers: true,
  bigNumberStrings: true,
  dateStrings: true,
};

if (!process.env.DB_PASSWORD && isProd) {
  console.warn("[db] Warning: DB_PASSWORD is empty in production.");
}

export const pool = mysql.createPool(poolConfig);

// simple connection check in development
if (!isProd) {
  (async () => {
    try {
      await pool.query("SELECT 1");
      console.log(
        `[db] Connected @ ${poolConfig.host}:${poolConfig.port} (${poolConfig.database})`
      );
    } catch (err) {
      console.error("[db] Connection error:", err?.message || err);
    }
  })();
}
