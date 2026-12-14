const express = require('express');
const { getCart, upsertCartItem, removeCartItem } = require('../controllers/cartController');
const { verifyToken } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(verifyToken);

router.get('/', getCart);
router.post('/', upsertCartItem);
router.delete('/:productId', removeCartItem);

module.exports = router;