const express = require('express');
const { getHomeHighlights, globalSearch } = require('../controllers/homeController');

const router = express.Router();

router.get('/highlights', getHomeHighlights);
router.get('/search', globalSearch);

module.exports = router;
