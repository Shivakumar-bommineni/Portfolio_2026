const router = require('express').Router();
const { authenticate } = require('../middleware/authenticate');
const { requireRole } = require('../middleware/requireRole');
const ctrl = require('../controllers/messageController');

router.use(authenticate, requireRole('super_admin'));
router.get('/', ctrl.list);
router.put('/:id/read', ctrl.markRead);
router.post('/:id/resend', ctrl.resend);
router.delete('/:id', ctrl.remove);

module.exports = router;
