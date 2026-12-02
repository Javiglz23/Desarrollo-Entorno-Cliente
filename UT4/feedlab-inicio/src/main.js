// Punto de entrada del proyecto. La interfaz inicial es estática y no hace peticiones.

// TODO sesión 1: cargar y representar publicaciones (GET /posts) y temáticas (GET /topics). Contempla carga, vacío y error.
import { iniciarSesion, cerrarSesion } from './api.js';
import { repositorio } from './repositorio.js';
import { guardarInteresesLocales, leerInteresesLocales } from './preferencias.js';
import { seleccionarPublicaciones, prepararTarjetas, buscarPublicaciones, ordenarPorRecientes, ordenarPorPopulares } from './feed.js';
import { puntuarPublicacion, crearPuntuador, ordenarParaTi } from './recomendaciones.js';
import { calcularEstadisticas } from './estadisticas.js';
import { actualizarPublicacionEnLista, alternarLikeLocal } from './estado.js';
import { Publicacion } from './modelos/Publicacion.js';

const contenedorEstado = document.getElementById('feed-status');
const contenedorPosts = document.getElementById('posts');
let publicaciones = [];

function renderizarTarjetas(tarjetasPreparadas, contenedor) {
  const nodos = tarjetasPreparadas.map(tarjeta => {
    const articulo = document.createElement('article');
    articulo.className = 'post-card';
    articulo.dataset.id = tarjeta.id;

    const autor = document.createElement('h3');
    autor.textContent = tarjeta.autor;

    const contenido = document.createElement('p');
    contenido.textContent = tarjeta.contenido;

    const metadatos = document.createElement('footer');
    const tieneLike = state.likedPosts.has(tarjeta.id);

    const textoMeta = document.createElement('span');
    textoMeta.textContent = `${tarjeta.metadatos} · `;

    const botonLike = document.createElement('button');
    botonLike.type = 'button';
    botonLike.className = 'like-button';
    botonLike.dataset.id = tarjeta.id;
    botonLike.textContent = tieneLike ? '❤️' : '♡';

    metadatos.append(textoMeta, botonLike);
    articulo.append(autor, contenido, metadatos);
    return articulo;
  });

  contenedor.replaceChildren(...nodos);
}

contenedorEstado.textContent = 'Cargando publicaciones…';

// Cargar temáticas mediante el repositorio y aplicar preferencias locales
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

    // Preseleccionar filtro de temática si hay intereses guardados en localStorage
    if (selectTopic && state.intereses.length > 0 && state.temasDisponibles.includes(state.intereses[0])) {
      selectTopic.value = state.intereses[0];
      cargarPagina(true);
    }

    renderizarSelectorIntereses();
  })
  .catch(() => {});

//tengo q entender la sesion 2 y ver si está correcta,añadir sesion 4,añadir sesion 5

// 2. Llamamos a repositorio.listar()
repositorio.listar()
  .then(datos => {
    publicaciones = Array.isArray(datos) ? datos : datos.posts;

    // Filtramos usando tu función de feed.js
    const filtradas = seleccionarPublicaciones(publicaciones, post => post.likes >= 10);

    // Comprobación de inmutabilidad en consola
    console.log(`Originales: ${publicaciones.length} | Filtradas: ${filtradas.length}`);

    // Transformamos los datos con tu segunda función de feed.js
    const tarjetasPreparadas = prepararTarjetas(filtradas, post => ({
      id: post.id,
      autor: post.author,
      contenido: post.content,
      metadatos: `Tema: ${post.topic} · ${post.likes} likes`
    }));

    // Pintamos en el DOM
    if (tarjetasPreparadas.length === 0) {
      contenedorEstado.textContent = 'No hay publicaciones disponibles.';
      contenedorPosts.replaceChildren();
    } else {
      contenedorEstado.textContent = '';
      renderizarTarjetas(tarjetasPreparadas, contenedorPosts);
    }

    if (btnMostrarMas && typeof datos.hasMore === 'boolean') {
      btnMostrarMas.style.display = datos.hasMore ? 'block' : 'none';
    }

    // Actualizamos estadísticas de la sesión 6 con las publicaciones visibles
    actualizarEstadisticas(filtradas);

    // TODO sesión 7: prueba de inmutabilidad de estado
    if (publicaciones.length > 0) {
      const listaNueva = alternarLikeLocal(publicaciones, publicaciones[0].id);
      console.assert(publicaciones !== listaNueva, 'Error: el estado se mutó');
    }
  })
  .catch(err => {
    contenedorEstado.textContent = `Error al cargar publicaciones: ${err.message}`;
    actualizarEstadisticas([]);
  });


// TODO sesión 4: filtros de publicaciones y comparación entre filtrado en cliente y en API.

document.addEventListener('DOMContentLoaded', () => {
  const inputTexto = document.getElementById('filtro-texto');
  const selectTema = document.getElementById('filtro-tema');

  inputTexto?.addEventListener('input', () => {
    const texto = inputTexto.value;
    const tema = selectTema.value || null;
    const filtradas = buscarPublicaciones(publicaciones, texto, tema);
    renderizarTarjetas(filtradas, contenedorPosts);
    actualizarEstadisticas(filtradas);
  });

  selectTema?.addEventListener('change', () => {
    const texto = inputTexto.value;
    const tema = selectTema.value || null;
    const filtradas = buscarPublicaciones(publicaciones, texto, tema);
    renderizarTarjetas(filtradas, contenedorPosts);
    actualizarEstadisticas(filtradas);
  });
});


// TODO sesión 5: ordenación, paginación con servidor (limit/offset), botón «Mostrar más» y vista de detalle (GET /posts/{id}).
let offset = 0;
const limit = 12;

const btnMostrarMas = document.getElementById('show-more');
const selectOrden = document.getElementById('order');
const inputSearch = document.getElementById('search');
const selectTopic = document.getElementById('topic');
const dialog = document.getElementById('post-dialog');

async function cargarPagina(reiniciar = false) {
  if (selectOrden.value === 'for-you') {
    await activarModoParaTi();
    return;
  }

  if (reiniciar) {
    offset = 0;
    publicaciones = [];
  }

  const respuesta = await repositorio.listar({
    limit,
    offset,
    topic: selectTopic.value || undefined,
    search: inputSearch.value || undefined,
    sort: selectOrden.value || undefined
  });

  const nuevosPosts = Array.isArray(respuesta) ? respuesta : respuesta.posts;
  publicaciones = [...publicaciones, ...nuevosPosts];

  const tarjetasPreparadas = prepararTarjetas(publicaciones, post => ({
    id: post.id,
    autor: post.author,
    contenido: post.content,
    metadatos: `Tema: ${post.topic} · ${post.likes} likes`
  }));

  contenedorEstado.textContent = '';
  renderizarTarjetas(tarjetasPreparadas, contenedorPosts);
  actualizarEstadisticas(publicaciones);
  btnMostrarMas.style.display = respuesta.hasMore ? 'block' : 'none';
}

btnMostrarMas.addEventListener('click', () => {
  offset += limit;
  cargarPagina(false);
});

inputSearch.addEventListener('input', () => cargarPagina(true));
selectTopic.addEventListener('change', () => {
  if (selectTopic.value) {
    state.intereses = Array.from(new Set([selectTopic.value, ...state.intereses]));
    guardarInteresesLocales(state.intereses);
    renderizarSelectorIntereses();
  }
  cargarPagina(true);
});
selectOrden.addEventListener('change', () => cargarPagina(true));

contenedorPosts.addEventListener('click', async e => {
  // Si se pulsa el botón de like, alternar like en el repositorio
  const btnLike = e.target.closest('.like-button');
  if (btnLike) {
    const idPost = btnLike.dataset.id;
    try {
      if (state.likedPosts.has(idPost)) {
        await repositorio.quitarLike(idPost);
        state.likedPosts.delete(idPost);
      } else {
        await repositorio.darLike(idPost);
        state.likedPosts.add(idPost);
      }
      publicaciones = alternarLikeLocal(publicaciones, idPost);
      repintarTarjetasActuales();
    } catch (err) {
      contenedorEstado.textContent = err.message;
    }
    return;
  }

  const tarjeta = e.target.closest('.post-card');
  if (!tarjeta || !tarjeta.dataset.id) return;

  const post = await repositorio.obtenerPorId(tarjeta.dataset.id);

  document.getElementById('dialog-author').textContent = post.author;
  document.getElementById('dialog-body').textContent = post.content;
  document.getElementById('dialog-topic').textContent = post.topic;
  document.getElementById('dialog-meta').textContent = `${new Date(post.publishedAt).toLocaleDateString()} · ${post.likes} likes`;

  dialog.showModal();
});

document.getElementById('dialog-close-btn').addEventListener('click', () => dialog.close());


// TODO sesión 6: estadísticas con reduce sobre las publicaciones cargadas.
function actualizarEstadisticas(publicacionesVisibles) {
  const contenedorStats = document.getElementById('stats');
  if (!contenedorStats) return;

  const estadisticas = calcularEstadisticas(publicacionesVisibles);

  const resumen = document.createElement('p');
  resumen.textContent = `Publicaciones: ${publicacionesVisibles.length} · Likes totales: ${estadisticas.totalLikes} · Media: ${estadisticas.mediaLikes.toFixed(1)}`;

  const listaTemas = document.createElement('ul');
  const temas = Object.entries(estadisticas.porTematica);

  if (temas.length === 0) {
    const li = document.createElement('li');
    li.textContent = 'Sin publicaciones';
    listaTemas.append(li);
  } else {
    temas.forEach(([tema, cantidad]) => {
      const li = document.createElement('li');
      li.textContent = `${tema}: ${cantidad}`;
      listaTemas.append(li);
    });
  }

  contenedorStats.replaceChildren(resumen, listaTemas);
}

// TODO sesión 9: autenticación (registro/login/logout), restaurar likes (GET /users/me/likes) y crear publicaciones (POST /posts).
const state = {
  likedPosts: new Set(),
  usuario: null,
  intereses: leerInteresesLocales(),
  temasDisponibles: []
};

const loginForm = document.getElementById('login-form');
const logoutBtn = document.getElementById('logout-button');
const profileDiv = document.getElementById('profile');
const createPostForm = document.getElementById('create-post-form');
const createPostStatus = document.getElementById('create-post-status');

// Función rápida para repintar las tarjetas ya cargadas con los likes actualizados
function repintarTarjetasActuales() {
  const tarjetas = prepararTarjetas(publicaciones, post => ({
    id: post.id,
    autor: post.author,
    contenido: post.content,
    metadatos: `Tema: ${post.topic} · ${post.likes} likes`
  }));
  renderizarTarjetas(tarjetas, contenedorPosts);
}

// Punto 2: Login y restauración de likes
loginForm.addEventListener('submit', async e => {
  e.preventDefault();
  const formData = new FormData(loginForm);
  const email = formData.get('email');
  const password = formData.get('password');

  try {
    const user = await iniciarSesion(email, password);
    state.usuario = user;
    if (Array.isArray(user.interests) && user.interests.length > 0) {
      state.intereses = [...user.interests];
      guardarInteresesLocales(state.intereses);
    }

    logoutBtn.style.display = 'inline-block';
    renderizarSelectorIntereses();

    // Restaurar likes del usuario mediante el repositorio
    const respuestaLikes = await repositorio.obtenerMisLikes();
    state.likedPosts = new Set(respuestaLikes.postIds);
    repintarTarjetasActuales();

    if (selectOrden.value === 'for-you') {
      await activarModoParaTi();
    }
  } catch (err) {
    profileDiv.textContent = `Error al iniciar sesión: ${err.message}`;
  }
});

// Cerrar sesión
logoutBtn.addEventListener('click', () => {
  cerrarSesion();
  state.usuario = null;
  state.likedPosts.clear();
  logoutBtn.style.display = 'none';
  renderizarSelectorIntereses();
  repintarTarjetasActuales();
});

// Punto 3: Formulario de crear publicación (#create-post-form)
createPostForm.addEventListener('submit', async e => {
  e.preventDefault();

  const content = document.getElementById('new-post-content').value;
  const topic = document.getElementById('new-post-topic').value;
  const listaTemas = Array.from(document.getElementById('new-post-topic').options)
    .map(opt => opt.value)
    .filter(Boolean);

  try {
    Publicacion.validarParaEnvio({ content, topic }, listaTemas);
    await repositorio.publicar({ content, topic });

    createPostForm.reset();
    createPostStatus.textContent = 'Publicación creada correctamente.';

    // Recargar el feed en orden reciente desde offset = 0
    selectOrden.value = 'recent';
    cargarPagina(true);
  } catch (err) {
    createPostStatus.textContent = `Error: ${err.message}`;
  }
});

// TODO sesión 10: cálculo del feed personalizado «Para ti» en el cliente según intereses.
const contenedorRecomendaciones = document.getElementById('recommendations');

function renderizarSelectorIntereses() {
  if (state.temasDisponibles.length === 0) return;

  const saludo = document.createElement('p');
  saludo.textContent = state.usuario
    ? `Sesión iniciada como ${state.usuario.displayName || state.usuario.email}. Tus intereses:`
    : 'Intereses guardados localmente:';

  const grupoCheckboxes = document.createElement('div');
  grupoCheckboxes.style.display = 'flex';
  grupoCheckboxes.style.flexWrap = 'wrap';
  grupoCheckboxes.style.gap = '0.5rem';
  grupoCheckboxes.style.marginTop = '0.5rem';

  state.temasDisponibles.forEach(tema => {
    const label = document.createElement('label');
    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.value = tema;
    checkbox.checked = state.intereses.includes(tema);

    checkbox.addEventListener('change', () => {
      if (checkbox.checked) {
        state.intereses = [...state.intereses, tema];
      } else {
        state.intereses = state.intereses.filter(t => t !== tema);
      }
      guardarInteresesLocales(state.intereses);

      if (selectOrden.value === 'for-you') {
        activarModoParaTi();
      }
    });

    label.append(checkbox, ` ${tema}`);
    grupoCheckboxes.append(label);
  });

  profileDiv.replaceChildren(saludo, grupoCheckboxes);
}

async function activarModoParaTi() {
  contenedorEstado.textContent = 'Calculando feed personalizado…';

  const interesesActivos = state.intereses.length > 0
    ? state.intereses
    : (state.temasDisponibles.length > 0 ? [state.temasDisponibles[0]] : ['JavaScript']);

  try {
    const catalogo = await repositorio.catalogoCompleto();
    const ranking = ordenarParaTi(catalogo, interesesActivos);
    publicaciones = ranking;

    const tarjetas = prepararTarjetas(ranking, post => ({
      id: post.id,
      autor: post.author,
      contenido: post.content,
      metadatos: `Tema: ${post.topic} · ${post.likes} likes`
    }));

    const avisoModo = state.intereses.length > 0
      ? `Ordenado según tus intereses: ${interesesActivos.join(', ')}`
      : `Mostrando sugerencias por defecto (${interesesActivos.join(', ')}). Marca temas en tu perfil para personalizarlo.`;

    contenedorEstado.textContent = avisoModo;
    renderizarTarjetas(tarjetas, contenedorPosts);
    if (contenedorRecomendaciones) {
      renderizarTarjetas(tarjetas, contenedorRecomendaciones);
    }

    actualizarEstadisticas(ranking);
    if (btnMostrarMas) btnMostrarMas.style.display = 'none';
  } catch (err) {
    contenedorEstado.textContent = `Error al calcular Para ti: ${err.message}`;
  }
}

// TODO sesiones 11 y 12: separación en módulos/repositorio y pruebas finales.

//cositas que me faltan, hacer el local storage de usuario en general, paginacion, inicio de sesion y dividir en diferentes paginas