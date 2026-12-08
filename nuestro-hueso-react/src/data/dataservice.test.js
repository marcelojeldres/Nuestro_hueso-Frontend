import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { dataService } from './dataService';

const PRODUCTO_BACKEND = {
  id: 9,
  codigo: 'TEST-01',
  nombre: 'Alimento Test',
  descripcion: 'Producto de prueba',
  precio: 15000,
  stock: 5,
  stockCritico: 2,
  activo: true,
  imagenUrl: '/img/comida_perro.png',
  categoria: { id: 2, nombre: 'Perros' }
};

function jsonResponse(body, ok = true, status = 200) {
  return { ok, status, json: async () => body };
}

describe('Pruebas Unitarias - dataService', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('backend no disponible')));
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('inicializa el catálogo de productos por defecto', () => {
    dataService.init();
    const productos = dataService.getProductos();
    expect(productos.length).toBeGreaterThan(0);
    expect(productos[0]).toHaveProperty('nombre');
  });

  it('crea un producto con POST autenticado y sincroniza el catálogo', async () => {
    sessionStorage.setItem('accessToken', 'token-test');
    fetch
      .mockResolvedValueOnce(jsonResponse(PRODUCTO_BACKEND))
      .mockResolvedValueOnce(jsonResponse([PRODUCTO_BACKEND]));

    const creado = await dataService.crearProducto({
      nombre: 'Alimento Test',
      precio: 15000,
      stock: 5,
      categoria: 'Perros'
    });

    expect(creado.codigo).toBe('TEST-01');
    const [url, opciones] = fetch.mock.calls[0];
    expect(url).toContain('/productos');
    expect(opciones.method).toBe('POST');
    expect(opciones.headers.Authorization).toBe('Bearer token-test');
    expect(dataService.getProductos().some((p) => p.codigo === 'TEST-01')).toBe(true);
  });

  it('inicia sesión, guarda tokens y normaliza el rol del usuario', async () => {
    fetch
      .mockResolvedValueOnce(jsonResponse({
        accessToken: 'access-1',
        refreshToken: 'refresh-1',
        usuario: { id: 3, nombre: 'Cliente', correo: 'cliente@levelup.cl', rol: 'CLIENTE' }
      }))
      .mockResolvedValueOnce(jsonResponse({
        id: 3,
        nombre: 'Cliente',
        correo: 'cliente@levelup.cl',
        rol: 'CLIENTE'
      }));

    const res = await dataService.loginApi('cliente@levelup.cl', 'Cliente123!');

    expect(res.ok).toBe(true);
    expect(res.usuario.rol).toBe('Cliente');
    expect(sessionStorage.getItem('accessToken')).toBe('access-1');
    expect(sessionStorage.getItem('refreshToken')).toBe('refresh-1');
    expect(dataService.getUsuarioActivo().correo).toBe('cliente@levelup.cl');
  });

  it('rechaza credenciales inválidas sin guardar sesión', async () => {
    fetch.mockResolvedValueOnce(jsonResponse({ mensaje: 'Credenciales inválidas' }, false, 401));

    const res = await dataService.loginApi('admin@correo.cl', 'claveErronea');

    expect(res.ok).toBe(false);
    expect(res.error).toMatch(/Credenciales/);
    expect(sessionStorage.getItem('accessToken')).toBeNull();
    expect(dataService.getUsuarioActivo()).toBeNull();
  });

  it('guarda y recupera el carrito desde localStorage', () => {
    dataService.guardarCarrito([{ id: 1, nombre: 'Arena', cantidad: 2 }]);
    expect(dataService.getCarrito()).toHaveLength(1);
    expect(dataService.getCarrito()[0].cantidad).toBe(2);

    dataService.vaciarCarrito();
    expect(dataService.getCarrito()).toHaveLength(0);
  });

  it('exige sesión antes de registrar una orden', async () => {
    await expect(
      dataService.crearOrden({ cliente: {}, items: [], total: 0 })
    ).rejects.toThrow(/iniciar sesión/i);
  });

  it('renueva el access token cuando el backend responde 401', async () => {
    sessionStorage.setItem('accessToken', 'token-vencido');
    sessionStorage.setItem('refreshToken', 'refresh-vigente');

    fetch
      .mockResolvedValueOnce(jsonResponse({}, false, 401))
      .mockResolvedValueOnce(jsonResponse({ accessToken: 'token-nuevo', refreshToken: 'refresh-nuevo' }))
      .mockResolvedValueOnce(jsonResponse([]));

    const ordenes = await dataService.fetchOrdenes();

    expect(ordenes).toEqual([]);
    expect(sessionStorage.getItem('accessToken')).toBe('token-nuevo');
    expect(sessionStorage.getItem('refreshToken')).toBe('refresh-nuevo');
  });
});
