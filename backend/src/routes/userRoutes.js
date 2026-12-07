const express = require('express');
const { getProfile, updateProfile, getDashboardOverview } = require('../controllers/userController');
const { protect } = require('../middleware/auth');

const router = express.Router();

router.use(protect);
router.get('/profile', getProfile);
router.put('/profile', updateProfile);
router.get('/dashboard', getDashboardOverview);

module.exports = router;
