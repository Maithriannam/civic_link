const express = require('express');
const {
  getDashboardStats,
  listUsers,
  toggleUserStatus,
  listModerationContent,
  moderateContent,
  listReports,
  reviewReport,
} = require('../controllers/adminController');
const { protect } = require('../middleware/auth');
const { authorize } = require('../middleware/roles');

const router = express.Router();

router.use(protect, authorize('admin'));
router.get('/dashboard', getDashboardStats);
router.get('/users', listUsers);
router.patch('/users/:id/toggle-status', toggleUserStatus);
router.get('/moderation', listModerationContent);
router.patch('/moderation/:targetType/:targetId', moderateContent);
router.get('/reports', listReports);
router.patch('/reports/:id', reviewReport);

module.exports = router;
