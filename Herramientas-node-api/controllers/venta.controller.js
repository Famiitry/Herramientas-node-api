const { sequelize, Venta, DetalleVenta, Cliente, Producto } = require('../models');
const { Op } = require('sequelize');
const { ValidationError, NotFoundError } = require('../utils/errors');

exports.list = async (req, res, next) => {
  try {
    const { page, limit, clienteId, startDate, endDate } = req.query;
    const p = parseInt(page) || 1;
    const l = parseInt(limit) || 10;
    const offset = (p - 1) * l;

    const where = {};
    if (clienteId) where.clienteId = clienteId;
    if (startDate || endDate) {
      where.fecha = {};
      if (startDate) where.fecha[Op.gte] = new Date(startDate);
      if (endDate) where.fecha[Op.lte] = new Date(endDate);
    }

    const { count, rows } = await Venta.findAndCountAll({
      where,
      include: [
        { model: Cliente, as: 'cliente' },
        { model: DetalleVenta, as: 'detalles', include: [{ model: Producto, as: 'producto' }] }
      ],
      limit: l,
      offset,
      order: [['createdAt', 'DESC']]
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
    const venta = await Venta.findByPk(req.params.id, {
      include: [
        { model: Cliente, as: 'cliente' },
        { model: DetalleVenta, as: 'detalles', include: [{ model: Producto, as: 'producto' }] }
      ]
    });
    if (!venta) throw new NotFoundError('Venta no encontrada');
    res.json(venta);
  } catch (error) {
    next(error);
  }
};

exports.create = async (req, res, next) => {
  const t = await sequelize.transaction();
  try {
    const { clienteId, productos } = req.body;

    if (!clienteId) throw new ValidationError('clienteId es obligatorio');
    if (!Array.isArray(productos) || productos.length === 0) {
      throw new ValidationError('Debe incluir al menos un producto');
    }

    const cliente = await Cliente.findByPk(clienteId, { transaction: t });
    if (!cliente) throw new NotFoundError('Cliente no encontrado');

    let total = 0;
    const detallesData = [];

    for (const item of productos) {
      const { productoId, cantidad } = item;
      if (!productoId || !cantidad) {
        throw new ValidationError('Cada producto requiere productoId y cantidad');
      }
      if (Number(cantidad) <= 0) {
        throw new ValidationError('La cantidad debe ser mayor a cero');
      }

      const producto = await Producto.findByPk(productoId, { transaction: t });
      if (!producto) throw new NotFoundError(`Producto ${productoId} no encontrado`);
      if (producto.stock < cantidad) {
        throw new ValidationError(`Stock insuficiente para el producto ${producto.nombre}`);
      }

      const precioUnitario = Number(producto.precio);
      const subtotal = precioUnitario * Number(cantidad);
      total += subtotal;

      detallesData.push({ productoId, cantidad, precioUnitario, subtotal, producto });
    }

    const venta = await Venta.create({ fecha: new Date(), total, clienteId }, { transaction: t });

    for (const d of detallesData) {
      await DetalleVenta.create({
        ventaId: venta.id,
        productoId: d.productoId,
        cantidad: d.cantidad,
        precioUnitario: d.precioUnitario,
        subtotal: d.subtotal
      }, { transaction: t });

      await d.producto.update({ stock: d.producto.stock - d.cantidad }, { transaction: t });
    }

    await t.commit();

    const ventaCompleta = await Venta.findByPk(venta.id, {
      include: [
        { model: Cliente, as: 'cliente' },
        { model: DetalleVenta, as: 'detalles', include: [{ model: Producto, as: 'producto' }] }
      ]
    });

    res.status(201).json(ventaCompleta);
  } catch (error) {
    await t.rollback();
    next(error);
  }
};

exports.remove = async (req, res, next) => {
  const t = await sequelize.transaction();
  try {
    const venta = await Venta.findByPk(req.params.id, {
      include: [{ model: DetalleVenta, as: 'detalles' }],
      transaction: t
    });
    if (!venta) throw new NotFoundError('Venta no encontrada');

    for (const detalle of venta.detalles) {
      const producto = await Producto.findByPk(detalle.productoId, { transaction: t });
      if (producto) {
        await producto.update({ stock: producto.stock + detalle.cantidad }, { transaction: t });
      }
    }

    await venta.destroy({ transaction: t });
    await t.commit();
    res.status(204).send();
  } catch (error) {
    await t.rollback();
    next(error);
  }
};
