const { Op } = require('sequelize');
const { Cliente, Venta } = require('../models');
const { ValidationError, NotFoundError, ConflictError } = require('../utils/errors');

exports.list = async (req, res, next) => {
  try {
    const { page, limit, search } = req.query;
    const p = parseInt(page) || 1;
    const l = parseInt(limit) || 10;
    const offset = (p - 1) * l;

    const where = {};
    if (search) {
      where[Op.or] = [
        { nombre: { [Op.iLike]: `%${search}%` } },
        { apellido: { [Op.iLike]: `%${search}%` } },
        { email: { [Op.iLike]: `%${search}%` } },
        { identificacion: { [Op.iLike]: `%${search}%` } }
      ];
    }

    const { count, rows } = await Cliente.findAndCountAll({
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
    const cliente = await Cliente.findByPk(req.params.id, {
      include: [{ model: Venta, as: 'ventas' }]
    });
    if (!cliente) throw new NotFoundError('Cliente no encontrado');
    res.json(cliente);
  } catch (error) {
    next(error);
  }
};

exports.create = async (req, res, next) => {
  try {
    const { identificacion, nombre, apellido, email, telefono, direccion } = req.body;

    if (!identificacion || !nombre || !apellido || !email || !telefono || !direccion) {
      throw new ValidationError('Todos los campos son obligatorios');
    }

    const existsId = await Cliente.findOne({ where: { identificacion } });
    if (existsId) throw new ConflictError('Ya existe un cliente con esa identificacion');

    const existsEmail = await Cliente.findOne({ where: { email } });
    if (existsEmail) throw new ConflictError('Ya existe un cliente con ese email');

    const cliente = await Cliente.create({ identificacion, nombre, apellido, email, telefono, direccion });
    res.status(201).json(cliente);
  } catch (error) {
    next(error);
  }
};

exports.update = async (req, res, next) => {
  try {
    const cliente = await Cliente.findByPk(req.params.id);
    if (!cliente) throw new NotFoundError('Cliente no encontrado');

    const { identificacion, nombre, apellido, email, telefono, direccion } = req.body;

    if (identificacion && identificacion !== cliente.identificacion) {
      const exists = await Cliente.findOne({ where: { identificacion } });
      if (exists) throw new ConflictError('Ya existe un cliente con esa identificacion');
    }

    if (email && email !== cliente.email) {
      const exists = await Cliente.findOne({ where: { email } });
      if (exists) throw new ConflictError('Ya existe un cliente con ese email');
    }

    await cliente.update({ identificacion, nombre, apellido, email, telefono, direccion });
    res.json(cliente);
  } catch (error) {
    next(error);
  }
};

exports.remove = async (req, res, next) => {
  try {
    const cliente = await Cliente.findByPk(req.params.id);
    if (!cliente) throw new NotFoundError('Cliente no encontrado');
    await cliente.destroy();
    res.status(204).send();
  } catch (error) {
    next(error);
  }
};
