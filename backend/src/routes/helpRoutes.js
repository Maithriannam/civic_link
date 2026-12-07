const express = require('express');
const {
  listHelpRequests,
  getHelpRequest,
  createHelpRequest,
  updateHelpRequest,
  deleteHelpRequest,
  offerHelp,
} = require('../controllers/helpController');
const { protect, optionalAuth } = require('../middleware/auth');

const router = express.Router();

router.get('/', optionalAuth, listHelpRequests);
router.get('/:id', optionalAuth, getHelpRequest);
router.post('/', protect, createHelpRequest);
router.put('/:id', protect, updateHelpRequest);
router.delete('/:id', protect, deleteHelpRequest);
router.post('/:id/offer', protect, offerHelp);

module.exports = router;
