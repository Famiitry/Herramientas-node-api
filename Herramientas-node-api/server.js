const express = require('express');
require('dotenv').config();
const cors = require('cors');
const helmet = require('helmet');
const swaggerUi = require('swagger-ui-express');

const sequelize = require('./config/db');
const { errorHandler } = require('./middleware/error-handler');
const { swaggerSpec } = require('./config/swagger');

const authRoutes = require('./routes/auth.routes');
const categoriaRoutes = require('./routes/categoria.routes');
const productoRoutes = require('./routes/producto.routes');
const clienteRoutes = require('./routes/cliente.routes');
const ventaRoutes = require('./routes/venta.routes');
const dashboardRoutes = require('./routes/dashboard.routes');
const reporteRoutes = require('./routes/reporte.routes');

const app = express();
const corsOrigins = (process.env.CORS_ORIGIN || '')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

const allowedOrigins = [
  ...corsOrigins,
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'http://localhost:80',
  'http://localhost:3000'
].filter(Boolean);

app.use(helmet());
app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) {
      return callback(null, true);
    }
    return callback(new Error('Not allowed by CORS'));
  }
}));
app.use(express.json());

app.get('/health', (req, res) => {
  res.status(200).json({ status: 'ok' });
});

app.use('/api/auth', authRoutes);
app.use('/api/categorias', categoriaRoutes);
app.use('/api/productos', productoRoutes);
app.use('/api/clientes', clienteRoutes);
app.use('/api/ventas', ventaRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/reportes', reporteRoutes);

app.get('/api-docs.json', (req, res) => res.json(swaggerSpec));
app.use('/docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec, {
  customSiteTitle: 'Herramientas Node API - Docs',
  swaggerOptions: { persistAuthorization: true },
}));

app.get('/', (req, res) => {
  res.json({
    name: 'Herramientas Node API',
    version: '1.0.0',
    docs: `${req.protocol}://${req.get('host')}/docs`,
    openapi: `${req.protocol}://${req.get('host')}/api-docs.json`,
  });
});

app.use(errorHandler);

const shouldSyncDatabase = process.env.DB_SYNC === 'true' || process.env.DB_SYNC_ALTER === 'true';
const PORT = process.env.PORT || 3000;

const start = async () => {
  try {
    await sequelize.authenticate();
    console.log('Database connected successfully');

    if (shouldSyncDatabase) {
      await sequelize.sync({ alter: process.env.DB_SYNC_ALTER === 'true' });
      console.log('Models synchronized');
    }

    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
      console.log(`Swagger docs: http://localhost:${PORT}/docs`);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
};

start();
