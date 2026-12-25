const express = require('express');
const { contactLimiter } = require('../middleware/rateLimiter');
const { send } = require('../controllers/contactController');
const router = express.Router();

router.post('/', contactLimiter, send);
module.exports = router;
