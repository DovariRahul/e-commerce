const pool = require('../config/db');

// POST /api/orders (Customer: Convert active cart into a confirmed order)
async function placeOrder(req, res, next) {
  const { address_id } = req.body;

  if (!address_id) {
    return res.status(400).json({
      success: false,
      message: 'Please select or add a delivery address before placing an order.',
    });
  }

  const conn = await pool.getConnection();

  try {
    await conn.beginTransaction();

    const [addresses] = await conn.query(
      'SELECT id FROM addresses WHERE id = ? AND user_id = ?',
      [address_id, req.user.id]
    );

    if (addresses.length === 0) {
      await conn.rollback();
      return res.status(404).json({
        success: false,
        message: 'Selected delivery address was not found.',
      });
    }

    const [cartItems] = await conn.query(
      `SELECT c.product_id, c.quantity, p.name, p.price, p.stock_quantity, p.is_active
       FROM cart_items c
       JOIN products p ON c.product_id = p.id
       WHERE c.user_id = ?
       FOR UPDATE`,
      [req.user.id]
    );

    if (cartItems.length === 0) {
      await conn.rollback();
      return res.status(400).json({
        success: false,
        message: 'Your cart is empty.',
      });
    }

    let totalAmount = 0;

    for (const item of cartItems) {
      if (!item.is_active) {
        await conn.rollback();
        return res.status(400).json({
          success: false,
          message: `"${item.name}" is no longer available.`,
        });
      }

      if (item.quantity > item.stock_quantity) {
        await conn.rollback();
        return res.status(400).json({
          success: false,
          message: `Only ${item.stock_quantity} unit(s) of "${item.name}" left in stock.`,
        });
      }

      totalAmount += Number(item.price) * item.quantity;
    }

    totalAmount = Number(totalAmount.toFixed(2));

    const [orderResult] = await conn.query(
      'INSERT INTO orders (user_id, address_id, total_amount) VALUES (?, ?, ?)',
      [req.user.id, address_id, totalAmount]
    );
    const orderId = orderResult.insertId;

    for (const item of cartItems) {
      await conn.query(
        `INSERT INTO order_items (order_id, product_id, quantity, unit_price)
         VALUES (?, ?, ?, ?)`,
        [orderId, item.product_id, item.quantity, item.price]
      );

      await conn.query(
        'UPDATE products SET stock_quantity = stock_quantity - ? WHERE id = ?',
        [item.quantity, item.product_id]
      );
    }

    await conn.query('DELETE FROM cart_items WHERE user_id = ?', [req.user.id]);
    await conn.commit();

    res.status(201).json({
      success: true,
      message: 'Order placed successfully.',
      order: {
        id: orderId,
        total_amount: totalAmount,
        item_count: cartItems.reduce((sum, i) => sum + i.quantity, 0),
      },
    });
  } catch (error) {
    await conn.rollback();
    next(error);
  } finally {
    conn.release();
  }
}

// GET /api/orders (Customer: Fetch logged-in user's order history)
async function getMyOrders(req, res, next) {
  try {
    const [orders] = await pool.query(
      `SELECT o.id, o.total_amount, o.status, o.created_at,
              a.recipient_name, a.street_line, a.city, a.state, a.postal_code
       FROM orders o
       LEFT JOIN addresses a ON o.address_id = a.id
       WHERE o.user_id = ?
       ORDER BY o.created_at DESC`,
      [req.user.id]
    );

    if (orders.length === 0) {
      return res.status(200).json({ success: true, orders: [] });
    }

    const orderIds = orders.map((o) => o.id);
    const [allItems] = await pool.query(
      `SELECT oi.order_id, oi.product_id, oi.quantity, oi.unit_price,
              p.name AS product_name, p.image_url
       FROM order_items oi
       JOIN products p ON oi.product_id = p.id
       WHERE oi.order_id IN (?)`,
      [orderIds]
    );

    const itemsByOrder = {};
    for (const item of allItems) {
      if (!itemsByOrder[item.order_id]) {
        itemsByOrder[item.order_id] = [];
      }
      itemsByOrder[item.order_id].push(item);
    }

    const enrichedOrders = orders.map((order) => ({
      ...order,
      items: itemsByOrder[order.id] || [],
    }));

    res.status(200).json({ success: true, orders: enrichedOrders });
  } catch (error) {
    next(error);
  }
}

// GET /api/orders/admin/all (Admin: Fetch every customer order across the store)
async function getAllOrders(req, res, next) {
  try {
    const [orders] = await pool.query(
      `SELECT o.id, o.total_amount, o.status, o.created_at,
              u.full_name AS customer_name, u.email AS customer_email,
              a.recipient_name, a.phone, a.street_line, a.city, a.state, a.postal_code
       FROM orders o
       JOIN users u ON o.user_id = u.id
       LEFT JOIN addresses a ON o.address_id = a.id
       ORDER BY o.created_at DESC`
    );

    if (orders.length === 0) {
      return res.status(200).json({ success: true, orders: [] });
    }

    const orderIds = orders.map((o) => o.id);
    const [allItems] = await pool.query(
      `SELECT oi.order_id, oi.product_id, oi.quantity, oi.unit_price,
              p.name AS product_name
       FROM order_items oi
       JOIN products p ON oi.product_id = p.id
       WHERE oi.order_id IN (?)`,
      [orderIds]
    );

    const itemsByOrder = {};
    for (const item of allItems) {
      if (!itemsByOrder[item.order_id]) {
        itemsByOrder[item.order_id] = [];
      }
      itemsByOrder[item.order_id].push(item);
    }

    const enrichedOrders = orders.map((order) => ({
      ...order,
      items: itemsByOrder[order.id] || [],
    }));

    res.status(200).json({ success: true, orders: enrichedOrders });
  } catch (error) {
    next(error);
  }
}

// PUT /api/orders/:id/status (Admin: Update fulfillment status)
async function updateOrderStatus(req, res, next) {
  try {
    const { status } = req.body;
    const allowedStatuses = ['pending', 'paid', 'shipped', 'delivered', 'cancelled'];

    if (!status || !allowedStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Invalid status. Allowed values: ${allowedStatuses.join(', ')}`,
      });
    }

    const [result] = await pool.query(
      'UPDATE orders SET status = ? WHERE id = ?',
      [status, req.params.id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: 'Order not found.',
      });
    }

    res.status(200).json({
      success: true,
      message: `Order #${req.params.id} updated to ${status}.`,
    });
  } catch (error) {
    next(error);
  }
}

module.exports = { placeOrder, getMyOrders, getAllOrders, updateOrderStatus };