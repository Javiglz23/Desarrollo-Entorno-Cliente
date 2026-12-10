import { API_BASE_URL } from "./config.js";
import { Publicacion } from "./modelos/Publicacion.js";

const CLAVE_TOKEN_TEMP = 'feedlab:token_temporal';
const DURACION_TOKEN_MS = 30 * 60 * 1000;

function guardarTokenTemporal(token) {
  try {
    if (!token) {
      sessionStorage.removeItem(CLAVE_TOKEN_TEMP);
      return;
    }
    sessionStorage.setItem(
      CLAVE_TOKEN_TEMP,
      JSON.stringify({ token, expiraEn: Date.now() + DURACION_TOKEN_MS })
    );
  } catch {
  }
}

function leerTokenTemporal() {
  try {
    const texto = sessionStorage.getItem(CLAVE_TOKEN_TEMP);
    if (!texto) return null;

    const datos = JSON.parse(texto);
    if (!datos || typeof datos.token !== 'string' || Date.now() > Number(datos.expiraEn)) {
      sessionStorage.removeItem(CLAVE_TOKEN_TEMP);
      return null;
    }
    return datos.token;
  } catch {
    return null;
  }
}

let tokenSesion = leerTokenTemporal();

export function tieneTokenActivo() {
  tokenSesion = leerTokenTemporal();
  return Boolean(tokenSesion);
}

export async function obtenerPublicaciones({ limit = 10, offset = 0, topic, search, sort } = {}) {
  const params = new URLSearchParams({ limit, offset });
  if (topic) params.set('topic', topic);
  if (search) params.set('search', search);
  if (sort) params.set('sort', sort);

  const response = await fetch(`${API_BASE_URL}/posts?${params.toString()}`);

  if (!response.ok) {
    throw new Error(`HTTP ${response.status}: no se pudieron cargar las publicaciones`);
  }

  const data = await response.json();

  if (!Array.isArray(data.posts)) {
    throw new TypeError('La respuesta de la API no contiene el array posts esperado');
  }

  const publicaciones = data.posts.map(postJSON => new Publicacion(postJSON));

  return {
    ...data,
    posts: publicaciones
  };
}

export async function recopilarCatalogo() {
  const mapaPublicaciones = new Map();
  const limit = 50;
  let offset = 0;
  let hasMore = true;
  let paginas = 0;

  while (hasMore && paginas < 5) {
    const respuesta = await obtenerPublicaciones({ limit, offset });
    const lista = Array.isArray(respuesta) ? respuesta : (respuesta.posts || []);

    for (const post of lista) {
      mapaPublicaciones.set(post.id, post);
    }

    hasMore = Boolean(respuesta?.hasMore) && lista.length > 0;
    offset += limit;
    paginas += 1;
  }

  return Array.from(mapaPublicaciones.values());
}

export async function clienteHTTP(endpoint, opciones = {}) {
  const { metodo = 'GET', cuerpo = null, requiereAuth = false } = opciones;
  tokenSesion = leerTokenTemporal();

  if (requiereAuth && !tokenSesion) {
    throw new Error('Debes iniciar sesión para realizar esta acción.');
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
      guardarTokenTemporal(null);
    }

    const mensajeError = datos?.error?.message
      || datos?.message
      || `Error HTTP ${respuesta.status} (${respuesta.statusText || 'Petición rechazada'})`;
    throw new Error(mensajeError);
  }

  return datos;
}

export async function registrarUsuario({ displayName, email, password }) {
  const nombreLimpio = typeof displayName === 'string' ? displayName.trim() : '';
  const correoLimpio = typeof email === 'string' ? email.trim() : '';

  const datos = await clienteHTTP('/auth/register', {
    metodo: 'POST',
    cuerpo: { displayName: nombreLimpio, email: correoLimpio, password }
  });

  tokenSesion = datos?.token || datos?.accessToken || datos?.data?.token || null;
  guardarTokenTemporal(tokenSesion);

  if (!tokenSesion) {
    const usuarioLogin = await iniciarSesion(correoLimpio, password);
    return {
      ...usuarioLogin,
      displayName: usuarioLogin?.displayName || nombreLimpio
    };
  }

  const usuario = datos?.user ?? datos;
  return {
    ...usuario,
    displayName: usuario?.displayName || nombreLimpio,
    email: usuario?.email || correoLimpio
  };
}

export async function iniciarSesion(email, password) {
  const correoLimpio = typeof email === 'string' ? email.trim() : '';

  const datos = await clienteHTTP('/auth/login', {
    metodo: 'POST',
    cuerpo: { email: correoLimpio, password }
  });

  tokenSesion = datos?.token || datos?.accessToken || datos?.data?.token || null;
  guardarTokenTemporal(tokenSesion);
  const usuario = datos?.user ?? datos;
  return {
    ...usuario,
    email: usuario?.email || correoLimpio
  };
}

export function cerrarSesion() {
  tokenSesion = null;
  guardarTokenTemporal(null);
}

export async function crearPublicacion({ content, topic }) {
  return clienteHTTP('/posts', {
    metodo: 'POST',
    cuerpo: { content, topic },
    requiereAuth: true
  });
}

export async function obtenerTematicas() {
  return clienteHTTP('/topics');
}

export async function obtenerDetalle(idPost) {
  const datos = await clienteHTTP(`/posts/${idPost}`);
  return datos?.post ?? datos;
}

export const apiDarLike = (idPost) =>
  clienteHTTP(`/posts/${idPost}/like`, {
    metodo: 'POST',
    requiereAuth: true
  });

export const apiQuitarLike = (idPost) =>
  clienteHTTP(`/posts/${idPost}/like`, {
    metodo: 'DELETE',
    requiereAuth: true
  });

export const apiObtenerMisLikes = () =>
  clienteHTTP('/users/me/likes', { requiereAuth: true });