import React, { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';

export default function Navbar({ cantCarrito = 0, usuario = null, onLogout }) {
  const [abierto, setAbierto] = useState(false);
  const esAdmin = usuario?.rol === 'Administrador';
  const cerrar = () => setAbierto(false);

  const claseEnlace = ({ isActive }) =>
    `nav-link ${isActive ? 'fw-bold text-white' : 'text-white'}`;

  return (
    <nav className="navbar navbar-expand-lg navbar-dark sticky-top shadow-sm" style={{ backgroundColor: '#d97a7a' }}>
      <div className="container">
        <Link className="navbar-brand fw-bold fs-4" to="/" onClick={cerrar}>
          🐶 NUESTRO HUESO
        </Link>

        <button
          className="navbar-toggler"
          type="button"
          aria-controls="menuNav"
          aria-expanded={abierto}
          aria-label="Abrir menú de navegación"
          onClick={() => setAbierto((valor) => !valor)}
        >
          <span className="navbar-toggler-icon"></span>
        </button>

        <div className={`collapse navbar-collapse ${abierto ? 'show' : ''}`} id="menuNav">
          <ul className="navbar-nav me-auto mb-2 mb-lg-0">
            <li className="nav-item">
              <NavLink className={claseEnlace} to="/" end onClick={cerrar}>Home</NavLink>
            </li>
            <li className="nav-item">
              <NavLink className={claseEnlace} to="/categorias" onClick={cerrar}>Categorías</NavLink>
            </li>
            <li className="nav-item">
              <NavLink className={claseEnlace} to="/ofertas" onClick={cerrar}>Ofertas</NavLink>
            </li>
            {esAdmin && (
              <li className="nav-item">
                <NavLink
                  className={({ isActive }) => `nav-link fw-bold ${isActive ? 'text-white' : 'text-warning'}`}
                  to="/admin"
                  onClick={cerrar}
                >
                  Panel Admin
                </NavLink>
              </li>
            )}
          </ul>

          <div className="d-flex flex-wrap align-items-center gap-2">
            {usuario ? (
              <>
                <span className="text-white small">
                  Hola, <strong>{usuario.nombre || usuario.correo}</strong>
                </span>
                <button
                  type="button"
                  className="btn btn-outline-light btn-sm"
                  onClick={() => {
                    onLogout?.();
                    cerrar();
                  }}
                >
                  Salir
                </button>
              </>
            ) : (
              <Link to="/checkout" className="btn btn-outline-light btn-sm" onClick={cerrar}>
                Ingresar
              </Link>
            )}

            <Link to="/carrito" className="btn btn-success btn-sm px-3" onClick={cerrar}>
              <i className="bi bi-cart-fill me-1"></i> Carrito ({cantCarrito})
            </Link>
          </div>
        </div>
      </div>
    </nav>
  );
}
