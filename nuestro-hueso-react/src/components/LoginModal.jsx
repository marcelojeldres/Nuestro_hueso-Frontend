import React, { useState } from 'react';
import { dataService } from '../data/dataService';
import { esCorreoValido, validarPassword } from '../utils/validaciones';

export default function LoginModal({ onLoginExitoso, onCancelar }) {
  const [correo, setCorreo] = useState('');
  const [password, setPassword] = useState('');
  const [errorCorreo, setErrorCorreo] = useState('');
  const [errorPassword, setErrorPassword] = useState('');
  const [errorGeneral, setErrorGeneral] = useState('');
  const [cargando, setCargando] = useState(false);

  const handleCorreoChange = (e) => {
    const val = e.target.value;
    setCorreo(val);
    setErrorCorreo(esCorreoValido(val) ? '' : 'Ingresa un correo electrónico válido.');
  };

  const handlePasswordChange = (e) => {
    const val = e.target.value;
    setPassword(val);
    setErrorPassword(validarPassword(val));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorGeneral('');

    const errorMail = esCorreoValido(correo) ? '' : 'Ingresa un correo electrónico válido.';
    const errorPass = validarPassword(password);
    setErrorCorreo(errorMail);
    setErrorPassword(errorPass);

    if (errorMail || errorPass) {
      setErrorGeneral('Por favor completa los campos correctamente.');
      return;
    }

    setCargando(true);
    const res = await dataService.loginApi(correo, password);
    setCargando(false);

    if (res.ok) {
      onLoginExitoso?.(res.usuario);
    } else {
      setErrorGeneral(res.error);
    }
  };

  return (
    <div className="login-modal-overlay">
      <div
        style={{
          backgroundColor: '#ffffff',
          borderRadius: '16px',
          padding: '30px',
          maxWidth: '450px',
          width: '90%',
          border: '2px solid #b85c5c',
          boxShadow: '0 4px 15px rgba(0,0,0,0.2)'
        }}
        role="dialog"
        aria-modal="true"
        aria-labelledby="titulo-login"
      >
        <h3 id="titulo-login" style={{ textAlign: 'center', color: '#d97a7a', marginBottom: '15px' }}>
          Iniciar Sesión
        </h3>
        <p style={{ textAlign: 'center', fontSize: '13px', color: '#555', marginBottom: '20px' }}>
          Inicia sesión para autocompletar tus datos de despacho y finalizar tu compra.
        </p>

        {errorGeneral && (
          <div className="alert alert-danger py-2 px-3 small text-center mb-3" role="alert">
            {errorGeneral}
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate style={{ backgroundColor: '#efcccc', padding: '20px', borderRadius: '12px' }}>
          <div className="mb-3">
            <label htmlFor="login-correo" className="form-label fw-bold small mb-1">
              Correo Electrónico
            </label>
            <input
              id="login-correo"
              name="correo"
              type="email"
              autoComplete="email"
              className={`form-control ${errorCorreo ? 'is-invalid' : ''}`}
              value={correo}
              onChange={handleCorreoChange}
              placeholder="cliente@levelup.cl"
              aria-invalid={Boolean(errorCorreo)}
              aria-describedby={errorCorreo ? 'login-correo-error' : undefined}
              required
            />
            {errorCorreo && (
              <small id="login-correo-error" className="text-danger fw-bold d-block" role="alert">
                {errorCorreo}
              </small>
            )}
          </div>

          <div className="mb-3">
            <label htmlFor="login-password" className="form-label fw-bold small mb-1">
              Contraseña
            </label>
            <input
              id="login-password"
              name="password"
              type="password"
              autoComplete="current-password"
              className={`form-control ${errorPassword ? 'is-invalid' : ''}`}
              value={password}
              onChange={handlePasswordChange}
              placeholder="••••••••"
              aria-invalid={Boolean(errorPassword)}
              aria-describedby={errorPassword ? 'login-password-error' : undefined}
              required
            />
            {errorPassword && (
              <small id="login-password-error" className="text-danger fw-bold d-block" role="alert">
                {errorPassword}
              </small>
            )}
          </div>

          <div className="d-flex gap-2 justify-content-center">
            <button
              type="submit"
              disabled={cargando}
              className="btn text-white px-4"
              style={{ backgroundColor: '#0508a8', borderRadius: '20px' }}
            >
              {cargando ? 'Ingresando...' : 'Ingresar'}
            </button>
            {onCancelar && (
              <button type="button" onClick={onCancelar} className="btn btn-outline-secondary" style={{ borderRadius: '20px' }}>
                Continuar como invitado
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
