// server.js
import path from "node:path";
import fs from "node:fs";
import express from "express";
import session from "express-session";
import dotenv from "dotenv";
import { fileURLToPath } from "node:url";

// Routes
import publicRoutes from "./routes/publicRoutes.js";
import authRoutes from "./routes/authRoutes.js";
import productsRoutes from "./routes/productsRoutes.js";
import cartRoutes from "./routes/cartRoutes.js";
import ordersRoutes from "./routes/ordersRoutes.js";
import adminRoutes from "./routes/adminRoutes.js";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

/* ------------------------------ Basics ------------------------------ */
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

/* --------------------------- Sessions (LOCAL) ----------------------- */
/**
 * Local-only session: no HTTPS, no proxy, no long-lived cookie.
 * - secure:false works on http://localhost
 * - no maxAge => session cookie (clears when browser closes)
 */
app.use(
  session({
    name: "sid",
    secret: "dev-only-secret", // fine for local dev
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      sameSite: "lax",
      secure: false, // IMPORTANT for localhost (no HTTPS)
      // maxAge: undefined, // session ends when browser closes
    },
  })
);

/* ------------------------------ APIs -------------------------------- */
app.use("/api", publicRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/products", productsRoutes);
app.use("/api/cart", cartRoutes);
app.use("/api/orders", ordersRoutes);
app.use("/api/admin", adminRoutes);

/* --------------------------- Paths/Dirs ------------------------------ */
const publicRoot = path.resolve(__dirname, ".."); // your frontend root

// Serve uploaded files at /uploads
const uploadsDir = path.resolve(publicRoot, "uploads");
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });
app.use("/uploads", express.static(uploadsDir));

/* ---------------------- Page Access Control (HTML) ------------------- */
/**
 * IMPORTANT: This guard runs BEFORE express.static.
 * It only blocks HTML pages. Assets (css/js/img) remain public.
 */
app.use((req, res, next) => {
  // Skip APIs & uploads
  if (req.path.startsWith("/api") || req.path.startsWith("/uploads")) return next();

  const user = req.session?.user;
  const p = req.path;

  // Only guard HTML page requests (including "/")
  const isHtmlPage = p === "/" || p.endsWith(".html");
  if (!isHtmlPage) return next();

  // Public pages
  const PUBLIC = new Set([
    "/",
    "/index.html",
    "/login.html",
    "/register.html",
    "/contact_us_v1.html",
  ]);
  if (PUBLIC.has(p)) return next();

  // Customer-only pages
  const CUSTOMER = new Set(["/mycart.html", "/orders.html"]);
  if (CUSTOMER.has(p)) {
    if (!user) return res.redirect("/login.html");
    return next();
  }

  // Admin-only pages
  const ADMIN = new Set([
    "/Admin.html",
    "/admin_products.html",
    "/admin_orders.html",
    "/admin_messages.html",
    "/admin_users.html",
  ]);
  if (ADMIN.has(p)) {
    if (!user) return res.redirect("/login.html");
    if (user.role !== "admin") return res.redirect("/index.html");
    return next();
  }

  // Default allow
  next();
});

/* ----------------------- Static Frontend Files ---------------------- */
/**
 * Safe to serve after the HTML guard.
 * This should include your .html, .css, .js, images, etc.
 */
app.use(
  express.static(publicRoot, {
    dotfiles: "ignore",
  })
);

/* ------------------------------ Health ------------------------------- */
app.get("/healthz", (_req, res) => res.json({ ok: true }));

/* -------------------------- Error Handler ---------------------------- */
app.use((err, _req, res, _next) => {
  console.error("Server error:", err);
  res.status(500).json({ ok: false, message: "Internal server error" });
});

/* ------------------------------ Fallback ----------------------------- */
app.get("*", (_req, res) => {
  res.sendFile(path.join(publicRoot, "index.html"));
});

/* ------------------------------ Start ------------------------------- */
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server running locally on http://localhost:${PORT}`);
});
