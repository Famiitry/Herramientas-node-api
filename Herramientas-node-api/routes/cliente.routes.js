const express = require('express');
const router = express.Router();
const clienteController = require('../controllers/cliente.controller');
const { authenticate, authorize } = require('../middleware/auth');

router.use(authenticate);

router.get('/', authorize('admin', 'vendedor'), clienteController.list);
router.get('/:id', authorize('admin', 'vendedor'), clienteController.getById);
router.post('/', authorize('admin', 'vendedor'), clienteController.create);
router.put('/:id', authorize('admin', 'vendedor'), clienteController.update);
router.delete('/:id', authorize('admin'), clienteController.remove);

module.exports = router;
