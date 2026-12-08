import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { dataService } from '../data/dataService';
import { validarFormularioProducto } from '../utils/validaciones';

export default function AdminDashboard() {
  const [adminUser, setAdminUser] = useState(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorLogin, setErrorLogin] = useState('');
  const [cargandoLogin, setCargandoLogin] = useState(false);

  const [productos, setProductos] = useState([]);
  const [ordenes, setOrdenes] = useState([]);
  const [nuevoNombre, setNuevoNombre] = useState('');
  const [nuevoPrecio, setNuevoPrecio] = useState('');
  const [nuevoStock, setNuevoStock] = useState('10');
  const [nuevaCategoria, setNuevaCategoria] = useState('Gatos');
  const [erroresProducto, setErroresProducto] = useState({});
  const [mensajeEstado, setMensajeEstado] = useState('');
  const [errorAccion, setErrorAccion] = useState('');
  const [actualizandoBoletaId, setActualizandoBoletaId] = useState(null);

  useEffect(() => {
    dataService.init();
    const activo = dataService.getUsuarioActivo();
    if (activo && activo.rol === 'Administrador') {
      setAdminUser(activo);
      cargarDatosAdmin();
    } else {
      setProductos(dataService.getProductos());
    }
  }, []);

  async function cargarDatosAdmin() {
    setErrorAccion('');
    try {
      const listaProd = await dataService.sincronizarProductos();
      setProductos(listaProd);
    } catch {
      setProductos(dataService.getProductos());
    }

    try {
      const listaOrdenes = await dataService.fetchOrdenes();
      setOrdenes(listaOrdenes);
    } catch {
      setOrdenes(dataService.getOrdenes());
    }
  }

  const handleLogin = async (e) => {
    e.preventDefault();
    setErrorLogin('');

    if (!email.trim() || !password) {
      setErrorLogin('Ingresa tu correo y contraseña.');
      return;
    }

    setCargandoLogin(true);

    const res = await dataService.loginApi(email, password);
    setCargandoLogin(false);

    if (res.ok && res.usuario && res.usuario.rol === 'Administrador') {
      setAdminUser(res.usuario);
      setErrorLogin('');
      await cargarDatosAdmin();
    } else {
      dataService.logoutCliente();
      setErrorLogin(res.error || 'Credenciales inválidas o no cuenta con permisos de Administrador.');
    }
  };

  const handleLogout = () => {
    dataService.logoutCliente();
    setAdminUser(null);
    setOrdenes([]);
    setEmail('');
    setPassword('');
  };

  const handleCrear = async (e) => {
    e.preventDefault();
    setMensajeEstado('');
    setErrorAccion('');

    const errores = validarFormularioProducto({
      nombre: nuevoNombre,
      precio: nuevoPrecio,
      stock: nuevoStock
    });
    setErroresProducto(errores);
    if (Object.keys(errores).length > 0) {
      setErrorAccion('Revisa los datos del producto antes de guardarlo.');
      return;
    }

    try {
      await dataService.crearProducto({
        nombre: nuevoNombre.trim(),
        precio: parseInt(nuevoPrecio, 10),
        categoria: nuevaCategoria,
        categoriaId: nuevaCategoria === 'Perros' ? 2 : 1,
        stock: parseInt(nuevoStock || '10', 10),
        descripcion: 'Producto administrado desde Panel Admin',
        imagen: nuevaCategoria === 'Perros' ? '/img/comida_perro.png' : '/img/arena.png'
      });
      setNuevoNombre('');
      setNuevoPrecio('');
      setNuevoStock('10');
      setErroresProducto({});
      setMensajeEstado('Producto guardado en ms-productos.');
      await cargarDatosAdmin();
    } catch (err) {
      setErrorAccion(err.message || 'No se pudo crear el producto.');
    }
  };

  const handleEliminar = async (id) => {
    if (!window.confirm('¿Deseas eliminar este producto del inventario?')) return;
    setMensajeEstado('');
    setErrorAccion('');

    try {
      await dataService.eliminarProducto(id);
      setMensajeEstado('Producto eliminado del inventario.');
      await cargarDatosAdmin();
    } catch (err) {
      setErrorAccion(err.message || 'No se pudo eliminar el producto.');
    }
  };

  const handleCambiarEstadoBoleta = async (id, nuevoEstado) => {
    if (nuevoEstado === 'ANULADA') {
      const confirmar = window.confirm('¿Anular esta boleta? El stock de sus productos volverá al inventario.');
      if (!confirmar) return;
    }

    setMensajeEstado('');
    setErrorAccion('');
    setActualizandoBoletaId(id);

    try {
      await dataService.cambiarEstadoOrden(id, nuevoEstado);
      setMensajeEstado(
        nuevoEstado === 'ANULADA'
          ? 'Boleta anulada y stock repuesto en ms-productos.'
          : `Estado de la boleta actualizado a ${nuevoEstado}.`
      );
      await cargarDatosAdmin();
    } catch (err) {
      setErrorAccion(err.message || 'No se pudo cambiar el estado de la boleta.');
    } finally {
      setActualizandoBoletaId(null);
    }
  };

  if (!adminUser) {
    return (
      <div className="container py-5" style={{ maxWidth: '450px' }}>
        <div className="card shadow-sm p-4 border-danger">
          <div className="text-center mb-4">
            <h3 className="fw-bold text-danger">PANEL ADMINISTRADOR</h3>
            <p className="text-muted small">Inicie sesión con una cuenta de Administrador para continuar</p>
          </div>

          {errorLogin && <div className="alert alert-danger py-2 small">{errorLogin}</div>}

          <form onSubmit={handleLogin} noValidate>
            <div className="mb-3">
              <label htmlFor="admin-correo" className="form-label fw-bold">Correo Electrónico</label>
              <input
                id="admin-correo"
                name="correo"
                type="email"
                autoComplete="email"
                className="form-control"
                placeholder="admin@levelup.cl"
                value={email}
                onChange={e => setEmail(e.target.value)}
                required
              />
            </div>
            <div className="mb-3">
              <label htmlFor="admin-password" className="form-label fw-bold">Contraseña</label>
              <input
                id="admin-password"
                name="password"
                type="password"
                autoComplete="current-password"
                className="form-control"
                placeholder="••••••••"
                value={password}
                onChange={e => setPassword(e.target.value)}
                required
              />
            </div>
            <button type="submit" disabled={cargandoLogin} className="btn btn-dark w-100 fw-bold mb-3">
              {cargandoLogin ? 'Verificando...' : 'Ingresar al Panel'}
            </button>
            <div className="text-center">
              <Link to="/" className="text-decoration-none text-muted small">← Volver a la Tienda</Link>
            </div>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="container py-4">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h2 className="fw-bold m-0">Panel de Administración</h2>
          <small className="text-muted">Administrador activo: <strong>{adminUser.correo || adminUser.email}</strong></small>
        </div>
        <div>
          <button onClick={handleLogout} className="btn btn-outline-danger btn-sm me-2">Cerrar Sesión</button>
          <Link to="/" className="btn btn-outline-secondary btn-sm">Volver a la Tienda</Link>
        </div>
      </div>

      {mensajeEstado && <div className="alert alert-success py-2 small">{mensajeEstado}</div>}
      {errorAccion && <div className="alert alert-danger py-2 small">{errorAccion}</div>}

      <div className="row g-3 mb-4">
        <div className="col-12 col-md-4">
          <div className="card text-white bg-primary p-3 shadow-sm">
            <h5>Compras Realizadas</h5>
            <h3 className="fw-bold">{ordenes.length}</h3>
          </div>
        </div>
        <div className="col-12 col-md-4">
          <div className="card text-white bg-success p-3 shadow-sm">
            <h5>Productos Activos</h5>
            <h3 className="fw-bold">{productos.length}</h3>
          </div>
        </div>
        <div className="col-12 col-md-4">
          <div className="card text-white bg-warning p-3 shadow-sm">
            <h5>Estado Servicios</h5>
            <h3 className="fw-bold">8081 · 8082 · 8083</h3>
          </div>
        </div>
      </div>

      <div className="card p-3 shadow-sm mb-4">
        <h5 className="fw-bold">Añadir Nuevo Producto al Inventario</h5>
        <form onSubmit={handleCrear} className="row g-2 mt-1 align-items-end" noValidate>
          <div className="col-12 col-md-4">
            <label htmlFor="producto-nombre" className="form-label small mb-0">Nombre *</label>
            <input
              id="producto-nombre"
              name="nombre"
              type="text"
              autoComplete="off"
              className={`form-control ${erroresProducto.nombre ? 'is-invalid' : ''}`}
              placeholder="Nombre del producto"
              value={nuevoNombre}
              onChange={e => {
                setNuevoNombre(e.target.value);
                setErroresProducto(prev => ({ ...prev, nombre: '' }));
              }}
              aria-invalid={Boolean(erroresProducto.nombre)}
              required
            />
            {erroresProducto.nombre && <div className="invalid-feedback">{erroresProducto.nombre}</div>}
          </div>
          <div className="col-6 col-md-2">
            <label htmlFor="producto-categoria" className="form-label small mb-0">Categoría</label>
            <select
              id="producto-categoria"
              name="categoria"
              className="form-select"
              value={nuevaCategoria}
              onChange={e => setNuevaCategoria(e.target.value)}
            >
              <option value="Gatos">Gatos</option>
              <option value="Perros">Perros</option>
            </select>
          </div>
          <div className="col-6 col-md-2">
            <label htmlFor="producto-precio" className="form-label small mb-0">Precio (CLP) *</label>
            <input
              id="producto-precio"
              name="precio"
              type="number"
              min="1"
              className={`form-control ${erroresProducto.precio ? 'is-invalid' : ''}`}
              placeholder="Precio"
              value={nuevoPrecio}
              onChange={e => {
                setNuevoPrecio(e.target.value);
                setErroresProducto(prev => ({ ...prev, precio: '' }));
              }}
              aria-invalid={Boolean(erroresProducto.precio)}
              required
            />
            {erroresProducto.precio && <div className="invalid-feedback">{erroresProducto.precio}</div>}
          </div>
          <div className="col-6 col-md-1">
            <label htmlFor="producto-stock" className="form-label small mb-0">Stock *</label>
            <input
              id="producto-stock"
              name="stock"
              type="number"
              min="0"
              className={`form-control ${erroresProducto.stock ? 'is-invalid' : ''}`}
              placeholder="Stock"
              value={nuevoStock}
              onChange={e => {
                setNuevoStock(e.target.value);
                setErroresProducto(prev => ({ ...prev, stock: '' }));
              }}
              aria-invalid={Boolean(erroresProducto.stock)}
              required
            />
            {erroresProducto.stock && <div className="invalid-feedback">{erroresProducto.stock}</div>}
          </div>
          <div className="col-6 col-md-3">
            <button type="submit" className="btn btn-success w-100">+ Guardar</button>
          </div>
        </form>
      </div>

      <div className="card p-3 shadow-sm mb-4">
        <h5 className="fw-bold mb-3">Inventario Actual</h5>
        <div className="table-responsive">
          <table className="table table-striped align-middle">
            <thead>
              <tr>
                <th>ID</th>
                <th>Nombre</th>
                <th>Categoría</th>
                <th>Stock</th>
                <th>Precio</th>
                <th>Acción</th>
              </tr>
            </thead>
            <tbody>
              {productos.map(p => (
                <tr key={p.id}>
                  <td>{p.id}</td>
                  <td>{p.nombre}</td>
                  <td>{p.categoria}</td>
                  <td>{p.stock}</td>
                  <td>${p.precio.toLocaleString('es-CL')}</td>
                  <td>
                    <button className="btn btn-danger btn-sm" onClick={() => handleEliminar(p.id)}>Eliminar</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card p-3 shadow-sm">
        <h5 className="fw-bold mb-3">Boletas Emitidas</h5>
        <div className="table-responsive">
          <table className="table table-bordered align-middle">
            <thead>
              <tr>
                <th>N° Boleta</th>
                <th>Fecha</th>
                <th>Cliente</th>
                <th>Total</th>
                <th>Estado y Acción</th>
              </tr>
            </thead>
            <tbody>
              {ordenes.length === 0 ? (
                <tr>
                  <td colSpan="5" className="text-center text-muted">Aún no hay boletas registradas.</td>
                </tr>
              ) : (
                ordenes.map(o => {
                  const estaAnulada = o.estado === 'ANULADA';
                  return (
                    <tr key={o.id}>
                      <td>#{o.nroOrden}</td>
                      <td>{o.fecha}</td>
                      <td>{o.cliente?.correo || '-'}</td>
                      <td>${Number(o.total).toLocaleString('es-CL')} CLP</td>
                      <td>
                        <select
                          className="form-select form-select-sm"
                          value={o.estado || 'EMITIDA'}
                          disabled={estaAnulada || actualizandoBoletaId === o.id}
                          onChange={e => handleCambiarEstadoBoleta(o.id, e.target.value)}
                        >
                          <option value="EMITIDA">EMITIDA</option>
                          <option value="PAGADA">PAGADA</option>
                          <option value="DESPACHADA">DESPACHADA</option>
                          <option value="ANULADA">ANULADA</option>
                        </select>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}