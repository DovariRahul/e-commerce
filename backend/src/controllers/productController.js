const pool = require('../config/db');

function toSlug(text) {
  return text
    .toString()
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

// GET /api/products (Public: active products only)
async function getProducts(req, res, next) {
  try {
    const {
      category,
      minPrice,
      maxPrice,
      search,
      page = 1,
      limit = 12,
    } = req.query;

    const conditions = ['p.is_active = TRUE'];
    const params = [];

    if (category) {
      if (!Number.isNaN(Number(category))) {
        conditions.push('p.category_id = ?');
        params.push(Number(category));
      } else {
        conditions.push('c.slug = ?');
        params.push(category);
      }
    }

    if (minPrice !== undefined && minPrice !== '') {
      conditions.push('p.price >= ?');
      params.push(Number(minPrice));
    }

    if (maxPrice !== undefined && maxPrice !== '') {
      conditions.push('p.price <= ?');
      params.push(Number(maxPrice));
    }

    if (search && search.trim()) {
      conditions.push('(p.name LIKE ? OR p.description LIKE ?)');
      const term = `%${search.trim()}%`;
      params.push(term, term);
    }

    const whereClause = `WHERE ${conditions.join(' AND ')}`;
    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 12));
    const offset = (pageNum - 1) * limitNum;

    const [countRows] = await pool.query(
      `SELECT COUNT(*) AS total
       FROM products p
       JOIN categories c ON p.category_id = c.id
       ${whereClause}`,
      params
    );
    const total = countRows[0].total;

    const [items] = await pool.query(
      `SELECT p.id, p.category_id, c.name AS category_name, c.slug AS category_slug,
              p.name, p.slug, p.description, p.price, p.stock_quantity, p.image_url,
              p.is_active, p.created_at
       FROM products p
       JOIN categories c ON p.category_id = c.id
       ${whereClause}
       ORDER BY p.created_at DESC
       LIMIT ? OFFSET ?`,
      [...params, limitNum, offset]
    );

    res.status(200).json({
      success: true,
      items,
      total,
      page: pageNum,
      totalPages: Math.ceil(total / limitNum),
    });
  } catch (error) {
    next(error);
  }
}

// GET /api/products/admin/all (Admin only: includes active AND hidden products)
async function getAllProductsAdmin(req, res, next) {
  try {
    const [items] = await pool.query(
      `SELECT p.id, p.category_id, c.name AS category_name, c.slug AS category_slug,
              p.name, p.slug, p.description, p.price, p.stock_quantity, p.image_url,
              p.is_active, p.created_at
       FROM products p
       JOIN categories c ON p.category_id = c.id
       ORDER BY p.is_active DESC, p.created_at DESC`
    );

    res.status(200).json({
      success: true,
      items,
      total: items.length,
    });
  } catch (error) {
    next(error);
  }
}

// GET /api/products/:id (Public)
async function getProductById(req, res, next) {
  try {
    const [rows] = await pool.query(
      `SELECT p.id, p.category_id, c.name AS category_name, c.slug AS category_slug,
              p.name, p.slug, p.description, p.price, p.stock_quantity, p.image_url,
              p.is_active, p.created_at
       FROM products p
       JOIN categories c ON p.category_id = c.id
       WHERE p.id = ? AND p.is_active = TRUE`,
      [req.params.id]
    );

    if (rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Product not found.',
      });
    }

    res.status(200).json({
      success: true,
      product: rows[0],
    });
  } catch (error) {
    next(error);
  }
}

// POST /api/products (Admin only)
async function createProduct(req, res, next) {
  try {
    const {
      category_id,
      name,
      slug,
      description = null,
      price,
      stock_quantity = 0,
      image_url = null,
    } = req.body;

    if (!category_id || !name || price === undefined) {
      return res.status(400).json({
        success: false,
        message: 'category_id, name, and price are required.',
      });
    }

    const finalSlug = slug && slug.trim() ? toSlug(slug) : `${toSlug(name)}-${Date.now()}`;

    const [result] = await pool.query(
      `INSERT INTO products (category_id, name, slug, description, price, stock_quantity, image_url)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [category_id, name.trim(), finalSlug, description, price, stock_quantity, image_url]
    );

    res.status(201).json({
      success: true,
      product: {
        id: result.insertId,
        category_id,
        name: name.trim(),
        slug: finalSlug,
        description,
        price,
        stock_quantity,
        image_url,
        is_active: true,
      },
    });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({
        success: false,
        message: 'A product with this slug already exists.',
      });
    }
    if (error.code === 'ER_NO_REFERENCED_ROW_2') {
      return res.status(400).json({
        success: false,
        message: 'Invalid category_id.',
      });
    }
    next(error);
  }
}

// PUT /api/products/:id (Admin only)
async function updateProduct(req, res, next) {
  try {
    const { id } = req.params;
    const allowedFields = [
      'category_id',
      'name',
      'slug',
      'description',
      'price',
      'stock_quantity',
      'image_url',
      'is_active',
    ];

    const updates = [];
    const values = [];

    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updates.push(`${field} = ?`);
        values.push(req.body[field]);
      }
    }

    if (updates.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No valid fields provided for update.',
      });
    }

    values.push(id);
    const [result] = await pool.query(
      `UPDATE products SET ${updates.join(', ')} WHERE id = ?`,
      values
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: 'Product not found.',
      });
    }

    const [updatedRows] = await pool.query('SELECT * FROM products WHERE id = ?', [id]);

    res.status(200).json({
      success: true,
      product: updatedRows[0],
    });
  } catch (error) {
    if (error.code === 'ER_NO_REFERENCED_ROW_2') {
      return res.status(400).json({
        success: false,
        message: 'Invalid category_id.',
      });
    }
    next(error);
  }
}

// DELETE /api/products/:id (Admin only - Soft Delete)
async function deleteProduct(req, res, next) {
  try {
    const [result] = await pool.query(
      'UPDATE products SET is_active = FALSE WHERE id = ?',
      [req.params.id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: 'Product not found.',
      });
    }

    res.status(200).json({
      success: true,
      message: 'Product hidden from storefront.',
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getProducts,
  getAllProductsAdmin,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
};