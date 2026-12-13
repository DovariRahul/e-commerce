const pool = require('../config/db');

function toSlug(text) {
  return text
    .toString()
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

// GET /api/categories
async function getAllCategories(req, res, next) {
  try {
    const [rows] = await pool.query(
      'SELECT id, name, slug, created_at FROM categories ORDER BY name ASC'
    );
    res.status(200).json({
      success: true,
      categories: rows,
    });
  } catch (error) {
    next(error);
  }
}

// POST /api/categories (Admin only)
async function createCategory(req, res, next) {
  try {
    const { name, slug } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Category name is required.',
      });
    }

    const finalSlug = slug && slug.trim() ? toSlug(slug) : toSlug(name);

    const [result] = await pool.query(
      'INSERT INTO categories (name, slug) VALUES (?, ?)',
      [name.trim(), finalSlug]
    );

    res.status(201).json({
      success: true,
      category: {
        id: result.insertId,
        name: name.trim(),
        slug: finalSlug,
      },
    });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({
        success: false,
        message: 'A category with this name or slug already exists.',
      });
    }
    next(error);
  }
}

module.exports = { getAllCategories, createCategory };