# Herramientas Node API

Sistema de gestión de inventario, clientes y ventas con autenticación JWT. Compuesto por una **API REST** en Node.js + Express + Sequelize + PostgreSQL y un **Frontend** en React + TypeScript + Vite.

## Objetivo

Proveer una plataforma web para administrar productos, categorías, clientes y ventas de una ferretería o tienda de herramientas, con control de stock, roles de usuario y reportes operativos.

## Stack Tecnológico

| Componente | Tecnología |
|------------|-----------|
| Backend API | Node.js + Express 5 + Sequelize 6 |
| Base de datos | PostgreSQL 16 |
| Autenticación | JWT (access token) |
| Frontend | React 19 + TypeScript + Vite |
| Contenedores | Docker + Docker Compose |
| Proxy reverso | nginx |
| Despliegue | Coolify |

## Estructura del Proyecto

```
Herramientas-node-api/
├── frontend-app/              # Aplicación React (cliente)
│   ├── src/
│   │   ├── components/        # Componentes UI reutilizables
│   │   ├── features/          # Módulos por funcionalidad
│   │   ├── services/          # Cliente HTTP
│   │   ├── styles/            # Tokens y estilos globales
│   │   └── types/             # Tipos TypeScript
│   ├── Dockerfile             # Build multi-etapa (Node → nginx)
│   └── nginx.conf             # Proxy reverso a la API
│
├── herramientas-node-api/     # API REST (servidor)
│   ├── controllers/           # Lógica de negocio
│   ├── routes/                # Definición de rutas
│   ├── models/                # Modelos Sequelize
│   ├── middleware/            # Auth JWT, manejador de errores
│   ├── config/                # Conexión DB, Swagger
│   └── utils/                 # Clases de error personalizadas
│
├── docker-compose.yaml        # Producción (Coolify-ready)
├── docker-compose.local.yaml  # Desarrollo local con puertos
└── .env.example               # Template de variables de entorno
```

## Endpoints de la API

| Método | Ruta | Descripción | Auth |
|--------|------|-------------|------|
| POST | `/api/auth/register` | Registrar usuario | - |
| POST | `/api/auth/login` | Iniciar sesión | - |
| POST | `/api/auth/refresh` | Renovar token | - |
| GET | `/api/auth/me` | Usuario actual | JWT |
| GET/POST | `/api/categorias` | Listar / Crear categorías | JWT |
| GET/PUT/DELETE | `/api/categorias/:id` | CRUD categoría | JWT |
| GET/POST | `/api/productos` | Listar / Crear productos | JWT |
| GET/PUT/DELETE | `/api/productos/:id` | CRUD producto | JWT |
| GET/POST | `/api/clientes` | Listar / Crear clientes | JWT |
| GET/PUT/DELETE | `/api/clientes/:id` | CRUD cliente | JWT |
| GET/POST | `/api/ventas` | Listar / Crear ventas | JWT |
| GET/DELETE | `/api/ventas/:id` | Detalle / Eliminar venta | JWT |
| GET | `/api/dashboard/resumen` | KPIs del dashboard | JWT |
| GET | `/api/reportes/ventas` | Reporte por fechas | JWT |
| GET | `/docs` | Documentación Swagger | - |

## Despliegue Local

```bash
# 1. Clonar y configurar variables
cp .env.example .env
# Editar .env con JWT_SECRET, DB_PASSWORD, etc.

# 2. Iniciar con Docker Compose
docker compose -f docker-compose.yaml -f docker-compose.local.yaml up -d --build
```

## Despliegue en Coolify

- Usar el `docker-compose.yaml` raíz (no expone puertos host)
- Configurar variables de entorno en Coolify
- El frontend sirve en puerto 80, backend en puerto 3000

## Desarrollo

```bash
# Backend
cd herramientas-node-api
npm install
npm run dev

# Frontend
cd frontend-app
npm install
npm run dev
```

## Documentación API

Disponible en `/docs` (Swagger UI) al levantar el servidor.
