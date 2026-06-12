const bcrypt = require('bcryptjs');
const { Op } = require('sequelize');
const { Usuario, Cliente } = require('../models');
const { authenticate, generateToken, verifyToken } = require('../middleware/auth');
const { ValidationError, UnauthorizedError, ConflictError } = require('../utils/errors');

const publicUser = (usuario, cliente = null) => ({
  id: usuario.id,
  username: usuario.username,
  rol: usuario.rol,
  clienteId: usuario.clienteId,
  ...(cliente && { cliente })
});

const assertUniqueRegistration = async ({ username, email, identificacion }) => {
  const existingUser = await Usuario.findOne({ where: { username } });
  if (existingUser) {
    throw new ConflictError('Username already exists');
  }

  const existingCliente = await Cliente.findOne({
    where: {
      [Op.or]: [{ email }, { identificacion }]
    }
  });

  if (existingCliente?.email === email) {
    throw new ConflictError('Email already exists');
  }

  if (existingCliente?.identificacion === identificacion) {
    throw new ConflictError('Identificacion already exists');
  }
};

exports.register = async (req, res, next) => {
  try {
    const { username, password, email, nombre, apellido, telefono, direccion } = req.body;
    const identificacion = req.body.identificacion || Date.now().toString();

    if (!username || !password || !email || !nombre || !apellido || !telefono || !direccion) {
      throw new ValidationError('All fields are required');
    }

    await assertUniqueRegistration({ username, email, identificacion });

    const hashedPassword = await bcrypt.hash(password, 10);

    const cliente = await Cliente.create({
      identificacion, nombre, apellido, email, telefono, direccion
    });

    const usuario = await Usuario.create({
      username,
      password: hashedPassword,
      rol: 'user',
      clienteId: cliente.id
    });

    const token = generateToken({
      id: usuario.id,
      username: usuario.username,
      rol: usuario.rol
    });

    res.status(201).json({
      message: 'User registered successfully',
      token,
      user: publicUser(usuario)
    });
  } catch (error) {
    next(error);
  }
};

exports.login = async (req, res, next) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      throw new ValidationError('Username and password are required');
    }

    const usuario = await Usuario.findOne({ where: { username } });
    if (!usuario) {
      throw new UnauthorizedError('Invalid credentials');
    }

    const isValidPassword = await bcrypt.compare(password, usuario.password);
    if (!isValidPassword) {
      throw new UnauthorizedError('Invalid credentials');
    }

    const token = generateToken({
      id: usuario.id,
      username: usuario.username,
      rol: usuario.rol
    });

    res.json({
      message: 'Login successful',
      token,
      user: publicUser(usuario)
    });
  } catch (error) {
    next(error);
  }
};

exports.refresh = async (req, res, next) => {
  try {
    const { refreshToken } = req.body;
    if (!refreshToken) {
      throw new ValidationError('Refresh token is required');
    }

    const payload = verifyToken(refreshToken);
    const token = generateToken({
      id: payload.id,
      username: payload.username,
      rol: payload.rol
    });

    res.json({ token });
  } catch (error) {
    next(new UnauthorizedError('Invalid refresh token'));
  }
};

exports.me = async (req, res, next) => {
  try {
    const usuario = await Usuario.findByPk(req.user.id, {
      include: [{ model: Cliente, as: 'cliente' }]
    });

    if (!usuario) {
      throw new UnauthorizedError('User not found');
    }

    res.json({ user: publicUser(usuario, usuario.cliente) });
  } catch (error) {
    next(error);
  }
};
