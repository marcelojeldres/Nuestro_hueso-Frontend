import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { dataService } from '../data/dataService';

export default function Home({ onAgregar }) {
  const [productos, setProductos] = useState([]);

  useEffect(() => {
    setProductos(dataService.getProductos());
  }, []);

  return (
    <div className="container py-4">
      <section className="p-4 mb-4 rounded-3 text-center shadow-sm" style={{ backgroundColor: '#efcccc' }}>
        <h1 className="display-6 fw-bold text-dark">Bienvenidos a Nuestro Hueso</h1>
        <p className="fs-5 text-muted">¡Pasa, aquí no mordemos! Los mejores productos para tus mascotas.</p>
        <Link to="/categorias" className="btn text-white px-4" style={{ backgroundColor: '#d97a7a' }}>
          Explorar Categorías
        </Link>
      </section>

      <section aria-labelledby="titulo-catalogo">
        <h2 id="titulo-catalogo" className="mb-4 fw-bold">Catálogo de Productos</h2>
        <div className="row g-4">
          {productos.map((p) => (
            <div className="col-12 col-sm-6 col-lg-3" key={p.id}>
              <div className="card h-100 shadow-sm border-0 p-2">
                <img
                  src={p.imagen}
                  className="card-img-top p-2"
                  alt={p.nombre}
                  loading="lazy"
                  style={{ height: '170px', objectFit: 'contain' }}
                />
                <div className="card-body d-flex flex-column">
                  <h3 className="card-title fs-6 fw-bold">{p.nombre}</h3>
                  <p className="text-muted small flex-grow-1">{p.descripcion}</p>
                  <div className="fw-bold fs-5 text-success mb-2">
                    ${Number(p.precio).toLocaleString('es-CL')} CLP
                  </div>
                  <button
                    type="button"
                    onClick={() => onAgregar(p)}
                    className="btn text-white btn-sm w-100"
                    style={{ backgroundColor: '#d97a7a' }}
                  >
                    Añadir al carrito
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-5" aria-labelledby="titulo-consejos">
        <h2 id="titulo-consejos" className="mb-4 fw-bold">Consejos para tu mascota</h2>
        <div className="row g-4">
          <article className="col-12 col-md-6">
            <div className="card h-100 border-0 shadow-sm p-3">
              <h3 className="h5 fw-bold">🐶 Alimentación responsable</h3>
              <p className="text-muted mb-0">
                Ajusta la porción según la edad, el peso y el nivel de actividad de tu perro. Ofrece agua
                fresca siempre y evita alimentos de consumo humano que pueden ser tóxicos, como el chocolate.
              </p>
            </div>
          </article>
          <article className="col-12 col-md-6">
            <div className="card h-100 border-0 shadow-sm p-3">
              <h3 className="h5 fw-bold">🐱 Espacio y descanso para gatos</h3>
              <p className="text-muted mb-0">
                Los gatos necesitan lugares altos para observar y escondites tranquilos para descansar.
                Mantén limpia la arena y ubícala lejos del comedero para reducir el estrés.
              </p>
            </div>
          </article>
        </div>
      </section>

      <section className="mt-5" aria-labelledby="titulo-video">
        <h2 id="titulo-video" className="mb-3 fw-bold">Conoce Nuestro Hueso</h2>
        <p className="text-muted">
          Mira este breve video y descubre por qué las mascotas (y sus familias) confían en nosotros.
        </p>
        <div className="ratio ratio-16x9 shadow-sm rounded overflow-hidden">
          <video
            controls
            preload="metadata"
            poster="/img/bienvenida.png"
            aria-label="Video de presentación de Nuestro Hueso"
          >
            <source src="https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4" type="video/mp4" />
            Tu navegador no soporta el elemento de video HTML5.
          </video>
        </div>
        <p className="small text-muted mt-2">
          Video de demostración HTML5. Reemplaza el archivo por un video propio del emprendimiento antes de la entrega.
        </p>
      </section>
    </div>
  );
}
