const express = require('express');
const { getAllCategories, createCategory } = require('../controllers/categoryController');
const { verifyToken, requireAdmin } = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/', getAllCategories);
router.post('/', verifyToken, requireAdmin, createCategory);

module.exports = router;