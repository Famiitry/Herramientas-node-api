const { Op } = require('sequelize');
const { Producto, Categoria } = require('../models');
const { ValidationError, NotFoundError, ConflictError } = require('../utils/errors');

exports.list = async (req, res, next) => {
  try {
    const { page, limit, search, categoriaId, minPrice, maxPrice } = req.query;
    const p = parseInt(page) || 1;
    const l = parseInt(limit) || 10;
    const offset = (p - 1) * l;

    const where = {};
    if (search) {
      where[Op.or] = [
        { nombre: { [Op.iLike]: `%${search}%` } },
        { descripcion: { [Op.iLike]: `%${search}%` } }
      ];
    }
    if (categoriaId) where.categoriaId = parseInt(categoriaId);
    if (minPrice) where.precio = { ...where.precio, [Op.gte]: parseFloat(minPrice) };
    if (maxPrice) where.precio = { ...where.precio, [Op.lte]: parseFloat(maxPrice) };

    const { count, rows } = await Producto.findAndCountAll({
      where,
      include: [{ model: Categoria, as: 'categoria' }],
      limit: l,
      offset,
      order: [['id', 'ASC']]
    });

    res.json({
      data: rows,
      pagination: {
        total: count,
        page: p,
        limit: l,
        totalPages: Math.ceil(count / l)
      }
    });
  } catch (error) {
    next(error);
  }
};

exports.getById = async (req, res, next) => {
  try {
    const producto = await Producto.findByPk(req.params.id, {
      include: [{ model: Categoria, as: 'categoria' }]
    });
    if (!producto) throw new NotFoundError('Producto no encontrado');
    res.json(producto);
  } catch (error) {
    next(error);
  }
};

exports.create = async (req, res, next) => {
  try {
    const { nombre, descripcion, precio, stock = 0, categoriaId } = req.body;

    if (!nombre || precio === undefined || precio === null) {
      throw new ValidationError('Nombre y precio son obligatorios');
    }
    if (Number(precio) < 0) throw new ValidationError('El precio no puede ser negativo');
    if (Number(stock) < 0) throw new ValidationError('El stock no puede ser negativo');

    if (categoriaId) {
      const categoria = await Categoria.findByPk(categoriaId);
      if (!categoria) throw new NotFoundError('Categoria no encontrada');
    }

    const exists = await Producto.findOne({ where: { nombre } });
    if (exists) throw new ConflictError('Ya existe un producto con ese nombre');

    const producto = await Producto.create({ nombre, descripcion, precio, stock, categoriaId });
    res.status(201).json(producto);
  } catch (error) {
    next(error);
  }
};

exports.update = async (req, res, next) => {
  try {
    const producto = await Producto.findByPk(req.params.id);
    if (!producto) throw new NotFoundError('Producto no encontrado');

    const { nombre, descripcion, precio, stock, categoriaId } = req.body;

    if (precio !== undefined && Number(precio) < 0) {
      throw new ValidationError('El precio no puede ser negativo');
    }
    if (stock !== undefined && Number(stock) < 0) {
      throw new ValidationError('El stock no puede ser negativo');
    }

    if (nombre && nombre !== producto.nombre) {
      const exists = await Producto.findOne({ where: { nombre } });
      if (exists) throw new ConflictError('Ya existe un producto con ese nombre');
    }

    if (categoriaId) {
      const categoria = await Categoria.findByPk(categoriaId);
      if (!categoria) throw new NotFoundError('Categoria no encontrada');
    }

    await producto.update({ nombre, descripcion, precio, stock, categoriaId });
    res.json(producto);
  } catch (error) {
    next(error);
  }
};

exports.remove = async (req, res, next) => {
  try {
    const producto = await Producto.findByPk(req.params.id);
    if (!producto) throw new NotFoundError('Producto no encontrado');
    await producto.destroy();
    res.status(204).send();
  } catch (error) {
    next(error);
  }
};
