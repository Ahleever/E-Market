// backend/routes/adminRoutes.js
import { Router } from "express";
import { pool } from "../db.js";
import { body, param } from "express-validator";
import multer from "multer";
import path from "node:path";
import fs from "node:fs";
import { fileURLToPath } from "node:url";

// <----- path helpers ----->
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const router = Router();

// <----- admin guard ----->
function requireAdmin(req, res, next) {
  const u = req.session?.user;
  if (!u || u.role !== "admin") {
    return res.status(403).json({ ok: false, message: "Admin only" });
  }
  next();
}
router.use(requireAdmin);

// <----- file upload config ----->
const projectRoot = path.resolve(__dirname, "..", "..");
const uploadsRoot = path.join(projectRoot, "uploads");
const productUploadsDir = path.join(uploadsRoot, "products");
fs.mkdirSync(productUploadsDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, productUploadsDir),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname) || ".jpg";
    const base = path.basename(file.originalname, ext).replace(/\s+/g, "_");
    cb(null, `${base}_${Date.now()}${ext}`);
  },
});

function imageFilter(_req, file, cb) {
  if (file.mimetype?.startsWith("image/")) return cb(null, true);
  cb(new Error("Only image files are allowed"));
}

const upload = multer({
  storage,
  fileFilter: imageFilter,
  limits: { fileSize: 5 * 1024 * 1024 },
});

// <----- helpers ----->
function toCentsFromUSD(s) {
  if (s === undefined || s === null || s === "") return undefined;
  const n = Number(s);
  if (!Number.isFinite(n) || n < 0) return NaN;
  return Math.round(n * 100);
}
const ALLOWED_CATEGORIES = new Set(["general", "electronics", "fashion"]);

// <===== PRODUCTS =====>

// <----- list products ----->
router.get("/products", async (req, res) => {
  try {
    const { search = "", category = "" } = req.query || {};
    const params = [];
    let sql = `
      SELECT id, name, description, category, image_url,
             price_cents, stock_qty, is_active, created_at, updated_at
      FROM products
      WHERE 1=1
    `;
    if (search) {
      sql += " AND (name LIKE ? OR description LIKE ?)";
      params.push(`%${search}%`, `%${search}%`);
    }
    if (category) {
      sql += " AND category = ?";
      params.push(category);
    }
    sql += " ORDER BY id DESC";
    const [rows] = await pool.query(sql, params);
    res.json({ ok: true, products: rows });
  } catch (err) {
    console.error("GET /admin/products error:", err);
    res.status(500).json({ ok: false, message: "Server error" });
  }
});

// <----- create product ----->
router.post("/products", upload.single("image"), async (req, res) => {
  try {
    const {
      name,
      description = null,
      category = "general",
      image_url: imageUrlFromBody = null,
      price_usd,
      price_cents: pcBody,
      stock_qty = 0,
      is_active = 1,
    } = req.body || {};

    if (!name || String(name).trim().length < 2) {
      return res
        .status(400)
        .json({ ok: false, message: "Name is required (min 2 chars)" });
    }

    let price_cents;
    if (price_usd !== undefined) {
      price_cents = toCentsFromUSD(price_usd);
    } else if (pcBody !== undefined) {
      const n = Number(pcBody);
      price_cents = Number.isInteger(n) && n >= 0 ? n : NaN;
    }
    if (!Number.isInteger(price_cents) || price_cents < 0) {
      return res
        .status(400)
        .json({ ok: false, message: "Valid price is required" });
    }

    const cat = ALLOWED_CATEGORIES.has(String(category))
      ? String(category)
      : "general";

    let finalImageUrl = null;
    if (req.file) finalImageUrl = `/uploads/products/${req.file.filename}`;
    else if (imageUrlFromBody) finalImageUrl = String(imageUrlFromBody).trim();

    const stock = Math.max(0, Number(stock_qty) || 0);
    const active = String(is_active) === "0" ? 0 : 1;

    const [r] = await pool.query(
      `INSERT INTO products (name, description, category, image_url, price_cents, stock_qty, is_active)
       VALUES (?,?,?,?,?,?,?)`,
      [name.trim(), description || null, cat, finalImageUrl, price_cents, stock, active]
    );

    const [rows] = await pool.query(`SELECT * FROM products WHERE id = ?`, [
      r.insertId,
    ]);
    return res.status(201).json({ ok: true, product: rows[0] });
  } catch (err) {
    console.error("POST /admin/products error:", err);
    return res.status(500).json({ ok: false, message: "Server error" });
  }
});

// <----- update product ----->
router.put(
  "/products/:id",
  upload.single("image"),
  param("id").isInt({ min: 1 }),
  async (req, res) => {
    const id = Number(req.params.id);
    try {
      const {
        name,
        description,
        category,
        image_url: imageUrlFromBody,
        price_usd,
        price_cents: pcBody,
        stock_qty,
        is_active,
      } = req.body || {};

      const sets = [];
      const vals = [];

      if (name !== undefined) {
        sets.push("name = ?");
        vals.push(name?.trim() || null);
      }
      if (description !== undefined) {
        sets.push("description = ?");
        vals.push(description || null);
      }
      if (category !== undefined) {
        const cat = ALLOWED_CATEGORIES.has(String(category))
          ? String(category)
          : "general";
        sets.push("category = ?");
        vals.push(cat);
      }

      if (req.file) {
        const newUrl = `/uploads/products/${req.file.filename}`;
        sets.push("image_url = ?");
        vals.push(newUrl);
      } else if (imageUrlFromBody !== undefined) {
        sets.push("image_url = ?");
        vals.push(imageUrlFromBody || null);
      }

      if (price_usd !== undefined) {
        const cents = toCentsFromUSD(price_usd);
        if (!Number.isInteger(cents) || cents < 0) {
          return res.status(400).json({ ok: false, message: "Invalid price_usd" });
        }
        sets.push("price_cents = ?");
        vals.push(cents);
      } else if (pcBody !== undefined) {
        const n = Number(pcBody);
        if (!Number.isInteger(n) || n < 0) {
          return res
            .status(400)
            .json({ ok: false, message: "Invalid price_cents" });
        }
        sets.push("price_cents = ?");
        vals.push(n);
      }

      if (stock_qty !== undefined) {
        const s = Number(stock_qty);
        if (!Number.isInteger(s) || s < 0) {
          return res.status(400).json({ ok: false, message: "Invalid stock_qty" });
        }
        sets.push("stock_qty = ?");
        vals.push(s);
      }

      if (is_active !== undefined) {
        const a = String(is_active) === "0" ? 0 : 1;
        sets.push("is_active = ?");
        vals.push(a);
      }

      if (sets.length === 0) {
        return res
          .status(400)
          .json({ ok: false, message: "No valid fields to update" });
      }

      const sql = `UPDATE products SET ${sets.join(
        ", "
      )}, updated_at = CURRENT_TIMESTAMP WHERE id = ?`;
      vals.push(id);

      const [r] = await pool.query(sql, vals);
      if (r.affectedRows === 0)
        return res.status(404).json({ ok: false, message: "Not found" });

      const [rows] = await pool.query(`SELECT * FROM products WHERE id = ?`, [
        id,
      ]);
      res.json({ ok: true, product: rows[0] });
    } catch (err) {
      console.error("PUT /admin/products/:id error:", err);
      res.status(500).json({ ok: false, message: "Server error" });
    }
  }
);

// <----- toggle product active ----->
router.patch(
  "/products/:id/active",
  param("id").isInt({ min: 1 }),
  body("is_active").isInt({ min: 0, max: 1 }),
  async (req, res) => {
    try {
      const id = Number(req.params.id);
      const active = Number(req.body.is_active) === 1 ? 1 : 0;
      const [r] = await pool.query(
        `UPDATE products SET is_active=?, updated_at=CURRENT_TIMESTAMP WHERE id=?`,
        [active, id]
      );
      if (r.affectedRows === 0)
        return res.status(404).json({ ok: false, message: "Not found" });
      res.json({ ok: true, id, is_active: active });
    } catch (err) {
      console.error("PATCH /admin/products/:id/active error:", err);
      res.status(500).json({ ok: false, message: "Server error" });
    }
  }
);

// <----- delete product ----->
router.delete(
  "/products/:id",
  param("id").isInt({ min: 1 }),
  async (req, res) => {
    try {
      const id = Number(req.params.id);
      const [r] = await pool.query(`DELETE FROM products WHERE id = ?`, [id]);
      if (r.affectedRows === 0)
        return res.status(404).json({ ok: false, message: "Not found" });
      res.json({ ok: true });
    } catch (err) {
      console.error("DELETE /admin/products/:id error:", err);
      res.status(500).json({ ok: false, message: "Server error" });
    }
  }
);

// <===== ORDERS =====>

// <----- list orders ----->
router.get("/orders", async (_req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT o.id, o.order_number, o.status, o.subtotal_cents, o.total_cents, o.placed_at,
             CONCAT(u.first_name, ' ', u.last_name) AS customer, u.email
      FROM orders o
      JOIN users u ON o.user_id = u.id
      ORDER BY o.id DESC
    `);
    res.json({ ok: true, orders: rows });
  } catch (err) {
    console.error("GET /admin/orders error:", err);
    res.status(500).json({ ok: false, message: "Server error" });
  }
});

// <----- single order with items ----->
router.get("/orders/:id", param("id").isInt({ min: 1 }), async (req, res) => {
  try {
    const id = Number(req.params.id);
    const [[order]] = await pool.query(
      `SELECT o.*, CONCAT(u.first_name, ' ', u.last_name) AS customer, u.email
       FROM orders o JOIN users u ON o.user_id=u.id
       WHERE o.id=?`,
      [id]
    );
    if (!order) return res.status(404).json({ ok: false, message: "Not found" });

    const [items] = await pool.query(
      `SELECT oi.id, oi.product_id, oi.name, oi.price_cents, oi.qty, oi.line_total_cents
       FROM order_items oi WHERE oi.order_id=?`,
      [id]
    );
    res.json({ ok: true, order, items });
  } catch (err) {
    console.error("GET /admin/orders/:id error:", err);
    res.status(500).json({ ok: false, message: "Server error" });
  }
});

// <----- update order status ----->
router.put(
  "/orders/:id/status",
  param("id").isInt({ min: 1 }),
  body("status").isString().trim().isLength({ min: 2, max: 30 }),
  async (req, res) => {
    try {
      const id = Number(req.params.id);
      const { status } = req.body;
      const [r] = await pool.query(`UPDATE orders SET status=? WHERE id=?`, [
        status,
        id,
      ]);
      if (r.affectedRows === 0)
        return res.status(404).json({ ok: false, message: "Not found" });
      res.json({ ok: true, id, status });
    } catch (err) {
      console.error("PUT /admin/orders/:id/status error:", err);
      res.status(500).json({ ok: false, message: "Server error" });
    }
  }
);

// <===== USERS =====>

// <----- list users ----->
router.get("/users", async (_req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT id, first_name, last_name, email, role, is_active, created_at
       FROM users ORDER BY id DESC`
    );
    res.json({ ok: true, users: rows });
  } catch (err) {
    console.error("GET /admin/users error:", err);
    res.status(500).json({ ok: false, message: "Server error" });
  }
});

// <----- change user role ----->
router.put(
  "/users/:id/role",
  param("id").isInt({ min: 1 }),
  body("role").isIn(["admin", "customer"]),
  async (req, res) => {
    try {
      const id = Number(req.params.id);
      const { role } = req.body;
      const [r] = await pool.query(`UPDATE users SET role=? WHERE id=?`, [
        role,
        id,
      ]);
      if (r.affectedRows === 0)
        return res.status(404).json({ ok: false, message: "Not found" });
      res.json({ ok: true, id, role });
    } catch (err) {
      console.error("PUT /admin/users/:id/role error:", err);
      res.status(500).json({ ok: false, message: "Server error" });
    }
  }
);

// <----- toggle user active ----->
router.patch(
  "/users/:id/active",
  param("id").isInt({ min: 1 }),
  body("is_active").isInt({ min: 0, max: 1 }),
  async (req, res) => {
    try {
      const id = Number(req.params.id);
      const active = Number(req.body.is_active) === 1 ? 1 : 0;
      const [r] = await pool.query(`UPDATE users SET is_active=? WHERE id=?`, [
        active,
        id,
      ]);
      if (r.affectedRows === 0)
        return res.status(404).json({ ok: false, message: "Not found" });
      res.json({ ok: true, id, is_active: active });
    } catch (err) {
      console.error("PATCH /admin/users/:id/active error:", err);
      res.status(500).json({ ok: false, message: "Server error" });
    }
  }
);

// <===== CONTACT MESSAGES =====>

// <----- list messages ----->
router.get("/messages", async (_req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT id, name, email, message, created_at
       FROM contact_messages
       ORDER BY id DESC`
    );
    res.json({ ok: true, messages: rows });
  } catch (err) {
    console.error("GET /admin/messages error:", err);
    res.status(500).json({ ok: false, message: "Server error" });
  }
});

// <----- resolve message ----->
router.put(
  "/messages/:id/resolve",
  param("id").isInt({ min: 1 }),
  body("resolved").isInt({ min: 0, max: 1 }),
  async (req, res) => {
    try {
      const id = Number(req.params.id);
      const resolved = Number(req.body.resolved) === 1 ? 1 : 0;
      const admin_note = req.body.admin_note || null;
      const [r] = await pool.query(
        `UPDATE contact_messages SET resolved=?, admin_note=? WHERE id=?`,
        [resolved, admin_note, id]
      );
      if (r.affectedRows === 0)
        return res.status(404).json({ ok: false, message: "Not found" });
      res.json({ ok: true, id, resolved, admin_note });
    } catch (err) {
      console.error("PUT /admin/messages/:id/resolve error:", err);
      res.status(500).json({ ok: false, message: "Server error" });
    }
  }
);

// <----- delete message ----->
router.delete(
  "/messages/:id",
  param("id").isInt({ min: 1 }),
  async (req, res) => {
    try {
      const id = Number(req.params.id);
      const [r] = await pool.query(`DELETE FROM contact_messages WHERE id=?`, [
        id,
      ]);
      if (r.affectedRows === 0)
        return res.status(404).json({ ok: false, message: "Not found" });
      res.json({ ok: true });
    } catch (err) {
      console.error("DELETE /admin/messages/:id error:", err);
      res.status(500).json({ ok: false, message: "Server error" });
    }
  }
);

// <===== STATS / DASHBOARD =====>

// <----- simple stats ----->
router.get("/stats", async (_req, res) => {
  try {
    const [[users]] = await pool.query(`SELECT COUNT(*) AS c FROM users`);
    const [[products]] = await pool.query(`SELECT COUNT(*) AS c FROM products`);
    const [[orders]] = await pool.query(`SELECT COUNT(*) AS c FROM orders`);
    const [[sales30]] = await pool.query(
      `SELECT COALESCE(SUM(total_cents),0) AS cents
       FROM orders
       WHERE placed_at >= (CURRENT_DATE - INTERVAL 30 DAY)`
    );
    res.json({
      ok: true,
      users: users.c,
      products: products.c,
      orders: orders.c,
      sales_last_30_days_cents: Number(sales30.cents) || 0,
    });
  } catch (err) {
    console.error("GET /admin/stats error:", err);
    res.status(500).json({ ok: false, message: "Server error" });
  }
});

export default router;
