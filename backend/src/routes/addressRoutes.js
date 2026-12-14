const express = require('express');
const { getAddresses, createAddress, deleteAddress } = require('../controllers/addressController');
const { verifyToken } = require('../middleware/authMiddleware');

const router = express.Router();

// Every address route requires a logged-in user
router.use(verifyToken);

router.get('/', getAddresses);
router.post('/', createAddress);
router.delete('/:id', deleteAddress);

module.exports = router;