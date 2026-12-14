const pool = require('../config/db');

// GET /api/addresses
async function getAddresses(req, res, next) {
  try {
    const [rows] = await pool.query(
      `SELECT id, recipient_name, phone, street_line, city, state, postal_code, is_default
       FROM addresses
       WHERE user_id = ?
       ORDER BY is_default DESC, id DESC`,
      [req.user.id]
    );

    res.status(200).json({
      success: true,
      addresses: rows,
    });
  } catch (error) {
    next(error);
  }
}

// POST /api/addresses
async function createAddress(req, res, next) {
  try {
    const {
      recipient_name,
      phone,
      street_line,
      city,
      state,
      postal_code,
      is_default = false,
    } = req.body;

    if (!recipient_name || !phone || !street_line || !city || !state || !postal_code) {
      return res.status(400).json({
        success: false,
        message: 'All address fields (recipient_name, phone, street_line, city, state, postal_code) are required.',
      });
    }

    // If this address is marked default, unset any previous default address for this user
    if (is_default) {
      await pool.query(
        'UPDATE addresses SET is_default = FALSE WHERE user_id = ?',
        [req.user.id]
      );
    }

    const [result] = await pool.query(
      `INSERT INTO addresses (user_id, recipient_name, phone, street_line, city, state, postal_code, is_default)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [req.user.id, recipient_name, phone, street_line, city, state, postal_code, Boolean(is_default)]
    );

    res.status(201).json({
      success: true,
      address: {
        id: result.insertId,
        user_id: req.user.id,
        recipient_name,
        phone,
        street_line,
        city,
        state,
        postal_code,
        is_default: Boolean(is_default),
      },
    });
  } catch (error) {
    next(error);
  }
}

// DELETE /api/addresses/:id
async function deleteAddress(req, res, next) {
  try {
    const [result] = await pool.query(
      'DELETE FROM addresses WHERE id = ? AND user_id = ?',
      [req.params.id, req.user.id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: 'Address not found.',
      });
    }

    res.status(200).json({
      success: true,
      message: 'Address deleted.',
    });
  } catch (error) {
    next(error);
  }
}

module.exports = { getAddresses, createAddress, deleteAddress };