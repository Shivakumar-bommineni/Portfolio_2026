const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/authenticate');
const { asyncHandler } = require('../utils/asyncHandler');
const { getNews } = require('../services/newsService');

router.get('/', authenticate, asyncHandler(async (_, res) => res.json({ success: true, ...(await getNews()) })));

module.exports = router;
