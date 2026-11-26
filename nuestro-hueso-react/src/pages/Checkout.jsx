import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { dataService } from '../data/dataService';

export default function Checkout({ carrito, onFinalizar }) {
  const navigate = useNavigate();
  const total = carrito.reduce((acc, item) => acc + (item.precio * item.cantidad), 0);

  const [usuario, setUsuario] = useState(null);
  const [mostrarAuth, setMostrarAuth] = useState(false);
  const [modoAuth, setModoAuth] = useState('login');

  const [loginCorreo, setLoginCorreo] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  const [regForm, setRegForm] = useState({
    run: '',
    nombre: '',
    apellidos: '',
    correo: '',
    password: '',
    calle: '',
    depto: '',
    region: 'Región Metropolitana de Santiago',
    comuna: 'La Granja'
  });

  const [errorAuth, setErrorAuth] = useState('');
  const [errorCompra, setErrorCompra] = useState('');
  const [procesando, setProcesando] = useState(false);

  const [form, setForm] = useState({
    nombre: '',
    apellidos: '',
    correo: '',
    calle: '',
    depto: '',
    region: 'Región Metropolitana de Santiago',
    comuna: 'La Granja'
  });

  const [simularError, setSimularError] = useState(false);

  useEffect(() => {
    const activo = dataService.getUsuarioActivo();
    if (activo) {
      cargarDatosUsuario(activo);
    }
  }, []);

  const cargarDatosUsuario = (user) => {
    setUsuario(user);
    setForm(prev => ({
      ...prev,
      nombre: user.nombre || prev.nombre,
      apellidos: user.apellidos || prev.apellidos,
      correo: user.correo || prev.correo,
      calle: user.direccion || user.calle || prev.calle,
      region: user.region || prev.region,
      comuna: user.comuna || prev.comuna
    }));
    setMostrarAuth(false);
    setErrorCompra('');
  };

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setErrorAuth('');
    setProcesando(true);
    const res = await dataService.loginApi(loginCorreo, loginPassword);
    setProcesando(false);

    if (res && res.ok) {
      cargarDatosUsuario(res.usuario);
      setLoginCorreo('');
      setLoginPassword('');
    } else {
      setErrorAuth(res?.error || 'Credenciales inválidas.');
    }
  };

  const handleRegistroSubmit = async (e) => {
    e.preventDefault();
    setErrorAuth('');

    if (!regForm.run.trim()) {
      setErrorAuth('El RUN es obligatorio (ej: 12345678-5).');
      return;
    }
    if (regForm.password.length < 6) {
      setErrorAuth('La contraseña debe tener al menos 6 caracteres.');
      return;
    }

    setProcesando(true);
    const res = await dataService.registroApi(regForm);
    setProcesando(false);

    if (res && res.ok) {
      cargarDatosUsuario(res.usuario);
    } else {
      setErrorAuth(res?.error || 'No se pudo completar el registro.');
    }
  };

  const handleLogout = () => {
    dataService.logoutCliente();
    setUsuario(null);
    setForm({
      nombre: '',
      apellidos: '',
      correo: '',
      calle: '',
      depto: '',
      region: 'Región Metropolitana de Santiago',
      comuna: 'La Granja'
    });
  };

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });
  const handleRegChange = (e) => setRegForm({ ...regForm, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorCompra('');

    if (simularError) {
      navigate('/pago-fallo', { state: { total } });
      return;
    }

    if (!usuario) {
      setMostrarAuth(true);
      setModoAuth('login');
      setErrorCompra('Inicia sesión o regístrate arriba para emitir tu boleta en el servidor.');
      return;
    }

    try {
      setProcesando(true);
      const orden = await dataService.crearOrden({ cliente: form, items: carrito, total });
      onFinalizar();
      navigate('/pago-exito', { state: { orden } });
    } catch (err) {
      setErrorCompra(err.message || 'Ocurrió un error al registrar la venta.');
    } finally {
      setProcesando(false);
    }
  };

  return (
    <div className="container py-4">
      <h2 className="fw-bold mb-3">Paso de Pago y Despacho</h2>

      <div className="card border-0 shadow-sm mb-4" style={{ backgroundColor: '#efcccc' }}>
        <div className="card-body d-flex flex-wrap justify-content-between align-items-center py-2 px-3">
          {usuario ? (
            <div className="w-100 d-flex justify-content-between align-items-center">
              <span>👤 Sesión iniciada: <strong>{usuario.nombre} {usuario.apellidos || ''}</strong> ({usuario.correo})</span>
              <button type="button" onClick={handleLogout} className="btn btn-sm btn-outline-danger">
                Cerrar sesión
              </button>
            </div>
          ) : (
            <div className="w-100 d-flex flex-wrap justify-content-between align-items-center gap-2">
              <span>Inicia sesión o regístrate para autocompletar tus datos y emitir tu boleta:</span>
              <div className="d-flex gap-2">
                <button
                  type="button"
                  onClick={() => { setMostrarAuth(true); setModoAuth('login'); }}
                  className="btn btn-sm text-white"
                  style={{ backgroundColor: '#d97a7a' }}
                >
                  Iniciar sesión
                </button>
                <button
                  type="button"
                  onClick={() => { setMostrarAuth(true); setModoAuth('registro'); }}
                  className="btn btn-sm btn-outline-dark"
                >
                  Registrarse
                </button>
              </div>
            </div>
          )}
        </div>

        {!usuario && mostrarAuth && (
          <div className="border-top px-4 py-3 bg-white rounded-bottom">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <div className="btn-group">
                <button
                  type="button"
                  className={`btn btn-sm ${modoAuth === 'login' ? 'btn-danger' : 'btn-outline-danger'}`}
                  style={modoAuth === 'login' ? { backgroundColor: '#d97a7a', borderColor: '#d97a7a' } : {}}
                  onClick={() => { setModoAuth('login'); setErrorAuth(''); }}
                >
                  Iniciar Sesión
                </button>
                <button
                  type="button"
                  className={`btn btn-sm ${modoAuth === 'registro' ? 'btn-danger' : 'btn-outline-danger'}`}
                  style={modoAuth === 'registro' ? { backgroundColor: '#d97a7a', borderColor: '#d97a7a' } : {}}
                  onClick={() => { setModoAuth('registro'); setErrorAuth(''); }}
                >
                  Crear Cuenta Nueva
                </button>
              </div>
              <button type="button" className="btn-close" onClick={() => setMostrarAuth(false)}></button>
            </div>

            {errorAuth && (
              <div className="alert alert-danger py-1 px-2 small mb-2">
                {errorAuth}
              </div>
            )}

            {modoAuth === 'login' ? (
              <form onSubmit={handleLoginSubmit} className="row g-2 align-items-center">
                <div className="col-md-5">
                  <input
                    type="email"
                    className="form-control form-control-sm"
                    placeholder="Correo (ej: cliente@levelup.cl)"
                    value={loginCorreo}
                    onChange={(e) => setLoginCorreo(e.target.value)}
                    required
                  />
                </div>
                <div className="col-md-5">
                  <input
                    type="password"
                    className="form-control form-control-sm"
                    placeholder="Contraseña (ej: Cliente123!)"
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    required
                  />
                </div>
                <div className="col-md-2">
                  <button type="submit" disabled={procesando} className="btn btn-sm btn-dark w-100">
                    Ingresar
                  </button>
                </div>
              </form>
            ) : (
              <form onSubmit={handleRegistroSubmit} className="row g-2">
                <div className="col-md-4">
                  <input
                    type="text"
                    name="run"
                    className="form-control form-control-sm"
                    placeholder="RUN (ej: 12345678-5) *"
                    value={regForm.run}
                    onChange={handleRegChange}
                    required
                  />
                </div>
                <div className="col-md-4">
                  <input
                    type="text"
                    name="nombre"
                    className="form-control form-control-sm"
                    placeholder="Nombre *"
                    value={regForm.nombre}
                    onChange={handleRegChange}
                    required
                  />
                </div>
                <div className="col-md-4">
                  <input
                    type="text"
                    name="apellidos"
                    className="form-control form-control-sm"
                    placeholder="Apellidos *"
                    value={regForm.apellidos}
                    onChange={handleRegChange}
                    required
                  />
                </div>
                <div className="col-md-4">
                  <input
                    type="email"
                    name="correo"
                    className="form-control form-control-sm"
                    placeholder="Correo electrónico *"
                    value={regForm.correo}
                    onChange={handleRegChange}
                    required
                  />
                </div>
                <div className="col-md-4">
                  <input
                    type="password"
                    name="password"
                    className="form-control form-control-sm"
                    placeholder="Contraseña (mín. 6 caract.) *"
                    value={regForm.password}
                    onChange={handleRegChange}
                    required
                  />
                </div>
                <div className="col-md-4">
                  <input
                    type="text"
                    name="calle"
                    className="form-control form-control-sm"
                    placeholder="Dirección / Calle y número *"
                    value={regForm.calle}
                    onChange={handleRegChange}
                    required
                  />
                </div>
                <div className="col-12 text-end">
                  <button type="submit" disabled={procesando} className="btn btn-sm btn-success">
                    Registrar y Usar Datos
                  </button>
                </div>
              </form>
            )}
          </div>
        )}
      </div>

      {errorCompra && (
        <div className="alert alert-danger mb-3">
          {errorCompra}
        </div>
      )}

      <div className="row g-4">
        <div className="col-12 col-md-7">
          <form onSubmit={handleSubmit} className="p-4 border rounded shadow-sm bg-white">
            <h5 className="fw-bold mb-3">Información del Cliente</h5>
            <div className="row g-2 mb-3">
              <div className="col-md-6">
                <label className="form-label">Nombre *</label>
                <input
                  type="text"
                  name="nombre"
                  className="form-control"
                  value={form.nombre}
                  onChange={handleChange}
                  required
                />
              </div>
              <div className="col-md-6">
                <label className="form-label">Apellidos *</label>
                <input
                  type="text"
                  name="apellidos"
                  className="form-control"
                  value={form.apellidos}
                  onChange={handleChange}
                  required
                />
              </div>
            </div>
            <div className="mb-3">
              <label className="form-label">Correo Electrónico *</label>
              <input
                type="email"
                name="correo"
                className="form-control"
                value={form.correo}
                onChange={handleChange}
                required
              />
            </div>

            <h5 className="fw-bold mt-4 mb-3">Dirección de Entrega</h5>
            <div className="row g-2 mb-3">
              <div className="col-md-8">
                <label className="form-label">Calle y Número *</label>
                <input
                  type="text"
                  name="calle"
                  className="form-control"
                  value={form.calle}
                  onChange={handleChange}
                  required
                />
              </div>
              <div className="col-md-4">
                <label className="form-label">Depto (opcional)</label>
                <input
                  type="text"
                  name="depto"
                  className="form-control"
                  value={form.depto}
                  onChange={handleChange}
                />
              </div>
            </div>

            <div className="row g-2 mb-3">
              <div className="col-md-6">
                <label className="form-label">Región</label>
                <select name="region" className="form-select" value={form.region} onChange={handleChange}>
                  <option value="Región Metropolitana de Santiago">Región Metropolitana de Santiago</option>
                  <option value="Región de Valparaíso">Región de Valparaíso</option>
                </select>
              </div>
              <div className="col-md-6">
                <label className="form-label">Comuna</label>
                <select name="comuna" className="form-select" value={form.comuna} onChange={handleChange}>
                  <option value="La Granja">La Granja</option>
                  <option value="San Joaquín">San Joaquín</option>
                  <option value="Cerrillos">Cerrillos</option>
                  <option value="Santiago">Santiago</option>
                  <option value="Maipú">Maipú</option>
                  <option value="Providencia">Providencia</option>
                </select>
              </div>
            </div>

            <div className="form-check my-3 p-2 bg-light rounded">
              <input
                className="form-check-input ms-1 me-2"
                type="checkbox"
                id="checkError"
                checked={simularError}
                onChange={(e) => setSimularError(e.target.checked)}
              />
              <label className="form-check-label text-danger fw-semibold" htmlFor="checkError">
                Simular fallo en el pago (Para probar vista de rechazo)
              </label>
            </div>

            <button type="submit" disabled={procesando} className="btn btn-success btn-lg w-100">
              {procesando ? 'Procesando compra...' : `Pagar ahora $${total.toLocaleString('es-CL')} CLP`}
            </button>
          </form>
        </div>

        <div className="col-12 col-md-5">
          <div className="p-3 border rounded shadow-sm bg-light">
            <h5 className="fw-bold mb-3">Resumen del Pedido</h5>
            <ul className="list-group mb-3">
              {carrito.map(i => (
                <li key={i.id} className="list-group-item d-flex justify-content-between small">
                  <span>{i.nombre} (x{i.cantidad})</span>
                  <span>${(i.precio * i.cantidad).toLocaleString('es-CL')}</span>
                </li>
              ))}
            </ul>
            <div className="fw-bold text-end fs-5 text-success">
              Total: ${total.toLocaleString('es-CL')} CLP
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}