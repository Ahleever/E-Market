// backend/routes/authRoutes.js
import { Router } from "express";
import { body } from "express-validator";
import bcrypt from "bcryptjs";
import { pool } from "../db.js";
import { handleValidation } from "../middleware/validate.js";

const router = Router();

// <----- normalize input fields ----->
const normalize = (req, _res, next) => {
  if (!req.body.confirmPassword && req.body["confirm-password"]) {
    req.body.confirmPassword = req.body["confirm-password"];
  }
  if (!req.body.confirmPassword && req.body.confirm_password) {
    req.body.confirmPassword = req.body.confirm_password;
  }
  if (req.body.email) req.body.email = String(req.body.email).trim().toLowerCase();
  if (req.body.first_name) req.body.first_name = String(req.body.first_name).trim();
  if (req.body.last_name) req.body.last_name = String(req.body.last_name).trim();
  next();
};

// <----- register user ----->
router.post(
  "/register",
  normalize,
  [
    body("first_name").trim().isLength({ min: 1 }).withMessage("First name is required"),
    body("last_name").trim().isLength({ min: 1 }).withMessage("Last name is required"),
    body("email").isEmail().withMessage("Valid email is required").normalizeEmail(),
    body("password").isLength({ min: 8 }).withMessage("Password must be at least 8 chars"),
    body("confirmPassword")
      .custom((v, { req }) => v === req.body.password)
      .withMessage("Passwords do not match"),
  ],
  handleValidation,
  async (req, res) => {
    const { first_name, last_name, email, password } = req.body;

    const [rows] = await pool.query(
      "SELECT id FROM users WHERE email = ? LIMIT 1",
      [email]
    );
    if (rows.length) {
      return res.status(409).json({ ok: false, message: "Email already registered" });
    }

    const password_hash = await bcrypt.hash(password, 10);

    try {
      const [result] = await pool.query(
        `INSERT INTO users (email, password_hash, first_name, last_name, role, is_active)
         VALUES (?, ?, ?, ?, 'customer', 1)`,
        [email, password_hash, first_name, last_name]
      );

      req.session.user = {
        id: result.insertId,
        email,
        first_name,
        last_name,
        role: "customer",
      };

      res.status(201).json({
        ok: true,
        message: "Registered successfully",
        user: { id: result.insertId, email, role: "customer" },
      });
    } catch (e) {
      if (e && e.code === "ER_DUP_ENTRY") {
        return res.status(409).json({ ok: false, message: "Email already registered" });
      }
      console.error(e);
      res.status(500).json({ ok: false, message: "DB error while creating user" });
    }
  }
);

// <----- login user ----->
router.post(
  "/login",
  normalize,
  [
    body("email").isEmail().withMessage("Email is required"),
    body("password").isLength({ min: 1 }).withMessage("Password is required"),
  ],
  handleValidation,
  async (req, res) => {
    const { email, password } = req.body;

    const [rows] = await pool.query(
      `SELECT id, email, password_hash, first_name, last_name, role, is_active
       FROM users WHERE email = ? LIMIT 1`,
      [email]
    );
    if (!rows.length) {
      return res.status(401).json({ ok: false, message: "Invalid email or password" });
    }

    const user = rows[0];
    if (!user.is_active) {
      return res.status(403).json({ ok: false, message: "Account is not active" });
    }

    const match = await bcrypt.compare(password, user.password_hash);
    if (!match) {
      return res.status(401).json({ ok: false, message: "Invalid email or password" });
    }

    req.session.user = {
      id: user.id,
      email: user.email,
      first_name: user.first_name,
      last_name: user.last_name,
      role: user.role,
    };

    res.json({
      ok: true,
      message: "Logged in",
      user: { id: user.id, email: user.email, role: user.role },
    });
  }
);

// <----- current session user ----->
router.get("/me", (req, res) => {
  res.json({ ok: true, user: req.session.user || null });
});

// <----- logout user ----->
router.post("/logout", (req, res) => {
  req.session.destroy(() => {
    res.json({ ok: true, message: "Logged out" });
  });
});

// <----- auth guard middleware ----->
export function requireAuth(req, res, next) {
  if (!req.session?.user) {
    return res.status(401).json({ ok: false, message: "Unauthorized" });
  }
  next();
}

export default router;
