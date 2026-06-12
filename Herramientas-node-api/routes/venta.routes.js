const express = require('express');
const router = express.Router();
const ventaController = require('../controllers/venta.controller');
const { authenticate, authorize } = require('../middleware/auth');

router.use(authenticate);

router.get('/', authorize('admin', 'vendedor'), ventaController.list);
router.get('/:id', authorize('admin', 'vendedor'), ventaController.getById);
router.post('/', authorize('admin', 'vendedor'), ventaController.create);
router.delete('/:id', authorize('admin'), ventaController.remove);

module.exports = router;
