// TODO sesión 11: concentrar aquí el acceso HTTP a publicaciones y likes.
import {
  obtenerPublicaciones,
  recopilarCatalogo,
  obtenerDetalle,
  obtenerTematicas,
  crearPublicacion,
  apiDarLike,
  apiQuitarLike,
  apiObtenerMisLikes
} from './api.js';

export const repositorio = {
  listar: (parametros) => obtenerPublicaciones(parametros),
  catalogoCompleto: () => recopilarCatalogo(),
  obtenerPorId: (id) => obtenerDetalle(id),
  obtenerTematicas: () => obtenerTematicas(),
  publicar: (datos) => crearPublicacion(datos),
  darLike: (id) => apiDarLike(id),
  quitarLike: (id) => apiQuitarLike(id),
  obtenerMisLikes: () => apiObtenerMisLikes()
};