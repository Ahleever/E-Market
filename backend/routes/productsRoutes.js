// backend/routes/productsRoutes.js
import { Router } from "express";
import { pool } from "../db.js";

const router = Router();

/* GET all active products (optional ?category=...) */
router.get("/", async (req, res) => {
  try {
    const category = req.query.category;
    const params = [];
    let where = "WHERE is_active = 1";

    if (category) {
      where += " AND category = ?";
      params.push(category);
    }

    const [rows] = await pool.query(
      `
      SELECT 
        id, name, description, category,
        image_url, price_cents, stock_qty,
        is_active, created_at, updated_at
      FROM products
      ${where}
      ORDER BY id DESC
      `,
      params
    );

    const products = rows.map((p) => ({
      id: p.id,
      name: p.name,
      description: p.description || "",
      category: p.category || "general",
      image_url: p.image_url || null,
      price_cents: Number(p.price_cents),
      price: (Number(p.price_cents) / 100).toFixed(2),
      stock_qty: Number(p.stock_qty),
      is_active: !!p.is_active,
    }));

    res.json({ ok: true, products });
  } catch (e) {
    console.error("GET /api/products error:", e);
    res.status(500).json({ ok: false, message: "Failed to load products" });
  }
});

/* GET all categories with item counts */
router.get("/categories", async (_req, res) => {
  try {
    const [rows] = await pool.query(
      `
      SELECT category, COUNT(*) AS count
      FROM products
      WHERE is_active = 1
      GROUP BY category
      ORDER BY category ASC
      `
    );

    res.json({ ok: true, categories: rows });
  } catch (e) {
    console.error("GET /api/products/categories error:", e);
    res.status(500).json({ ok: false, message: "Failed to load categories" });
  }
});

export default router;
