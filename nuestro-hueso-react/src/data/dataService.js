const API_USUARIOS = import.meta.env?.VITE_API_USUARIOS || 'http://localhost:8081/api/v1';
const API_PRODUCTOS = import.meta.env?.VITE_API_PRODUCTOS || 'http://localhost:8082/api/v1';
const API_VENTAS = import.meta.env?.VITE_API_VENTAS || 'http://localhost:8083/api/v1';

export const EVENTO_SESION = 'nuestro-hueso:sesion';

function notificarSesion() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(EVENTO_SESION));
  }
}

const PRODUCTOS_RESPALDO = [
  { id: 1, codigo: 'GAT-001', nombre: 'Arena Sanitaria Gato 5kg', categoria: 'Gatos', categoriaId: 1, precio: 8990, stock: 15, stockCritico: 4, oferta: false, precioOferta: 8990, descripcion: 'Arena aglomerante de alta absorción y control de olores.', imagen: '/img/arena.png' },
  { id: 2, codigo: 'PER-001', nombre: 'Alimento Perro Adulto 15kg', categoria: 'Perros', categoriaId: 2, precio: 29990, stock: 8, stockCritico: 3, oferta: true, precioOferta: 29990, descripcion: 'Nutrición balanceada con proteínas seleccionadas.', imagen: '/img/comida_perro.png' },
  { id: 3, codigo: 'PER-002', nombre: 'Snack Dental Canino', categoria: 'Perros', categoriaId: 2, precio: 4500, stock: 25, stockCritico: 5, oferta: false, precioOferta: 4500, descripcion: 'Snack diario para la higiene bucal de tu perro.', imagen: '/img/snack.png' },
  { id: 4, codigo: 'GAT-002', nombre: 'Alimento Gato Esterilizado 3kg', categoria: 'Gatos', categoriaId: 1, precio: 15990, stock: 12, stockCritico: 4, oferta: true, precioOferta: 15990, descripcion: 'Control de peso y salud urinaria para gatos.', imagen: '/img/comida_gato.png' }
];

function mapearProductoBackend(p) {
  return {
    id: p.id,
    codigo: p.codigo,
    nombre: p.nombre,
    categoria: p.categoria?.nombre || 'General',
    categoriaId: p.categoria?.id || 1,
    precio: p.precio,
    stock: p.stock,
    stockCritico: p.stockCritico,
    stockCriticoAlerta: p.stockCriticoAlerta,
    oferta: p.codigo === 'PER-001' || p.codigo === 'GAT-002',
    precioOferta: p.precio,
    descripcion: p.descripcion || '',
    imagen: p.imagenUrl || '/img/arena.png',
    activo: p.activo
  };
}

function mapearRol(rolBackend) {
  if (rolBackend === 'ADMIN') return 'Administrador';
  if (rolBackend === 'VENDEDOR') return 'Vendedor';
  return 'Cliente';
}

async function fetchConAuth(url, options = {}) {
  const token = sessionStorage.getItem('accessToken');
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {})
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  let response = await fetch(url, { ...options, headers });

  if (response.status === 401 && sessionStorage.getItem('refreshToken')) {
    const refreshRes = await fetch(`${API_USUARIOS}/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken: sessionStorage.getItem('refreshToken') })
    });

    if (refreshRes.ok) {
      const authData = await refreshRes.json();
      sessionStorage.setItem('accessToken', authData.accessToken);
      sessionStorage.setItem('refreshToken', authData.refreshToken);
      headers['Authorization'] = `Bearer ${authData.accessToken}`;
      response = await fetch(url, { ...options, headers });
    } else {
      dataService.logoutCliente();
    }
  }

  return response;
}

export const dataService = {
  init() {
    if (!localStorage.getItem('productos')) {
      localStorage.setItem('productos', JSON.stringify(PRODUCTOS_RESPALDO));
    }
    if (!localStorage.getItem('carrito')) {
      localStorage.setItem('carrito', JSON.stringify([]));
    }
    if (!localStorage.getItem('ordenes')) {
      localStorage.setItem('ordenes', JSON.stringify([]));
    }
    this.sincronizarProductos().catch(() => {});
  },

  async loginApi(correo, password) {
    try {
      const res = await fetch(`${API_USUARIOS}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ correo: correo.trim(), password })
      });
      const data = await res.json();
      if (!res.ok) {
        return { ok: false, error: data.mensaje || 'Credenciales incorrectas' };
      }

      sessionStorage.setItem('accessToken', data.accessToken);
      sessionStorage.setItem('refreshToken', data.refreshToken);

      const meRes = await fetchConAuth(`${API_USUARIOS}/auth/me`);
      const perfil = meRes.ok ? await meRes.json() : {};

      const usuarioBackend = data.usuario || {};
      const rolRaw = usuarioBackend.rol || data.rol;

      const usuarioNormalizado = {
        id: usuarioBackend.id || data.id || perfil.id,
        run: usuarioBackend.run || perfil.run || '',
        nombre: usuarioBackend.nombre || data.nombre || perfil.nombre,
        apellidos: usuarioBackend.apellidos || data.apellidos || perfil.apellidos,
        correo: usuarioBackend.correo || data.correo || perfil.correo,
        email: usuarioBackend.correo || data.correo || perfil.correo,
        rol: mapearRol(rolRaw),
        rolBackend: rolRaw,
        region: usuarioBackend.region || perfil.region || 'Región Metropolitana de Santiago',
        comuna: usuarioBackend.comuna || perfil.comuna || 'Santiago',
        direccion: usuarioBackend.direccion || perfil.direccion || ''
      };

      sessionStorage.setItem('usuarioActivo', JSON.stringify(usuarioNormalizado));
      if (rolRaw === 'ADMIN') {
        sessionStorage.setItem('adminActivo', JSON.stringify(usuarioNormalizado));
      }
      notificarSesion();

      return { ok: true, usuario: usuarioNormalizado };
    } catch {
      return { ok: false, error: 'No se pudo conectar con ms-usuarios (puerto 8081).' };
    }
  },

  async registroApi(datos) {
    try {
      const res = await fetch(`${API_USUARIOS}/auth/registro`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          run: datos.run.trim(),
          nombre: datos.nombre.trim(),
          apellidos: datos.apellidos.trim(),
          correo: datos.correo.trim(),
          password: datos.password,
          region: datos.region || 'Región Metropolitana de Santiago',
          comuna: datos.comuna || 'Santiago',
          direccion: datos.calle || datos.direccion || ''
        })
      });
      const data = await res.json();
      if (!res.ok) {
        const detalle = data.detalles ? Object.values(data.detalles).join('. ') : null;
        return { ok: false, error: detalle || data.mensaje || 'Error al registrar usuario' };
      }

      sessionStorage.setItem('accessToken', data.accessToken);
      sessionStorage.setItem('refreshToken', data.refreshToken);

      const usuarioBackend = data.usuario || {};
      const rolRaw = usuarioBackend.rol || data.rol;

      const usuarioNormalizado = {
        id: usuarioBackend.id || data.id,
        run: usuarioBackend.run || datos.run.trim(),
        nombre: usuarioBackend.nombre || datos.nombre,
        apellidos: usuarioBackend.apellidos || datos.apellidos,
        correo: usuarioBackend.correo || datos.correo,
        email: usuarioBackend.correo || datos.correo,
        rol: mapearRol(rolRaw),
        rolBackend: rolRaw,
        region: usuarioBackend.region || datos.region || 'Región Metropolitana de Santiago',
        comuna: usuarioBackend.comuna || datos.comuna || 'Santiago',
        direccion: usuarioBackend.direccion || datos.calle || datos.direccion || ''
      };

      sessionStorage.setItem('usuarioActivo', JSON.stringify(usuarioNormalizado));
      notificarSesion();
      return { ok: true, usuario: usuarioNormalizado };
    } catch {
      return { ok: false, error: 'No se pudo conectar con ms-usuarios (puerto 8081).' };
    }
  },

  login(email, password) {
    return this.loginApi(email, password);
  },

  loginCliente(correo, password) {
    return this.loginApi(correo, password);
  },

  getUsuarioActivo() {
    try {
      const guardado = sessionStorage.getItem('usuarioActivo') || sessionStorage.getItem('adminActivo');
      return guardado ? JSON.parse(guardado) : null;
    } catch {
      return null;
    }
  },

  estaAutenticado() {
    return Boolean(this.getUsuarioActivo() && sessionStorage.getItem('accessToken'));
  },

  esAdmin() {
    return this.getUsuarioActivo()?.rol === 'Administrador';
  },

  esVendedor() {
    const rol = this.getUsuarioActivo()?.rol;
    return rol === 'Administrador' || rol === 'Vendedor';
  },

  logoutCliente() {
    sessionStorage.removeItem('accessToken');
    sessionStorage.removeItem('refreshToken');
    sessionStorage.removeItem('usuarioActivo');
    sessionStorage.removeItem('adminActivo');
    notificarSesion();
  },

  async sincronizarProductos() {
    const res = await fetch(`${API_PRODUCTOS}/productos`);
    if (res.ok) {
      const listaBackend = await res.json();
      const mapeados = listaBackend.map(mapearProductoBackend);
      localStorage.setItem('productos', JSON.stringify(mapeados));
      return mapeados;
    }
    return this.getProductos();
  },

  async fetchCategorias() {
    const res = await fetch(`${API_PRODUCTOS}/categorias`);
    return res.ok ? await res.json() : [];
  },

  getProductos() {
    if (!localStorage.getItem('productos')) {
      localStorage.setItem('productos', JSON.stringify(PRODUCTOS_RESPALDO));
    }
    return JSON.parse(localStorage.getItem('productos'));
  },

  getProductoPorId(id) {
    return this.getProductos().find(p => p.id === parseInt(id, 10));
  },

  async crearProducto(prod) {
    const res = await fetchConAuth(`${API_PRODUCTOS}/productos`, {
      method: 'POST',
      body: JSON.stringify({
        codigo: prod.codigo || `PROD-${Date.now().toString().slice(-4)}`,
        nombre: prod.nombre,
        descripcion: prod.descripcion || '',
        precio: Number(prod.precio),
        stock: Number(prod.stock),
        stockCritico: Number(prod.stockCritico ?? 3),
        imagenUrl: prod.imagen || prod.imagenUrl || '/img/arena.png',
        categoriaId: Number(prod.categoriaId || (prod.categoria === 'Perros' ? 2 : 1))
      })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.mensaje || 'Error al crear producto');
    await this.sincronizarProductos();
    return mapearProductoBackend(data);
  },

  async actualizarProducto(id, datos) {
    const actual = this.getProductoPorId(id) || {};
    const res = await fetchConAuth(`${API_PRODUCTOS}/productos/${id}`, {
      method: 'PUT',
      body: JSON.stringify({
        codigo: datos.codigo || actual.codigo || `PROD-${id}`,
        nombre: datos.nombre ?? actual.nombre,
        descripcion: datos.descripcion ?? actual.descripcion ?? '',
        precio: Number(datos.precio ?? actual.precio),
        stock: Number(datos.stock ?? actual.stock),
        stockCritico: Number(datos.stockCritico ?? actual.stockCritico ?? 3),
        imagenUrl: datos.imagen ?? datos.imagenUrl ?? actual.imagen ?? '/img/arena.png',
        categoriaId: Number(datos.categoriaId || (datos.categoria === 'Perros' ? 2 : actual.categoriaId || 1))
      })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.mensaje || 'Error al actualizar producto');
    await this.sincronizarProductos();
    return mapearProductoBackend(data);
  },

  async eliminarProducto(id) {
    const res = await fetchConAuth(`${API_PRODUCTOS}/productos/${id}`, {
      method: 'DELETE'
    });
    if (!res.ok) throw new Error('Error al eliminar producto');
    await this.sincronizarProductos();
    return true;
  },

  getCarrito() {
    if (!localStorage.getItem('carrito')) {
      localStorage.setItem('carrito', JSON.stringify([]));
    }
    return JSON.parse(localStorage.getItem('carrito'));
  },

  guardarCarrito(items) {
    localStorage.setItem('carrito', JSON.stringify(items));
  },

  vaciarCarrito() {
    localStorage.setItem('carrito', JSON.stringify([]));
  },

  async fetchOrdenes() {
    const res = await fetchConAuth(`${API_VENTAS}/ventas`);
    if (!res.ok) return this.getOrdenes();
    const boletas = await res.json();
    return boletas.map(b => ({
      id: b.id,
      nroOrden: `BOL-${String(b.id).padStart(5, '0')}`,
      fecha: new Date(b.fecha).toLocaleDateString('es-CL'),
      estado: b.estado,
      total: b.total,
      cliente: { correo: b.usuarioCorreo, calle: b.direccionDespacho },
      items: b.detalles.map(d => ({
        id: d.productoId,
        nombre: d.nombreProducto,
        precio: d.precioUnitario,
        cantidad: d.cantidad
      }))
    }));
  },

  getOrdenes() {
    return JSON.parse(localStorage.getItem('ordenes')) || [];
  },

  async crearOrden(orden) {
    const token = sessionStorage.getItem('accessToken');
    if (!token) {
      throw new Error('Debes iniciar sesión antes de confirmar la compra.');
    }

    const direccionCompleta = `${orden.cliente.calle}${orden.cliente.depto ? ', Depto ' + orden.cliente.depto : ''}, ${orden.cliente.comuna}, ${orden.cliente.region}`;

    const res = await fetchConAuth(`${API_VENTAS}/ventas`, {
      method: 'POST',
      body: JSON.stringify({
        direccionDespacho: direccionCompleta,
        items: orden.items.map(i => ({
          productoId: Number(i.id),
          cantidad: Number(i.cantidad)
        }))
      })
    });

    const boleta = await res.json();
    if (!res.ok) {
      throw new Error(boleta.mensaje || 'No se pudo procesar la venta');
    }

    await this.sincronizarProductos().catch(() => {});

    const ordenFormateada = {
      id: boleta.id,
      nroOrden: `BOL-${String(boleta.id).padStart(5, '0')}`,
      fecha: new Date(boleta.fecha).toLocaleDateString('es-CL'),
      estado: boleta.estado,
      cliente: orden.cliente,
      items: orden.items,
      total: boleta.total
    };

    const ordenes = this.getOrdenes();
    ordenes.push(ordenFormateada);
    localStorage.setItem('ordenes', JSON.stringify(ordenes));
    return ordenFormateada;
  },

  async cambiarEstadoOrden(id, nuevoEstado) {
    const res = await fetchConAuth(`${API_VENTAS}/ventas/${id}/estado`, {
      method: 'PATCH',
      body: JSON.stringify({ estado: nuevoEstado })
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.mensaje || 'No se pudo actualizar el estado de la boleta');
    }
    if (nuevoEstado === 'ANULADA') {
      await this.sincronizarProductos().catch(() => {});
    }
    return data;
  }
};