const express = require('express');
const { authenticate } = require('../middleware/authenticate');

/** The five addresses of a list made with utils/ownedList.js. */
module.exports = (ctrl) => {
  const router = express.Router();
  router.use(authenticate);
  router.get('/', ctrl.getAll);
  router.get('/:id', ctrl.getOne);
  router.post('/', ctrl.create);
  router.put('/:id', ctrl.update);
  router.delete('/:id', ctrl.remove);
  return router;
};
