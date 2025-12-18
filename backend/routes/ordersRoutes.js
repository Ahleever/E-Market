// backend/routes/ordersRoutes.js
import express from "express";
import { pool } from "../db.js";

const router = express.Router();

// <----- guard: only logged-in customers ----->
function requireCustomer(req, res, next) {
  const user = req.session?.user;
  if (!user || user.role !== "customer") {
    return res.status(401).json({ ok: false, message: "Unauthorized" });
  }
  next();
}

// <----- helper: generate human-readable order number ----->
function makeOrderNumber() {
  const d = new Date();
  const ymd = [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("");
  const r = Math.floor(Math.random() * 9000) + 1000;
  return `ORD-${ymd}-${r}`;
}

// <----- helper: merge duplicate product IDs and sum qty ----->
function coalesceItems(rawItems = []) {
  const map = new Map();
  for (const it of rawItems) {
    const id = Number(it.product_id);
    const qty = Math.max(1, Number(it.qty || 1));
    if (!id || !qty) continue;
    map.set(id, (map.get(id) || 0) + qty);
  }
  return Array.from(map, ([product_id, qty]) => ({ product_id, qty }));
}

// <----- helper: build bulk INSERT for order_items ----->
function buildBulkInsert(tableColumns, rows) {
  const desired = [
    "order_id",
    "product_id",
    "name",
    "price_cents",
    "qty",
    "line_total_cents",
  ];
  const cols = desired.filter((c) => tableColumns.includes(c));
  if (!cols.length) throw new Error("order_items has no usable columns");
  const placeholders = rows.map(() => `(${cols.map(() => "?").join(",")})`).join(",");
  const values = [];
  for (const r of rows) for (const c of cols) values.push(r[c] ?? null);
  const sql = `INSERT INTO order_items (${cols.join(",")}) VALUES ${placeholders}`;
  return { sql, values };
}

// <----- health check for orders router ----->
router.get("/ping", (_req, res) =>
  res.json({ ok: true, message: "orders router alive" })
);

// <----- create order directly from posted items ----->
router.post("/", requireCustomer, async (req, res) => {
  const userId = req.session.user.id;

  try {
    const items = coalesceItems(Array.isArray(req.body?.items) ? req.body.items : []);
    if (!items.length) return res.status(400).json({ ok: false, message: "No items" });

    const ids = items.map((i) => Number(i.product_id));
    const [rows] = await pool.query(
      `SELECT id, name, price_cents
         FROM products
        WHERE id IN (${ids.map(() => "?").join(",")}) AND is_active = 1`,
      ids
    );

    const products = rows.map((p) => ({
      ...p,
      id: Number(p.id),
      price_cents: Number(p.price_cents),
    }));
    const byId = new Map(products.map((p) => [p.id, p]));
    if (!items.every((it) => byId.has(Number(it.product_id)))) {
      return res.status(400).json({ ok: false, message: "Some products not found" });
    }

    let subtotal = 0;
    const orderItems = items.map((it) => {
      const p = byId.get(Number(it.product_id));
      const line = p.price_cents * it.qty;
      subtotal += line;
      return {
        product_id: p.id,
        name: p.name,
        price_cents: p.price_cents,
        qty: it.qty,
        line_total_cents: line,
      };
    });

    const shipping = 0,
      tax = 0,
      discount = 0;
    const total = subtotal + shipping + tax - discount;
    const orderNumber = makeOrderNumber();

    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();

      const [ordRes] = await conn.query(
        `INSERT INTO orders
          (user_id, order_number, status, subtotal_cents, shipping_cents, tax_cents, discount_cents, total_cents, placed_at)
         VALUES (?, ?, 'pending', ?, ?, ?, ?, ?, NOW())`,
        [userId, orderNumber, subtotal, shipping, tax, discount, total]
      );
      const orderId = ordRes.insertId;

      const [colsRows] = await conn.query(`SHOW COLUMNS FROM order_items`);
      const tableColumns = colsRows.map((r) => r.Field);

      const rowsWithOrderId = orderItems.map((oi) => ({ order_id: orderId, ...oi }));
      const { sql, values } = buildBulkInsert(tableColumns, rowsWithOrderId);
      await conn.query(sql, values);

      await conn.commit();
      return res
        .status(201)
        .json({ ok: true, order_id: orderId, order_number: orderNumber, total_cents: total });
    } catch (e) {
      await conn.rollback();
      console.error("Order insert failed:", e);
      return res.status(500).json({ ok: false, message: "Failed to create order" });
    } finally {
      conn.release();
    }
  } catch (e) {
    console.error("Order error:", e);
    return res.status(500).json({ ok: false, message: "Server error" });
  }
});

// <----- get current customer's orders with items ----->
router.get("/mine", requireCustomer, async (req, res) => {
  const userId = req.session.user.id;
  try {
    const [orders] = await pool.query(
      `SELECT id, order_number, status, subtotal_cents, shipping_cents, tax_cents, discount_cents, total_cents, placed_at
         FROM orders
        WHERE user_id = ?
        ORDER BY created_at DESC`,
      [userId]
    );
    if (!orders.length) return res.json({ ok: true, orders: [] });

    const ids = orders.map((o) => o.id);
    const [items] = await pool.query(
      `SELECT order_id, product_id, name, price_cents, qty, line_total_cents
         FROM order_items
        WHERE order_id IN (${ids.map(() => "?").join(",")})`,
      ids
    );

    const itemsByOrder = new Map();
    for (const it of items) {
      if (!itemsByOrder.has(it.order_id)) itemsByOrder.set(it.order_id, []);
      itemsByOrder.get(it.order_id).push(it);
    }

    const enriched = orders.map((o) => ({ ...o, items: itemsByOrder.get(o.id) || [] }));
    res.json({ ok: true, orders: enriched });
  } catch (e) {
    console.error("GET /orders/mine error:", e);
    res.status(500).json({ ok: false, message: "Failed to load orders" });
  }
});

// <----- mark order as received for current customer ----->
router.put("/:id/received", requireCustomer, async (req, res) => {
  const userId = req.session.user.id;
  const orderId = Number(req.params.id);
  try {
    const [r] = await pool.query(
      `UPDATE orders
          SET status = 'received', updated_at = NOW()
        WHERE id = ? AND user_id = ? AND status <> 'received'`,
      [orderId, userId]
    );
    if (r.affectedRows === 0) {
      return res.status(404).json({ ok: false, message: "Order not found or already received" });
    }
    res.json({ ok: true, message: "Order marked as received" });
  } catch (e) {
    console.error("PUT /orders/:id/received error:", e);
    res.status(500).json({ ok: false, message: "Failed to update order" });
  }
});

export default router;
