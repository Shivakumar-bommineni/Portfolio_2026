const express = require('express');
const { authenticate } = require('../middleware/authenticate');
const { requireRole } = require('../middleware/requireRole');
const ctrl = require('../controllers/jobSearchController');

const router = express.Router();
router.use(authenticate, requireRole('super_admin'));
router.get('/', ctrl.getAll);
router.post('/refresh', ctrl.refresh);
router.put('/answers', ctrl.saveAnswers);
router.get('/:id', ctrl.getOne);
router.put('/:id/hidden', ctrl.setHidden);

module.exports = router;
