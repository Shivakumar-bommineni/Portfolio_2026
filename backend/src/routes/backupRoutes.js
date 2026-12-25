const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/authenticate');
const { requireRole } = require('../middleware/requireRole');
const { backupLimiter } = require('../middleware/rateLimiter');
const ctrl = require('../controllers/backupController');

router.use(authenticate, requireRole('super_admin'));
router.get('/status', ctrl.status);
router.get('/', backupLimiter, ctrl.download);
// The file is only read after the owner check above
router.post('/restore', backupLimiter, express.json({ limit: '20mb' }), ctrl.restore);

module.exports = router;
