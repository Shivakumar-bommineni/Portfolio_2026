const router = require('express').Router();
const { authenticate } = require('../middleware/authenticate');
const { get, getPublic, save } = require('../controllers/resumeController');

router.get('/public', getPublic);
router.get('/', authenticate, get);
router.put('/', authenticate, save);

module.exports = router;
