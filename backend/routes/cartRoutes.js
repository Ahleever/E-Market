// backend/routes/cartRoutes.js
import { Router } from "express";
import { pool } from "../db.js";

const router = Router();

// <----- get all cart items for current user ----->
router.get("/", async (req, res) => {
  const user = req.session?.user;
  if (!user) return res.status(401).json({ ok: false, message: "Login required" });

  const [rows] = await pool.query(
    `SELECT ci.id, ci.product_id, ci.name, ci.price_cents, ci.qty
       FROM cart_items ci
      WHERE ci.user_id = ?`,
    [user.id]
  );
  res.json({ ok: true, items: rows });
});

// <----- add product to cart (or increase qty) ----->
router.post("/", async (req, res) => {
  const user = req.session?.user;
  if (!user) return res.status(401).json({ ok: false, message: "Login required" });

  const { product_id, qty } = req.body;
  const q = Math.max(1, Number(qty) || 1);

  try {
    const [pRows] = await pool.query(
      `SELECT name, price_cents FROM products WHERE id = ? LIMIT 1`,
      [product_id]
    );
    if (!pRows.length)
      return res.status(404).json({ ok: false, message: "Product not found" });

    const { name, price_cents } = pRows[0];

    await pool.query(
      `INSERT INTO cart_items (user_id, product_id, name, price_cents, qty)
       VALUES (?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE qty = qty + VALUES(qty)`,
      [user.id, product_id, name, price_cents, q]
    );

    res.json({ ok: true, message: "Added to cart" });
  } catch (err) {
    console.error("POST /cart error:", err);
    res.status(500).json({ ok: false, message: "Failed to add to cart" });
  }
});

// <----- update quantity of a single cart item ----->
router.patch("/:id", async (req, res) => {
  const user = req.session?.user;
  if (!user) return res.status(401).json({ ok: false, message: "Login required" });

  const { qty } = req.body;
  await pool.query(
    `UPDATE cart_items SET qty = ? WHERE id = ? AND user_id = ?`,
    [qty, req.params.id, user.id]
  );
  res.json({ ok: true });
});

// <----- delete one cart item ----->
router.delete("/:id", async (req, res) => {
  const user = req.session?.user;
  if (!user) return res.status(401).json({ ok: false, message: "Login required" });

  await pool.query(
    `DELETE FROM cart_items WHERE id = ? AND user_id = ?`,
    [req.params.id, user.id]
  );
  res.json({ ok: true });
});

// <----- clear entire cart for current user ----->
router.delete("/", async (req, res) => {
  const user = req.session?.user;
  if (!user) return res.status(401).json({ ok: false, message: "Login required" });

  await pool.query(`DELETE FROM cart_items WHERE user_id = ?`, [user.id]);
  res.json({ ok: true });
});

// <----- get cart badge count (sum of qty) ----->
router.get("/count", async (req, res) => {
  const user = req.session?.user;
  if (!user) return res.json({ count: 0 });

  const [r] = await pool.query(
    `SELECT SUM(qty) AS count FROM cart_items WHERE user_id = ?`,
    [user.id]
  );
  res.json({ count: r[0].count || 0 });
});

// <----- checkout cart and create order ----->
router.post("/checkout", async (req, res) => {
  const user = req.session?.user;
  if (!user) return res.status(401).json({ ok: false, message: "Login required" });

  const conn = await pool.getConnection();
  try {
    const [cart] = await conn.query(
      `SELECT product_id, name, price_cents, qty
         FROM cart_items
        WHERE user_id = ?`,
      [user.id]
    );
    if (!cart.length)
      return res.status(400).json({ ok: false, message: "Cart is empty" });

    let subtotal = 0;
    const orderItems = cart.map((row) => {
      const price = Number(row.price_cents || 0);
      const qty = Math.max(1, Number(row.qty || 1));
      const line = price * qty;
      subtotal += line;
      return {
        product_id: Number(row.product_id),
        name: row.name,
        price_cents: price,
        qty,
        line_total_cents: line,
      };
    });

    const shipping = 0,
      tax = 0,
      discount = 0;
    const total = subtotal + shipping + tax - discount;

    const makeOrderNumber = () => {
      const d = new Date();
      const ymd = [
        d.getFullYear(),
        String(d.getMonth() + 1).padStart(2, "0"),
        String(d.getDate()).padStart(2, "0"),
      ].join("");
      const r = Math.floor(Math.random() * 9000) + 1000;
      return `ORD-${ymd}-${r}`;
    };
    const orderNumber = makeOrderNumber();

    const buildBulkInsert = (tableColumns, rows) => {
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
      const placeholders = rows
        .map(() => `(${cols.map(() => "?").join(",")})`)
        .join(",");
      const values = [];
      for (const r of rows) for (const c of cols) values.push(r[c] ?? null);
      const sql = `INSERT INTO order_items (${cols.join(",")}) VALUES ${placeholders}`;
      return { sql, values };
    };

    await conn.beginTransaction();

    const [ordRes] = await conn.query(
      `INSERT INTO orders
        (user_id, order_number, status, subtotal_cents, shipping_cents, tax_cents, discount_cents, total_cents, placed_at)
       VALUES (?, ?, 'pending', ?, ?, ?, ?, ?, NOW())`,
      [user.id, orderNumber, subtotal, shipping, tax, discount, total]
    );
    const orderId = ordRes.insertId;

    const [colsRows] = await conn.query(`SHOW COLUMNS FROM order_items`);
    const tableColumns = colsRows.map((r) => r.Field);

    const rowsWithOrderId = orderItems.map((oi) => ({ order_id: orderId, ...oi }));
    const { sql, values } = buildBulkInsert(tableColumns, rowsWithOrderId);
    await conn.query(sql, values);

    await conn.query(`DELETE FROM cart_items WHERE user_id = ?`, [user.id]);

    await conn.commit();
    return res
      .status(201)
      .json({ ok: true, order_number: orderNumber, total_cents: total });
  } catch (err) {
    await conn.rollback();
    console.error("POST /cart/checkout error:", err);
    return res.status(500).json({ ok: false, message: "Failed to checkout" });
  } finally {
    conn.release();
  }
});

export default router;
