const express = require('express');
const {
  placeOrder,
  getMyOrders,
  getAllOrders,
  updateOrderStatus,
} = require('../controllers/orderController');
const { verifyToken, requireAdmin } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(verifyToken);

// Customer routes
router.get('/', getMyOrders);
router.post('/', placeOrder);

// Admin routes
router.get('/admin/all', requireAdmin, getAllOrders);
router.put('/:id/status', requireAdmin, updateOrderStatus);

module.exports = router;