# Nuestro Hueso — Frontend React

Tienda online de alimentos y accesorios para mascotas. Este frontend consume los
tres microservicios del backend (`ms-usuarios`, `ms-productos`, `ms-ventas`).

## Tecnologías

- React 19 + Vite
- React Router
- Bootstrap 5 + Bootstrap Icons
- Vitest + Testing Library + cobertura V8

## Requisitos

- Node.js 20 o superior
- Backend levantado en los puertos `8081`, `8082` y `8083`

## Instalación

```bash
cd nuestro-hueso-react
npm install
cp .env.example .env
npm run dev
```

La aplicación queda disponible en `http://localhost:5173`.

## Scripts

| Comando | Descripción |
|---|---|
| `npm run dev` | Servidor de desarrollo |
| `npm run build` | Compila la versión de producción en `dist/` |
| `npm run preview` | Sirve la build de producción |
| `npm test` | Ejecuta las pruebas unitarias |
| `npm run test:watch` | Pruebas en modo interactivo |
| `npm run test:coverage` | Pruebas + reporte de cobertura en `coverage/` |
| `npm run lint` | Análisis estático con Oxlint |

## Pruebas

```bash
npm run test:coverage
```

El reporte HTML se genera en `coverage/index.html`. Al cierre de la última
ejecución: **45 pruebas aprobadas** y alrededor de **60% de cobertura de
sentencias**.

> La pauta menciona Jasmine y Karma. La implementación usa Vitest + Testing
> Library (equivalente moderno para Vite/React). Si el docente exige
> literalmente Jasmine/Karma, revisar esa decisión antes de la entrega.

## Estructura

```
src/
├── components/   Navbar, Footer, LoginModal, ProtectedRoute
├── data/         dataService (REST, JWT, carrito, órdenes)
├── pages/        Home, Categorías, Ofertas, Carrito, Checkout, Admin, Pagos
├── utils/        validaciones reutilizables (correo, RUN, formularios)
├── test/         setup de Testing Library
├── App.jsx       rutas y estado global del carrito/sesión
└── main.jsx      punto de entrada + Bootstrap
```

## Funcionalidades principales

- Catálogo, filtro por categoría, ofertas y carrito persistente.
- Checkout con validación JS, autocompletado y resumen del pedido.
- Registro/login con JWT (access + refresh token).
- Panel de administración con CRUD de productos y gestión de boletas.
- Rutas protegidas por rol: solo `Administrador` accede al panel.
- Diseño responsivo con Bootstrap.

## Variables de entorno

| Variable | Valor por defecto |
|---|---|
| `VITE_API_USUARIOS` | `http://localhost:8081/api/v1` |
| `VITE_API_PRODUCTOS` | `http://localhost:8082/api/v1` |
| `VITE_API_VENTAS` | `http://localhost:8083/api/v1` |

## Credenciales de prueba (seeder del backend)

| Rol | Correo | Contraseña |
|---|---|---|
| Administrador | `admin@levelup.cl` | `Admin123!` |
| Vendedor | `vendedor@levelup.cl` | `Vendedor123!` |
| Cliente | `cliente@levelup.cl` | `Cliente123!` |
