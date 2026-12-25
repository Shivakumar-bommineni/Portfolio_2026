const express = require('express');
const { authenticate } = require('../middleware/authenticate');
const { visitLimiter } = require('../middleware/rateLimiter');
const { requireRole } = require('../middleware/requireRole');
const ctrl = require('../controllers/siteController');

const router = express.Router();
router.post('/visit', visitLimiter, ctrl.visit); // public
router.get('/visits', authenticate, requireRole('super_admin'), ctrl.visits);
router.get('/status', authenticate, requireRole('super_admin'), ctrl.status);

module.exports = router;
