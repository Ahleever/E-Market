// backend/routes/productsRoutes.js
import { Router } from "express";
import { pool } from "../db.js";

const router = Router();


router.get("/", async (_req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT id, name, description, price_cents, stock_qty
       FROM products
       WHERE is_active = 1
       ORDER BY id DESC`
    );

    // Normalize payload for the frontend (return price in dollars too)
    const products = rows.map(p => ({
      id: p.id,
      name: p.name,
      description: p.description,
      price_cents: p.price_cents,
      price: (p.price_cents / 100).toFixed(2),
      stock_qty: p.stock_qty,
    }));

    res.json({ ok: true, products });
  } catch (e) {
    console.error(e);
    res.status(500).json({ ok: false, message: "Failed to load products" });
  }
});

export default router;
