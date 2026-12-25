const express = require('express');
const { authenticate } = require('../middleware/authenticate');
const { getAll, rate, setTask } = require('../controllers/prepController');
const router = express.Router();
router.use(authenticate);
router.get('/', getAll);
router.put('/reviews/:key', rate);
router.put('/days/:day', setTask);
module.exports = router;
