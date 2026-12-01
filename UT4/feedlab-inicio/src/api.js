import { API_BASE_URL } from "./config.js";
import { Publicacion } from "./modelos/Publicacion.js";

let tokenSesion = null;

export async function obtenerPublicaciones() {
  const response = await fetch(`${API_BASE_URL}/posts`);

  if (!response.ok) {
    throw new Error(`HTTP ${response.status}: no se pudieron cargar las publicaciones`);
  }

  const data = await response.json();

  if (!Array.isArray(data.posts)) {
    throw new TypeError('La respuesta de la API no contiene el array posts esperado');
  }

  return data.posts.map(postJSON => new Publicacion(postJSON));
}

export async function clienteHTTP(endpoint, opciones = {}) {
  const { metodo = 'GET', cuerpo = null, requiereAuth = false } = opciones;

  if (requiereAuth && !tokenSesion) {
    throw new Error('Operación protegida: debes iniciar sesión para obtener un token.');
  }

  const cabeceras = {
    'Accept': 'application/json'
  };

  if (cuerpo !== null) {
    cabeceras['Content-Type'] = 'application/json';
  }

  if (requiereAuth) {
    cabeceras['Authorization'] = `Bearer ${tokenSesion}`;
  }

  const respuesta = await fetch(`${API_BASE_URL}${endpoint}`, {
    method: metodo,
    headers: cabeceras,
    body: cuerpo !== null ? JSON.stringify(cuerpo) : null
  });

  if (respuesta.status === 204) {
    return null;
  }

  let datos = null;
  const tipoContenido = respuesta.headers.get('content-type') || '';

  if (tipoContenido.includes('application/json')) {
    try {
      datos = await respuesta.json();
    } catch {
      datos = null;
    }
  }

  if (!respuesta.ok) {
    if (respuesta.status === 401) {
      tokenSesion = null;
    }

    const mensajeError = datos?.error?.message
      || datos?.message
      || `Error HTTP ${respuesta.status} (${respuesta.statusText || 'Petición rechazada'})`;
    throw new Error(mensajeError);
  }

  return datos;
}

export async function iniciarSesion(email, password) {
  const datos = await clienteHTTP('/auth/login', {
    metodo: 'POST',
    cuerpo: { email, password }
  });

  tokenSesion = datos?.token || datos?.accessToken || datos?.data?.token || null;
  return datos?.user ?? datos;
}

export function cerrarSesion() {
  tokenSesion = null;
}

export async function crearPublicacion({ content, topic }) {
  return clienteHTTP('/posts', {
    metodo: 'POST',
    cuerpo: { content, topic },
    requiereAuth: true
  });
}

export const apiDarLike = (idPost) =>
  clienteHTTP(`/posts/${idPost}/like`, {
    metodo: 'POST',
    requiereAuth: true
  });

export const apiObtenerMisLikes = () =>
  clienteHTTP('/users/me/likes', { requiereAuth: true });