const { Categoria, Producto } = require('../models');
const { ValidationError, NotFoundError, ConflictError } = require('../utils/errors');

exports.list = async (req, res, next) => {
  try {
    const { page, limit, search } = req.query;
    const p = parseInt(page) || 1;
    const l = parseInt(limit) || 10;
    const offset = (p - 1) * l;

    const where = {};
    if (search) {
      where.nombre = { [require('sequelize').Op.iLike]: `%${search}%` };
    }

    const { count, rows } = await Categoria.findAndCountAll({
      where,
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
    const categoria = await Categoria.findByPk(req.params.id, {
      include: [{ model: Producto, as: 'productos' }]
    });
    if (!categoria) throw new NotFoundError('Categoria no encontrada');
    res.json(categoria);
  } catch (error) {
    next(error);
  }
};

exports.create = async (req, res, next) => {
  try {
    const { nombre, descripcion } = req.body;
    if (!nombre) throw new ValidationError('El nombre es obligatorio');

    const exists = await Categoria.findOne({ where: { nombre } });
    if (exists) throw new ConflictError('Ya existe una categoria con ese nombre');

    const categoria = await Categoria.create({ nombre, descripcion });
    res.status(201).json(categoria);
  } catch (error) {
    next(error);
  }
};

exports.update = async (req, res, next) => {
  try {
    const categoria = await Categoria.findByPk(req.params.id);
    if (!categoria) throw new NotFoundError('Categoria no encontrada');

    const { nombre, descripcion } = req.body;
    if (nombre && nombre !== categoria.nombre) {
      const exists = await Categoria.findOne({ where: { nombre } });
      if (exists) throw new ConflictError('Ya existe una categoria con ese nombre');
    }

    await categoria.update({ nombre, descripcion });
    res.json(categoria);
  } catch (error) {
    next(error);
  }
};

exports.remove = async (req, res, next) => {
  try {
    const categoria = await Categoria.findByPk(req.params.id);
    if (!categoria) throw new NotFoundError('Categoria no encontrada');

    const productosCount = await Producto.count({ where: { categoriaId: req.params.id } });
    if (productosCount > 0) {
      throw new ValidationError('No se puede eliminar: tiene productos asociados');
    }

    await categoria.destroy();
    res.status(204).send();
  } catch (error) {
    next(error);
  }
};
