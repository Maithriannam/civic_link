const express = require('express');
const {
  listServices,
  getService,
  createService,
  updateService,
  deleteService,
  requestService,
} = require('../controllers/serviceController');
const { protect, optionalAuth } = require('../middleware/auth');
const { authorize } = require('../middleware/roles');

const router = express.Router();

router.get('/', optionalAuth, listServices);
router.get('/:id', optionalAuth, getService);
router.post('/', protect, authorize('provider', 'admin'), createService);
router.put('/:id', protect, authorize('provider', 'admin'), updateService);
router.delete('/:id', protect, authorize('provider', 'admin'), deleteService);
router.post('/:id/request', protect, requestService);

module.exports = router;
