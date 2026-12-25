const express = require('express');
const { chatLimiter } = require('../middleware/rateLimiter');
const { chat, status } = require('../controllers/chatController');

const router = express.Router();

router.get('/status', status);
router.post('/', chatLimiter, express.json({ limit: '50kb' }), chat);

module.exports = router;
