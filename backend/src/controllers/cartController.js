const pool = require('../config/db');

// Helper: fetch full cart + calculate subtotal for a user
async function fetchUserCart(userId) {
  const [items] = await pool.query(
    `SELECT c.id, c.product_id, c.quantity,
            p.name, p.price, p.stock_quantity, p.image_url, p.is_active,
            ROUND(c.quantity * p.price, 2) AS line_total
     FROM cart_items c
     JOIN products p ON c.product_id = p.id
     WHERE c.user_id = ?
     ORDER BY c.updated_at DESC`,
    [userId]
  );

  const subtotal = items.reduce((sum, item) => sum + Number(item.line_total), 0);

  return {
    items,
    subtotal: Number(subtotal.toFixed(2)),
  };
}

// GET /api/cart
async function getCart(req, res, next) {
  try {
    const cart = await fetchUserCart(req.user.id);
    res.status(200).json({
      success: true,
      ...cart,
    });
  } catch (error) {
    next(error);
  }
}

// POST /api/cart  (Add or update item quantity)
async function upsertCartItem(req, res, next) {
  try {
    const { product_id, quantity } = req.body;
    const qty = parseInt(quantity, 10);

    if (!product_id || Number.isNaN(qty)) {
      return res.status(400).json({
        success: false,
        message: 'product_id and a valid numeric quantity are required.',
      });
    }

    // If quantity is 0 or less, remove the item from the cart
    if (qty <= 0) {
      await pool.query(
        'DELETE FROM cart_items WHERE user_id = ? AND product_id = ?',
        [req.user.id, product_id]
      );
      const cart = await fetchUserCart(req.user.id);
      return res.status(200).json({ success: true, ...cart });
    }

    // Verify product exists, is active, and has enough stock
    const [products] = await pool.query(
      'SELECT id, stock_quantity, is_active FROM products WHERE id = ?',
      [product_id]
    );

    if (products.length === 0 || !products[0].is_active) {
      return res.status(404).json({
        success: false,
        message: 'Product not found or unavailable.',
      });
    }

    if (qty > products[0].stock_quantity) {
      return res.status(400).json({
        success: false,
        message: `Only ${products[0].stock_quantity} units available in stock.`,
      });
    }

    // Insert new cart row or update existing quantity atomically
    await pool.query(
      `INSERT INTO cart_items (user_id, product_id, quantity)
       VALUES (?, ?, ?)
       ON DUPLICATE KEY UPDATE quantity = VALUES(quantity)`,
      [req.user.id, product_id, qty]
    );

    const cart = await fetchUserCart(req.user.id);
    res.status(200).json({
      success: true,
      ...cart,
    });
  } catch (error) {
    next(error);
  }
}

// DELETE /api/cart/:productId
async function removeCartItem(req, res, next) {
  try {
    await pool.query(
      'DELETE FROM cart_items WHERE user_id = ? AND product_id = ?',
      [req.user.id, req.params.productId]
    );

    const cart = await fetchUserCart(req.user.id);
    res.status(200).json({
      success: true,
      ...cart,
    });
  } catch (error) {
    next(error);
  }
}

module.exports = { getCart, upsertCartItem, removeCartItem };