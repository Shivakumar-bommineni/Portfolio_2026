const router = require('express').Router();
const { authenticate } = require('../middleware/authenticate');
const { getAll, create, update, remove } = require('../controllers/interviewController');

router.use(authenticate);
router.get('/',    getAll);
router.post('/',   create);
router.put('/:id', update);
router.delete('/:id', remove);

module.exports = router;
