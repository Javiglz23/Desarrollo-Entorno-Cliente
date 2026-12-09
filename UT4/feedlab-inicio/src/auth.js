// TODO sesión 9: registro, login, perfil, restauración de likes (GET /users/me/likes), creación de publicaciones (POST /posts) y cierre de sesión.
// Mantén el token en memoria. No guardes contraseñas ni tokens en localStorage.

import { registrarUsuario, iniciarSesion, cerrarSesion, tieneTokenActivo } from './api.js';

const CLAVE_USUARIO = 'feedlab:usuario';

export function guardarUsuarioLocal(usuario) {
  if (!usuario || typeof usuario !== 'object') return;

  try {
    const perfilSeguro = {
      id: usuario.id ?? null,
      displayName: typeof usuario.displayName === 'string' ? usuario.displayName : '',
      email: typeof usuario.email === 'string' ? usuario.email : '',
      interests: Array.isArray(usuario.interests) ? usuario.interests : []
    };
    localStorage.setItem(CLAVE_USUARIO, JSON.stringify(perfilSeguro));
  } catch (error) {
    console.error('No se pudo guardar el perfil en localStorage:', error);
  }
}

export function leerUsuarioLocal() {
  try {
    const texto = localStorage.getItem(CLAVE_USUARIO);
    if (!texto) return null;

    const datos = JSON.parse(texto);
    if (!datos || typeof datos !== 'object' || typeof datos.email !== 'string') {
      return null;
    }

    return {
      id: datos.id ?? null,
      displayName: typeof datos.displayName === 'string' ? datos.displayName : '',
      email: datos.email,
      interests: Array.isArray(datos.interests) ? datos.interests.filter(t => typeof t === 'string') : []
    };
  } catch {
    return null;
  }
}

export function limpiarUsuarioLocal() {
  try {
    localStorage.removeItem(CLAVE_USUARIO);
  } catch {
  }
}

export async function registrarYGuardar(datos) {
  const usuario = await registrarUsuario(datos);
  guardarUsuarioLocal(usuario);
  return usuario;
}

export async function entrarYGuardar(email, password) {
  const usuario = await iniciarSesion(email, password);
  guardarUsuarioLocal(usuario);
  return usuario;
}

export function salirYLimpiar() {
  cerrarSesion();
  limpiarUsuarioLocal();
}

export { tieneTokenActivo };