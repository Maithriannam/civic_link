const express = require('express');
const { getMyRequests, updateRequestStatus } = require('../controllers/requestController');
const { protect } = require('../middleware/auth');

const router = express.Router();

router.use(protect);
router.get('/', getMyRequests);
router.patch('/:id/status', updateRequestStatus);

module.exports = router;
