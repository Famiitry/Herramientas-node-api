const express = require('express');
const router = express.Router();
const productoController = require('../controllers/producto.controller');
const { authenticate, authorize } = require('../middleware/auth');

router.use(authenticate);

router.get('/', productoController.list);
router.get('/:id', productoController.getById);
router.post('/', authorize('admin', 'vendedor'), productoController.create);
router.put('/:id', authorize('admin', 'vendedor'), productoController.update);
router.delete('/:id', authorize('admin'), productoController.remove);

module.exports = router;
