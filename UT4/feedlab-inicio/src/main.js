// Punto de entrada del proyecto. La interfaz inicial es estática y no hace peticiones.

// TODO sesión 1: cargar y representar publicaciones (GET /posts) y temáticas (GET /topics). Contempla carga, vacío y error.
import { registrarYGuardar, entrarYGuardar, salirYLimpiar, leerUsuarioLocal, guardarUsuarioLocal, tieneTokenActivo } from './auth.js';
import { repositorio } from './repositorio.js';
import { prepararTarjetas, buscarPublicaciones } from './feed.js';
import { ordenarParaTi, explicarRecomendacion } from './recomendaciones.js';
import { alternarLikeLocal } from './estado.js';
import { Publicacion } from './modelos/Publicacion.js';
import {
  inicializarTema,
  renderizarTarjetas,
  renderizarEstadisticas,
  renderizarBarraUsuario,
  renderizarChips,
  renderizarPerfil,
  mostrarModalDetalle
} from './ui.js';

const contenedorEstado = document.getElementById('feed-status');
const contenedorPosts = document.getElementById('posts');
const dialog = document.getElementById('post-dialog');

const paginationBar = document.getElementById('pagination-bar');
const btnPrevPage = document.getElementById('prev-page');
const btnNextPage = document.getElementById('next-page');
const pageIndicator = document.getElementById('page-indicator');
const selectOrden = document.getElementById('order');
const inputSearch = document.getElementById('search');
const selectTopic = document.getElementById('topic');

const contenedorRecomendaciones = document.getElementById('recommendations');
const contenedorInteresesParaTi = document.getElementById('for-you-interests');
const estadoParaTi = document.getElementById('for-you-status');
const barraPaginacionParaTi = document.getElementById('for-you-pagination');
const btnPrevParaTi = document.getElementById('for-you-prev');
const btnNextParaTi = document.getElementById('for-you-next');
const indicadorPaginaParaTi = document.getElementById('for-you-page-indicator');

const registerForm = document.getElementById('register-form');
const loginForm = document.getElementById('login-form');
const loginStatus = document.getElementById('login-status');
const registerStatus = document.getElementById('register-status');
const authFormsWrapper = document.getElementById('auth-forms-wrapper');
const logoutBtn = document.getElementById('logout-button');
const profileDiv = document.getElementById('profile');
const navUserPill = document.getElementById('nav-user-pill');
const createPostForm = document.getElementById('create-post-form');
const createPostStatus = document.getElementById('create-post-status');

const usuarioGuardado = leerUsuarioLocal();
const interesesPorUsuario = new Map();

const state = {
  likedPosts: new Set(),
  usuario: usuarioGuardado,
  intereses: [],
  temasDisponibles: [],
  totalServidor: 0
};

let publicaciones = [];
let rankingParaTi = [];
let offset = 0;
let paginaParaTi = 1;
let vistaActual = 'feed';
const limit = 10;

inicializarTema(document.getElementById('theme-toggle'));

function obtenerClaveUsuario(usuario) {
  if (!usuario) return '';
  return String(usuario.id || usuario.email || '');
}

function construirContextoRecomendaciones(catalogoBase = rankingParaTi.length > 0 ? rankingParaTi : publicaciones) {
  const afinidadLikes = {};
  catalogoBase.forEach(post => {
    if (state.likedPosts.has(String(post.id)) && post.topic) {
      afinidadLikes[post.topic] = (afinidadLikes[post.topic] || 0) + 1;
    }
  });
  return {
    afinidadLikes,
    likedPostIds: state.likedPosts,
    usuarioActual: state.usuario?.displayName || null
  };
}

function repintarLista(lista, contenedor, incluirMotivos = false, contexto = {}) {
  const tarjetas = prepararTarjetas(lista, post => ({
    id: post.id,
    autor: post.author,
    contenido: post.content,
    tema: post.topic,
    likes: post.likes,
    motivoRecomendacion: incluirMotivos ? explicarRecomendacion(post, state.intereses, contexto) : '',
    fecha: post.publishedAt instanceof Date
      ? post.publishedAt.toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })
      : ''
  }));
  renderizarTarjetas(tarjetas, contenedor, state.likedPosts);
}

async function abrirDetallePost(idPost) {
  const post = await repositorio.obtenerPorId(idPost);
  mostrarModalDetalle(dialog, post);
}

function actualizarStats(lista) {
  renderizarEstadisticas(lista, state.totalServidor, abrirDetallePost);
}

function alternarTemaInteres(tema) {
  if (!state.usuario || !tieneTokenActivo()) return;

  state.intereses = state.intereses.includes(tema)
    ? state.intereses.filter(t => t !== tema)
    : [...state.intereses, tema];

  state.usuario = { ...state.usuario, interests: [...state.intereses] };
  interesesPorUsuario.set(obtenerClaveUsuario(state.usuario), [...state.intereses]);

  actualizarUIUsuario();

  if (vistaActual === 'para-ti') {
    activarModoParaTi(contenedorRecomendaciones, true);
  } else if (selectOrden.value === 'for-you') {
    activarModoParaTi(contenedorPosts, true);
  }
}

function actualizarUIUsuario() {
  const tokenActivo = tieneTokenActivo();
  const sesionActiva = Boolean(state.usuario && tokenActivo);

  renderizarBarraUsuario({ navUserPill, logoutBtn, authFormsWrapper, loginForm, usuario: state.usuario, tokenActivo });
  renderizarChips(contenedorInteresesParaTi, state.temasDisponibles, state.intereses, alternarTemaInteres, sesionActiva);
  renderizarPerfil({
    profileDiv,
    usuario: state.usuario,
    tokenActivo,
    temasDisponibles: state.temasDisponibles,
    intereses: state.intereses,
    onToggleTema: alternarTemaInteres
  });
}

repositorio.obtenerTematicas()
  .then(datos => {
    const temas = Array.isArray(datos) ? datos : (datos.topics || []);
    state.temasDisponibles = temas.map(tema => typeof tema === 'string' ? tema : tema.name);

    ['topic', 'new-post-topic'].forEach(idSelect => {
      const select = document.getElementById(idSelect);
      if (!select) return;
      state.temasDisponibles.forEach(nombre => {
        const option = document.createElement('option');
        option.value = nombre;
        option.textContent = nombre;
        select.append(option);
      });
    });

    actualizarUIUsuario();
  })
  .catch(() => {});

//tengo q entender la sesion 2 y ver si está correcta,añadir sesion 4,añadir sesion 5

// TODO sesión 4: filtros de publicaciones y comparación entre filtrado en cliente y en API.
document.addEventListener('DOMContentLoaded', () => {
  const inputTexto = document.getElementById('filtro-texto');
  const selectTema = document.getElementById('filtro-tema');

  const filtrarCliente = () => {
    const filtradas = buscarPublicaciones(publicaciones, inputTexto.value, selectTema.value || null);
    repintarLista(filtradas, contenedorPosts);
    actualizarStats(filtradas);
  };

  inputTexto?.addEventListener('input', filtrarCliente);
  selectTema?.addEventListener('change', filtrarCliente);
});

// TODO sesión 5: ordenación, paginación con servidor (limit/offset), botón «Mostrar más» y vista de detalle (GET /posts/{id}).
async function cargarPagina(reiniciar = false) {
  if (selectOrden.value === 'for-you') {
    await activarModoParaTi(contenedorPosts, reiniciar);
    return;
  }

  if (reiniciar) {
    offset = 0;
  }

  contenedorEstado.textContent = 'Cargando…';

  try {
    const respuesta = await repositorio.listar({
      limit,
      offset,
      topic: selectTopic.value || undefined,
      search: inputSearch.value || undefined,
      sort: selectOrden.value || undefined
    });

    const postsPagina = Array.isArray(respuesta) ? respuesta : respuesta.posts;
    publicaciones = postsPagina;
    state.totalServidor = typeof respuesta.total === 'number' ? respuesta.total : postsPagina.length;

    const paginaActual = Math.floor(offset / limit) + 1;
    const totalPaginas = typeof respuesta.total === 'number'
      ? Math.max(1, Math.ceil(respuesta.total / limit))
      : null;

    contenedorEstado.textContent = totalPaginas
      ? `Página ${paginaActual} de ${totalPaginas}`
      : `Página ${paginaActual}`;

    repintarLista(publicaciones, contenedorPosts);
    actualizarStats(publicaciones);

    if (paginationBar) paginationBar.style.display = (offset > 0 || respuesta.hasMore) ? 'flex' : 'none';
    if (pageIndicator) pageIndicator.textContent = totalPaginas ? `Página ${paginaActual} de ${totalPaginas}` : `Página ${paginaActual}`;
    if (btnPrevPage) btnPrevPage.disabled = offset === 0;
    if (btnNextPage) btnNextPage.disabled = !respuesta.hasMore;

    // TODO sesión 7: prueba de inmutabilidad de estado
    if (publicaciones.length > 0) {
      const listaNueva = alternarLikeLocal(publicaciones, publicaciones[0].id);
      console.assert(publicaciones !== listaNueva, 'Error: el estado se mutó');
    }
  } catch (err) {
    contenedorEstado.textContent = `Error al cargar publicaciones: ${err.message}`;
    actualizarStats([]);
  }
}

btnPrevPage?.addEventListener('click', () => {
  if (selectOrden.value === 'for-you') {
    if (paginaParaTi > 1) {
      paginaParaTi -= 1;
      renderizarPaginaParaTi(contenedorPosts);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
    return;
  }
  if (offset >= limit) {
    offset -= limit;
    cargarPagina(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
});

btnNextPage?.addEventListener('click', () => {
  if (selectOrden.value === 'for-you') {
    const totalPaginas = Math.max(1, Math.ceil(rankingParaTi.length / limit));
    if (paginaParaTi < totalPaginas) {
      paginaParaTi += 1;
      renderizarPaginaParaTi(contenedorPosts);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
    return;
  }
  offset += limit;
  cargarPagina(false);
  window.scrollTo({ top: 0, behavior: 'smooth' });
});

inputSearch.addEventListener('input', () => cargarPagina(true));
selectTopic.addEventListener('change', () => {
  if (selectTopic.value && state.usuario && tieneTokenActivo()) {
    state.intereses = Array.from(new Set([selectTopic.value, ...state.intereses]));
    state.usuario = { ...state.usuario, interests: [...state.intereses] };
    interesesPorUsuario.set(obtenerClaveUsuario(state.usuario), [...state.intereses]);
    actualizarUIUsuario();
  }
  cargarPagina(true);
});
selectOrden.addEventListener('change', () => cargarPagina(true));

function aplicarCambioLikeInmutable(lista, idPost, incremento) {
  return alternarLikeLocal(lista, idPost).map(post => {
    if (String(post.id) !== String(idPost)) return post;
    const original = lista.find(p => String(p.id) === String(idPost));
    return { ...post, likes: Math.max(0, (Number(original?.likes) || 0) + incremento) };
  });
}

function conectarEventosTarjetas(contenedor, etiquetaError) {
  contenedor?.addEventListener('click', async e => {
    const btnLike = e.target.closest('.like-button');
    if (btnLike) {
      e.stopPropagation();

      if (!tieneTokenActivo()) {
        if (etiquetaError) etiquetaError.textContent = 'Tu sesión ha caducado. Inicia sesión en Cuenta para dar me gusta.';
        actualizarUIUsuario();
        cambiarVista('cuenta');
        return;
      }

      const idPost = String(btnLike.dataset.id);
      const yaTeniaLike = state.likedPosts.has(idPost);
      const listaAnterior = publicaciones;
      const rankingAnterior = rankingParaTi;

      if (yaTeniaLike) {
        state.likedPosts.delete(idPost);
        publicaciones = aplicarCambioLikeInmutable(publicaciones, idPost, -1);
        rankingParaTi = aplicarCambioLikeInmutable(rankingParaTi, idPost, -1);
      } else {
        state.likedPosts.add(idPost);
        publicaciones = aplicarCambioLikeInmutable(publicaciones, idPost, 1);
        rankingParaTi = aplicarCambioLikeInmutable(rankingParaTi, idPost, 1);
      }

      if (vistaActual === 'para-ti') {
        renderizarPaginaParaTi(contenedorRecomendaciones);
      } else if (selectOrden.value === 'for-you') {
        renderizarPaginaParaTi(contenedorPosts);
      } else {
        repintarLista(publicaciones, contenedorPosts);
        actualizarStats(publicaciones);
      }

      try {
        await (yaTeniaLike ? repositorio.quitarLike(idPost) : repositorio.darLike(idPost));
      } catch (err) {
        yaTeniaLike ? state.likedPosts.add(idPost) : state.likedPosts.delete(idPost);
        publicaciones = listaAnterior;
        rankingParaTi = rankingAnterior;
        repintarLista(publicaciones, contenedor);
        actualizarStats(publicaciones);
        actualizarUIUsuario();
        if (etiquetaError) etiquetaError.textContent = err.message;
      }
      return;
    }

    const tarjeta = e.target.closest('.post-card');
    if (tarjeta?.dataset.id) {
      await abrirDetallePost(tarjeta.dataset.id);
    }
  });
}

conectarEventosTarjetas(contenedorPosts, contenedorEstado);
conectarEventosTarjetas(contenedorRecomendaciones, estadoParaTi);
document.getElementById('dialog-close-btn').addEventListener('click', () => dialog.close());

// TODO sesión 9: autenticación (registro/login/logout), restaurar likes (GET /users/me/likes) y crear publicaciones (POST /posts).
navUserPill?.addEventListener('click', () => {
  history.replaceState(null, '', '#cuenta');
  cambiarVista('cuenta');
});

async function sincronizarLikesUsuario() {
  if (!tieneTokenActivo()) return;
  try {
    const respuestaLikes = await repositorio.obtenerMisLikes();
    const ids = Array.isArray(respuestaLikes) ? respuestaLikes : (respuestaLikes.postIds || []);
    state.likedPosts = new Set(ids.map(String));
  } catch {
  }
}

async function completarAccesoUsuario(user) {
  const clave = obtenerClaveUsuario(user);
  const gustosSesion = interesesPorUsuario.get(clave);
  const gustosApi = Array.isArray(user.interests) ? [...user.interests] : [];

  state.likedPosts.clear();
  state.intereses = gustosSesion ?? gustosApi;
  state.usuario = { ...user, interests: [...state.intereses] };
  interesesPorUsuario.set(clave, [...state.intereses]);

  guardarUsuarioLocal(state.usuario);

  if (loginStatus) loginStatus.textContent = '';
  if (registerStatus) registerStatus.textContent = '';

  actualizarUIUsuario();
  await sincronizarLikesUsuario();
  repintarLista(publicaciones, contenedorPosts);

  if (vistaActual === 'para-ti') {
    await activarModoParaTi(contenedorRecomendaciones, true);
  } else if (selectOrden.value === 'for-you') {
    await activarModoParaTi(contenedorPosts, true);
  }
}

loginForm?.addEventListener('input', () => {
  if (loginStatus) loginStatus.textContent = '';
});

registerForm?.addEventListener('input', () => {
  if (registerStatus) registerStatus.textContent = '';
});

registerForm?.addEventListener('submit', async e => {
  e.preventDefault();
  const fd = new FormData(registerForm);
  const displayName = String(fd.get('displayName') || '').trim();
  const email = String(fd.get('email') || '').trim();
  const password = String(fd.get('password') || '');

  if (displayName.length < 2) {
    if (registerStatus) registerStatus.textContent = 'El nombre debe tener al menos 2 caracteres.';
    return;
  }
  if (!email.includes('@')) {
    if (registerStatus) registerStatus.textContent = 'Introduce un correo electrónico válido.';
    return;
  }
  if (password.length < 10) {
    if (registerStatus) registerStatus.textContent = 'La contraseña debe tener al menos 10 caracteres.';
    return;
  }

  const btnSubmit = registerForm.querySelector('button[type="submit"]');
  if (btnSubmit) {
    btnSubmit.disabled = true;
    btnSubmit.textContent = 'Creando cuenta…';
  }
  if (registerStatus) registerStatus.textContent = '';

  try {
    const user = await registrarYGuardar({ displayName, email, password });
    registerForm.reset();
    await completarAccesoUsuario(user);
  } catch (err) {
    if (registerStatus) registerStatus.textContent = `Error al registrarse: ${err.message}`;
  } finally {
    if (btnSubmit) {
      btnSubmit.disabled = false;
      btnSubmit.textContent = 'Registrarme';
    }
  }
});

loginForm.addEventListener('submit', async e => {
  e.preventDefault();
  const fd = new FormData(loginForm);
  const email = String(fd.get('email') || '').trim();
  const password = String(fd.get('password') || '');

  if (!email || !password) {
    if (loginStatus) loginStatus.textContent = 'Completa tu correo y contraseña.';
    return;
  }

  const btnSubmit = loginForm.querySelector('button[type="submit"]');
  if (btnSubmit) {
    btnSubmit.disabled = true;
    btnSubmit.textContent = 'Entrando…';
  }
  if (loginStatus) loginStatus.textContent = '';

  try {
    const user = await entrarYGuardar(email, password);
    loginForm.reset();
    await completarAccesoUsuario(user);
  } catch (err) {
    if (loginStatus) loginStatus.textContent = `Error al iniciar sesión: ${err.message}`;
  } finally {
    if (btnSubmit) {
      btnSubmit.disabled = false;
      btnSubmit.textContent = 'Entrar';
    }
  }
});

logoutBtn.addEventListener('click', () => {
  salirYLimpiar();
  state.usuario = null;
  state.intereses = [];
  state.likedPosts.clear();
  if (loginStatus) loginStatus.textContent = '';
  if (registerStatus) registerStatus.textContent = '';
  actualizarUIUsuario();
  if (vistaActual === 'para-ti') {
    activarModoParaTi(contenedorRecomendaciones, true);
  } else if (selectOrden.value === 'for-you') {
    activarModoParaTi(contenedorPosts, true);
  } else {
    repintarLista(publicaciones, contenedorPosts);
  }
});

createPostForm.addEventListener('submit', async e => {
  e.preventDefault();

  if (!state.usuario || !tieneTokenActivo()) {
    createPostStatus.textContent = 'Debes iniciar sesión para poder publicar.';
    if (loginStatus) {
      loginStatus.textContent = 'Inicia sesión o crea una cuenta para publicar.';
    }
    history.replaceState(null, '', '#cuenta');
    cambiarVista('cuenta');
    if (loginForm?.elements?.email?.value) {
      loginForm.elements.password?.focus();
    } else {
      loginForm?.elements?.email?.focus();
    }
    return;
  }

  const content = document.getElementById('new-post-content').value;
  const topic = document.getElementById('new-post-topic').value;
  const listaTemas = Array.from(document.getElementById('new-post-topic').options).map(opt => opt.value).filter(Boolean);

  try {
    Publicacion.validarParaEnvio({ content, topic }, listaTemas);
    await repositorio.publicar({ content, topic });
    createPostForm.reset();
    createPostStatus.textContent = 'Publicación creada correctamente.';
    selectOrden.value = 'recent';
    history.replaceState(null, '', '#feed');
    cambiarVista('feed');
  } catch (err) {
    createPostStatus.textContent = `Error: ${err.message}`;
  }
});

// TODO sesión 10: cálculo del feed personalizado «Para ti» en el cliente según intereses.
btnPrevParaTi?.addEventListener('click', () => {
  if (paginaParaTi > 1) {
    paginaParaTi -= 1;
    renderizarPaginaParaTi(contenedorRecomendaciones);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
});

btnNextParaTi?.addEventListener('click', () => {
  const totalPaginas = Math.max(1, Math.ceil(rankingParaTi.length / limit));
  if (paginaParaTi < totalPaginas) {
    paginaParaTi += 1;
    renderizarPaginaParaTi(contenedorRecomendaciones);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
});

function renderizarPaginaParaTi(contenedorObjetivo = contenedorRecomendaciones) {
  const esVistaParaTi = contenedorObjetivo === contenedorRecomendaciones;
  const etiquetaEstado = esVistaParaTi ? estadoParaTi : contenedorEstado;
  const barra = esVistaParaTi ? barraPaginacionParaTi : paginationBar;
  const indicador = esVistaParaTi ? indicadorPaginaParaTi : pageIndicator;
  const btnPrev = esVistaParaTi ? btnPrevParaTi : btnPrevPage;
  const btnNext = esVistaParaTi ? btnNextParaTi : btnNextPage;

  const contexto = construirContextoRecomendaciones(rankingParaTi);
  const totalPaginas = Math.max(1, Math.ceil(rankingParaTi.length / limit));
  if (paginaParaTi > totalPaginas) paginaParaTi = totalPaginas;

  const inicio = (paginaParaTi - 1) * limit;
  const visibles = rankingParaTi.slice(inicio, inicio + limit);
  publicaciones = visibles;

  const temasAfinidad = Object.keys(contexto.afinidadLikes);
  const criterio = state.intereses.length > 0
    ? `intereses: ${state.intereses.join(', ')}`
    : (temasAfinidad.length > 0 ? `tus likes en ${temasAfinidad.join(', ')}` : 'popularidad y frescura');

  if (etiquetaEstado) etiquetaEstado.textContent = `Página ${paginaParaTi} de ${totalPaginas} · ${criterio}`;
  repintarLista(visibles, contenedorObjetivo, true, contexto);
  actualizarStats(visibles);

  if (barra) barra.style.display = totalPaginas > 1 ? 'flex' : 'none';
  if (indicador) indicador.textContent = `Página ${paginaParaTi} de ${totalPaginas}`;
  if (btnPrev) btnPrev.disabled = paginaParaTi <= 1;
  if (btnNext) btnNext.disabled = paginaParaTi >= totalPaginas;
}

async function activarModoParaTi(contenedorObjetivo = contenedorPosts, reiniciar = true) {
  const etiquetaEstado = contenedorObjetivo === contenedorRecomendaciones ? estadoParaTi : contenedorEstado;
  if (etiquetaEstado) etiquetaEstado.textContent = 'Calculando feed personalizado…';
  if (reiniciar) paginaParaTi = 1;

  try {
    const catalogo = await repositorio.catalogoCompleto();
    const contexto = construirContextoRecomendaciones(catalogo);
    rankingParaTi = ordenarParaTi(catalogo, state.intereses, contexto);
    state.totalServidor = catalogo.length;
    renderizarPaginaParaTi(contenedorObjetivo);
  } catch (err) {
    if (etiquetaEstado) etiquetaEstado.textContent = `Error al calcular Para ti: ${err.message}`;
  }
}

// TODO sesiones 11 y 12: separación en módulos/repositorio y pruebas finales.
function cambiarVista(nombreVista) {
  const vistasValidas = ['feed', 'para-ti', 'cuenta'];
  vistaActual = vistasValidas.includes(nombreVista) ? nombreVista : 'feed';

  document.querySelectorAll('.view-section').forEach(seccion => {
    seccion.hidden = seccion.id !== vistaActual;
  });

  document.querySelectorAll('.nav-link').forEach(enlace => {
    enlace.classList.toggle('active', enlace.dataset.view === vistaActual);
  });

  if (vistaActual === 'para-ti') {
    activarModoParaTi(contenedorRecomendaciones, true);
  } else if (vistaActual === 'feed') {
    cargarPagina(true);
  }
}

document.querySelectorAll('.nav-link, .brand').forEach(enlace => {
  enlace.addEventListener('click', e => {
    const vista = enlace.dataset.view;
    if (!vista) return;
    e.preventDefault();
    history.replaceState(null, '', `#${vista}`);
    cambiarVista(vista);
  });
});

(async () => {
  actualizarUIUsuario();
  await sincronizarLikesUsuario();
  const hashInicial = window.location.hash.replace('#', '');
  cambiarVista(hashInicial || 'feed');
})();