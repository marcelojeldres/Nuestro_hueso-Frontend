import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { dataService } from '../data/dataService';
import {
  esCorreoValido,
  validarCampoCliente,
  validarFormularioCliente,
  validarPassword,
  validarRun
} from '../utils/validaciones';

const FORM_INICIAL = {
  nombre: '',
  apellidos: '',
  correo: '',
  calle: '',
  depto: '',
  region: 'Región Metropolitana de Santiago',
  comuna: 'La Granja'
};

const REG_INICIAL = {
  run: '',
  nombre: '',
  apellidos: '',
  correo: '',
  password: '',
  calle: '',
  depto: '',
  region: 'Región Metropolitana de Santiago',
  comuna: 'La Granja'
};

function validarRegistro(campo, valor) {
  switch (campo) {
    case 'run':
      return validarRun(valor) ? '' : 'RUN inválido. Formato: 12345678-5.';
    case 'nombre':
      return String(valor).trim().length >= 2 ? '' : 'El nombre es obligatorio (mínimo 2 caracteres).';
    case 'apellidos':
      return String(valor).trim().length >= 2 ? '' : 'Los apellidos son obligatorios.';
    case 'correo':
      return esCorreoValido(valor) ? '' : 'Ingresa un correo válido.';
    case 'password':
      return validarPassword(valor);
    case 'calle':
      return String(valor).trim().length >= 3 ? '' : 'Ingresa calle y número.';
    default:
      return '';
  }
}

export default function Checkout({ carrito, onFinalizar }) {
  const navigate = useNavigate();
  const total = carrito.reduce((acc, item) => acc + item.precio * item.cantidad, 0);

  const [usuario, setUsuario] = useState(null);
  const [mostrarAuth, setMostrarAuth] = useState(false);
  const [modoAuth, setModoAuth] = useState('login');

  const [loginCorreo, setLoginCorreo] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [errorLogin, setErrorLogin] = useState('');

  const [regForm, setRegForm] = useState(REG_INICIAL);
  const [erroresReg, setErroresReg] = useState({});

  const [errorAuth, setErrorAuth] = useState('');
  const [errorCompra, setErrorCompra] = useState('');
  const [procesando, setProcesando] = useState(false);

  const [form, setForm] = useState(FORM_INICIAL);
  const [erroresForm, setErroresForm] = useState({});

  const [simularError, setSimularError] = useState(false);

  useEffect(() => {
    const activo = dataService.getUsuarioActivo();
    if (activo) {
      cargarDatosUsuario(activo);
    }
  }, []);

  function cargarDatosUsuario(user) {
    setUsuario(user);
    setForm((prev) => ({
      ...prev,
      nombre: user.nombre || prev.nombre,
      apellidos: user.apellidos || prev.apellidos,
      correo: user.correo || prev.correo,
      calle: user.direccion || user.calle || prev.calle,
      region: user.region || prev.region,
      comuna: user.comuna || prev.comuna
    }));
    setErroresForm({});
    setMostrarAuth(false);
    setErrorCompra('');
  }

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setErrorLogin('');
    setErrorAuth('');

    if (!esCorreoValido(loginCorreo)) {
      setErrorLogin('Ingresa un correo electrónico válido.');
      return;
    }
    if (!loginPassword) {
      setErrorLogin('La contraseña es obligatoria.');
      return;
    }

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

    const errores = {};
    ['run', 'nombre', 'apellidos', 'correo', 'password', 'calle'].forEach((campo) => {
      const error = validarRegistro(campo, regForm[campo]);
      if (error) errores[campo] = error;
    });

    setErroresReg(errores);
    if (Object.keys(errores).length > 0) {
      setErrorAuth('Revisa los campos marcados en rojo para crear tu cuenta.');
      return;
    }

    setProcesando(true);
    const res = await dataService.registroApi(regForm);
    setProcesando(false);

    if (res && res.ok) {
      cargarDatosUsuario(res.usuario);
      setRegForm(REG_INICIAL);
    } else {
      setErrorAuth(res?.error || 'No se pudo completar el registro.');
    }
  };

  const handleLogout = () => {
    dataService.logoutCliente();
    setUsuario(null);
    setForm(FORM_INICIAL);
    setErroresForm({});
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setErroresForm((prev) => ({ ...prev, [name]: validarCampoCliente(name, value) }));
  };

  const handleRegChange = (e) => {
    const { name, value } = e.target;
    setRegForm((prev) => ({ ...prev, [name]: value }));
    setErroresReg((prev) => ({ ...prev, [name]: validarRegistro(name, value) }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorCompra('');

    const errores = validarFormularioCliente(form);
    setErroresForm(errores);
    if (Object.keys(errores).length > 0) {
      setErrorCompra('Revisa los campos marcados en rojo antes de continuar.');
      return;
    }

    if (simularError) {
      navigate('/pago-fallo', { state: { total } });
      return;
    }

    if (!usuario) {
      setMostrarAuth(true);
      setModoAuth('login');
      setErrorCompra('Inicia sesión o regístrate para emitir tu boleta en el servidor.');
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

  const campoInvalido = (nombre) => (erroresForm[nombre] ? 'is-invalid' : '');

  return (
    <div className="container py-4">
      <h2 className="fw-bold mb-3">Paso de Pago y Despacho</h2>

      <div className="card border-0 shadow-sm mb-4" style={{ backgroundColor: '#efcccc' }}>
        <div className="card-body d-flex flex-wrap justify-content-between align-items-center py-2 px-3">
          {usuario ? (
            <div className="w-100 d-flex flex-wrap justify-content-between align-items-center gap-2">
              <span>
                👤 Sesión iniciada: <strong>{usuario.nombre} {usuario.apellidos || ''}</strong> ({usuario.correo})
              </span>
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
                  onClick={() => { setModoAuth('login'); setErrorAuth(''); setErrorLogin(''); }}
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
              <button type="button" className="btn-close" aria-label="Cerrar" onClick={() => setMostrarAuth(false)}></button>
            </div>

            {errorAuth && <div className="alert alert-danger py-1 px-2 small mb-2" role="alert">{errorAuth}</div>}

            {modoAuth === 'login' ? (
              <form onSubmit={handleLoginSubmit} className="row g-2 align-items-end" noValidate>
                <div className="col-md-5">
                  <label htmlFor="checkout-login-correo" className="form-label small mb-0">Correo *</label>
                  <input
                    id="checkout-login-correo"
                    name="correo"
                    type="email"
                    autoComplete="email"
                    className={`form-control form-control-sm ${errorLogin ? 'is-invalid' : ''}`}
                    placeholder="cliente@levelup.cl"
                    value={loginCorreo}
                    onChange={(e) => setLoginCorreo(e.target.value)}
                    aria-invalid={Boolean(errorLogin)}
                    required
                  />
                </div>
                <div className="col-md-5">
                  <label htmlFor="checkout-login-password" className="form-label small mb-0">Contraseña *</label>
                  <input
                    id="checkout-login-password"
                    name="password"
                    type="password"
                    autoComplete="current-password"
                    className={`form-control form-control-sm ${errorLogin ? 'is-invalid' : ''}`}
                    placeholder="Contraseña"
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    aria-invalid={Boolean(errorLogin)}
                    required
                  />
                  {errorLogin && <div className="invalid-feedback d-block">{errorLogin}</div>}
                </div>
                <div className="col-md-2">
                  <button type="submit" disabled={procesando} className="btn btn-sm btn-dark w-100">
                    Ingresar
                  </button>
                </div>
              </form>
            ) : (
              <form onSubmit={handleRegistroSubmit} className="row g-2" noValidate>
                <div className="col-md-4">
                  <label htmlFor="reg-run" className="form-label small mb-0">RUN *</label>
                  <input
                    id="reg-run"
                    name="run"
                    type="text"
                    autoComplete="off"
                    className={`form-control form-control-sm ${erroresReg.run ? 'is-invalid' : ''}`}
                    placeholder="12345678-5"
                    value={regForm.run}
                    onChange={handleRegChange}
                    aria-invalid={Boolean(erroresReg.run)}
                    required
                  />
                  {erroresReg.run && <div className="invalid-feedback">{erroresReg.run}</div>}
                </div>
                <div className="col-md-4">
                  <label htmlFor="reg-nombre" className="form-label small mb-0">Nombre *</label>
                  <input
                    id="reg-nombre"
                    name="nombre"
                    type="text"
                    autoComplete="given-name"
                    className={`form-control form-control-sm ${erroresReg.nombre ? 'is-invalid' : ''}`}
                    value={regForm.nombre}
                    onChange={handleRegChange}
                    aria-invalid={Boolean(erroresReg.nombre)}
                    required
                  />
                  {erroresReg.nombre && <div className="invalid-feedback">{erroresReg.nombre}</div>}
                </div>
                <div className="col-md-4">
                  <label htmlFor="reg-apellidos" className="form-label small mb-0">Apellidos *</label>
                  <input
                    id="reg-apellidos"
                    name="apellidos"
                    type="text"
                    autoComplete="family-name"
                    className={`form-control form-control-sm ${erroresReg.apellidos ? 'is-invalid' : ''}`}
                    value={regForm.apellidos}
                    onChange={handleRegChange}
                    aria-invalid={Boolean(erroresReg.apellidos)}
                    required
                  />
                  {erroresReg.apellidos && <div className="invalid-feedback">{erroresReg.apellidos}</div>}
                </div>
                <div className="col-md-4">
                  <label htmlFor="reg-correo" className="form-label small mb-0">Correo *</label>
                  <input
                    id="reg-correo"
                    name="correo"
                    type="email"
                    autoComplete="email"
                    className={`form-control form-control-sm ${erroresReg.correo ? 'is-invalid' : ''}`}
                    value={regForm.correo}
                    onChange={handleRegChange}
                    aria-invalid={Boolean(erroresReg.correo)}
                    required
                  />
                  {erroresReg.correo && <div className="invalid-feedback">{erroresReg.correo}</div>}
                </div>
                <div className="col-md-4">
                  <label htmlFor="reg-password" className="form-label small mb-0">Contraseña *</label>
                  <input
                    id="reg-password"
                    name="password"
                    type="password"
                    autoComplete="new-password"
                    className={`form-control form-control-sm ${erroresReg.password ? 'is-invalid' : ''}`}
                    value={regForm.password}
                    onChange={handleRegChange}
                    aria-invalid={Boolean(erroresReg.password)}
                    required
                  />
                  {erroresReg.password && <div className="invalid-feedback">{erroresReg.password}</div>}
                </div>
                <div className="col-md-4">
                  <label htmlFor="reg-calle" className="form-label small mb-0">Dirección *</label>
                  <input
                    id="reg-calle"
                    name="calle"
                    type="text"
                    autoComplete="address-line1"
                    className={`form-control form-control-sm ${erroresReg.calle ? 'is-invalid' : ''}`}
                    value={regForm.calle}
                    onChange={handleRegChange}
                    aria-invalid={Boolean(erroresReg.calle)}
                    required
                  />
                  {erroresReg.calle && <div className="invalid-feedback">{erroresReg.calle}</div>}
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

      {errorCompra && <div className="alert alert-danger mb-3" role="alert">{errorCompra}</div>}

      <div className="row g-4">
        <div className="col-12 col-md-7">
          <form onSubmit={handleSubmit} className="p-4 border rounded shadow-sm bg-white" noValidate>
            <h5 className="fw-bold mb-3">Información del Cliente</h5>
            <div className="row g-2 mb-3">
              <div className="col-md-6">
                <label htmlFor="cliente-nombre" className="form-label">Nombre *</label>
                <input
                  id="cliente-nombre"
                  name="nombre"
                  type="text"
                  autoComplete="given-name"
                  className={`form-control ${campoInvalido('nombre')}`}
                  value={form.nombre}
                  onChange={handleChange}
                  aria-invalid={Boolean(erroresForm.nombre)}
                  aria-describedby={erroresForm.nombre ? 'cliente-nombre-error' : undefined}
                  required
                />
                {erroresForm.nombre && <div id="cliente-nombre-error" className="invalid-feedback">{erroresForm.nombre}</div>}
              </div>
              <div className="col-md-6">
                <label htmlFor="cliente-apellidos" className="form-label">Apellidos *</label>
                <input
                  id="cliente-apellidos"
                  name="apellidos"
                  type="text"
                  autoComplete="family-name"
                  className={`form-control ${campoInvalido('apellidos')}`}
                  value={form.apellidos}
                  onChange={handleChange}
                  aria-invalid={Boolean(erroresForm.apellidos)}
                  aria-describedby={erroresForm.apellidos ? 'cliente-apellidos-error' : undefined}
                  required
                />
                {erroresForm.apellidos && <div id="cliente-apellidos-error" className="invalid-feedback">{erroresForm.apellidos}</div>}
              </div>
            </div>
            <div className="mb-3">
              <label htmlFor="cliente-correo" className="form-label">Correo Electrónico *</label>
              <input
                id="cliente-correo"
                name="correo"
                type="email"
                autoComplete="email"
                className={`form-control ${campoInvalido('correo')}`}
                value={form.correo}
                onChange={handleChange}
                aria-invalid={Boolean(erroresForm.correo)}
                aria-describedby={erroresForm.correo ? 'cliente-correo-error' : undefined}
                required
              />
              {erroresForm.correo && <div id="cliente-correo-error" className="invalid-feedback">{erroresForm.correo}</div>}
            </div>

            <h5 className="fw-bold mt-4 mb-3">Dirección de Entrega</h5>
            <div className="row g-2 mb-3">
              <div className="col-md-8">
                <label htmlFor="cliente-calle" className="form-label">Calle y Número *</label>
                <input
                  id="cliente-calle"
                  name="calle"
                  type="text"
                  autoComplete="address-line1"
                  className={`form-control ${campoInvalido('calle')}`}
                  value={form.calle}
                  onChange={handleChange}
                  aria-invalid={Boolean(erroresForm.calle)}
                  aria-describedby={erroresForm.calle ? 'cliente-calle-error' : undefined}
                  required
                />
                {erroresForm.calle && <div id="cliente-calle-error" className="invalid-feedback">{erroresForm.calle}</div>}
              </div>
              <div className="col-md-4">
                <label htmlFor="cliente-depto" className="form-label">Depto (opcional)</label>
                <input
                  id="cliente-depto"
                  name="depto"
                  type="text"
                  autoComplete="address-line2"
                  className="form-control"
                  value={form.depto}
                  onChange={handleChange}
                />
              </div>
            </div>

            <div className="row g-2 mb-3">
              <div className="col-md-6">
                <label htmlFor="cliente-region" className="form-label">Región *</label>
                <select
                  id="cliente-region"
                  name="region"
                  autoComplete="address-level1"
                  className={`form-select ${campoInvalido('region')}`}
                  value={form.region}
                  onChange={handleChange}
                  aria-invalid={Boolean(erroresForm.region)}
                  required
                >
                  <option value="Región Metropolitana de Santiago">Región Metropolitana de Santiago</option>
                  <option value="Región de Valparaíso">Región de Valparaíso</option>
                </select>
                {erroresForm.region && <div className="invalid-feedback d-block">{erroresForm.region}</div>}
              </div>
              <div className="col-md-6">
                <label htmlFor="cliente-comuna" className="form-label">Comuna *</label>
                <select
                  id="cliente-comuna"
                  name="comuna"
                  autoComplete="address-level2"
                  className={`form-select ${campoInvalido('comuna')}`}
                  value={form.comuna}
                  onChange={handleChange}
                  aria-invalid={Boolean(erroresForm.comuna)}
                  required
                >
                  <option value="La Granja">La Granja</option>
                  <option value="San Joaquín">San Joaquín</option>
                  <option value="Cerrillos">Cerrillos</option>
                  <option value="Santiago">Santiago</option>
                  <option value="Maipú">Maipú</option>
                  <option value="Providencia">Providencia</option>
                </select>
                {erroresForm.comuna && <div className="invalid-feedback d-block">{erroresForm.comuna}</div>}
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
              {carrito.map((i) => (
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
