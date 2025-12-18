// backend/routes/publicRoutes.js
import { Router } from "express";
import { pool } from "../db.js";

const router = Router();

/**
 * Public route: Contact form
 * POST /api/contact
 */
router.post("/contact", async (req, res) => {
  const { name, email, message } = req.body;

  if (!name || !email || !message) {
    return res.status(400).json({ ok: false, message: "All fields required" });
  }

  try {
    await pool.query(
      `INSERT INTO contact_messages (name, email, message, created_at)
       VALUES (?, ?, ?, NOW())`,
      [name, email, message]
    );
    res.json({ ok: true, message: "Message stored" });
  } catch (err) {
    console.error("DB error:", err);
    res.status(500).json({ ok: false, message: "Server error" });
  }
});

export default router;
