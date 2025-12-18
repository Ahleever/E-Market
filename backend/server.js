// server.js

import path from "node:path";
import express from "express";
import session from "express-session";
import dotenv from "dotenv";
import authRoutes from "./routes/authRoutes.js";
import productsRoutes from "./routes/productsRoutes.js";
import { fileURLToPath } from "node:url";
import crypto from "node:crypto";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

// ---------- Basics ----------
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// If you deploy behind a proxy (Heroku/Render/Nginx), this allows secure cookies in prod
app.set("trust proxy", 1);

// ---------- Sessions ----------
const isProd = process.env.NODE_ENV === "production";
let sessionSecret = process.env.SESSION_SECRET;

if (!sessionSecret) {
  if (isProd) {
    throw new Error("SESSION_SECRET is not set. Add it to your .env before starting the server.");
  } else {
    sessionSecret = crypto.randomBytes(32).toString("hex");
    console.warn("[auth] SESSION_SECRET missing. Using a temporary dev secret (changes each restart).");
  }
}

app.use(
  session({
    secret: sessionSecret,
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      sameSite: "lax",
      secure: isProd, // secure cookies only in production
      maxAge: 7 * 24 * 60 * 60 * 1000
    }
  })
);

// ---------- API routes ----------
app.use("/api/auth", authRoutes);
app.use("/api/products", productsRoutes); // keep products public for homepage

// ---------- Protect specific pages (mycart & orders) ----------
app.use((req, res, next) => {
  // allow APIs and health check
  if (req.path.startsWith("/api") || req.path === "/healthz") return next();

  // allow static assets (CSS, JS, images, etc.)
  if (/\.(css|js|mjs|map|png|jpg|jpeg|gif|svg|ico|webp|woff2?|ttf|eot)$/i.test(req.path)) {
    return next();
  }

  // allow these pages publicly
  const PUBLIC_PAGES = ["/", "/index.html", "/login.html", "/register.html", "/contact_us_v1.html"];
  if (PUBLIC_PAGES.includes(req.path)) return next();

  // restrict these pages to logged-in users
  const PROTECTED_PAGES = ["/mycart.html", "/orders.html"];
  if (PROTECTED_PAGES.includes(req.path) && !req.session?.user) {
    return res.redirect("/login.html");
  }

  // otherwise continue
  return next();
});

// ---------- Static site ----------
const publicRoot = path.resolve(__dirname, "..");
app.use(express.static(publicRoot));

// ---------- Return JSON 404 for unknown API paths ----------
app.use("/api", (_req, res) => res.status(404).json({ ok: false, message: "Not found" }));

// ---------- SPA-style fallback ----------
app.get("*", (_req, res) => {
  res.sendFile(path.join(publicRoot, "index.html"));
});

// ---------- Start ----------
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`✅ Server running at http://localhost:${PORT}`);
});
