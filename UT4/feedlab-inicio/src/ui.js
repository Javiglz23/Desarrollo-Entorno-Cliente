import { guardarTemaLocal, leerTemaLocal } from './preferencias.js';
import { calcularEstadisticas } from './estadisticas.js';

//archivo creado para quitarle logica al main.js y separar vista y controlador, este solo recibe datos y los pinta

export function obtenerIniciales(nombre) {
  if (!nombre) return '?';
  return nombre
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map(p => p[0].toUpperCase())
    .join('');
}

export function inicializarTema(btnTema) {
  let temaActual = leerTemaLocal();

  function aplicar(tema) {
    temaActual = tema === 'dark' ? 'dark' : 'light';
    document.documentElement.dataset.theme = temaActual;
    if (btnTema) {
      btnTema.textContent = temaActual === 'dark' ? '☀️ Claro' : '🌙 Oscuro';
    }
  }

  aplicar(temaActual);

  btnTema?.addEventListener('click', () => {
    const nuevoTema = temaActual === 'dark' ? 'light' : 'dark';
    aplicar(nuevoTema);
    guardarTemaLocal(nuevoTema);
  });
}

export function renderizarTarjetas(tarjetasPreparadas, contenedor, likedPosts) {
  if (!contenedor) return;

  if (tarjetasPreparadas.length === 0) {
    const vacio = document.createElement('p');
    vacio.className = 'muted-text';
    vacio.textContent = 'No hay publicaciones que coincidan con este criterio.';
    contenedor.replaceChildren(vacio);
    return;
  }

  const nodos = tarjetasPreparadas.map(tarjeta => {
    const articulo = document.createElement('article');
    articulo.className = 'post-card';
    articulo.dataset.id = tarjeta.id;

    if (tarjeta.motivoRecomendacion) {
      const etiquetaMotivo = document.createElement('span');
      etiquetaMotivo.className = 'recommend-reason';
      etiquetaMotivo.textContent = tarjeta.motivoRecomendacion;
      articulo.append(etiquetaMotivo);
    }

    const cabecera = document.createElement('div');
    cabecera.className = 'post-header';

    const infoAutor = document.createElement('div');
    infoAutor.className = 'author-info';

    const avatar = document.createElement('span');
    avatar.className = 'avatar';
    avatar.textContent = obtenerIniciales(tarjeta.autor);

    const datosTexto = document.createElement('div');
    const autor = document.createElement('span');
    autor.className = 'author-name';
    autor.textContent = tarjeta.autor;

    const fecha = document.createElement('span');
    fecha.className = 'post-date';
    fecha.textContent = tarjeta.fecha || '';

    datosTexto.append(autor, fecha);
    infoAutor.append(avatar, datosTexto);

    const badge = document.createElement('span');
    badge.className = 'badge';
    badge.textContent = tarjeta.tema || 'General';

    cabecera.append(infoAutor, badge);

    const contenido = document.createElement('p');
    contenido.className = 'post-body';
    contenido.textContent = tarjeta.contenido;

    const pie = document.createElement('footer');
    pie.className = 'post-footer';

    const tieneLike = likedPosts.has(String(tarjeta.id));
    const botonLike = document.createElement('button');
    botonLike.type = 'button';
    botonLike.className = `like-button${tieneLike ? ' liked' : ''}`;
    botonLike.dataset.id = tarjeta.id;
    botonLike.textContent = `${tieneLike ? '❤️' : '🤍'} ${tarjeta.likes ?? 0}`;

    const verDetalle = document.createElement('span');
    verDetalle.textContent = 'Ver detalle →';

    pie.append(botonLike, verDetalle);
    articulo.append(cabecera, contenido, pie);
    return articulo;
  });

  contenedor.replaceChildren(...nodos);
}

export function renderizarEstadisticas(publicacionesVisibles, totalServidor, onAbrirDetalle) {
  const contenedorStats = document.getElementById('stats');
  if (!contenedorStats) return;

  const stats = calcularEstadisticas(publicacionesVisibles);

  const kpis = [
    { etiqueta: 'Publicaciones cargadas', valor: stats.totalPublicaciones },
    { etiqueta: 'Total en servidor', valor: totalServidor || stats.totalPublicaciones },
    { etiqueta: 'Likes cargados', valor: stats.totalLikes },
    { etiqueta: 'Media de likes', valor: stats.mediaLikes.toFixed(1) },
    { etiqueta: 'Visualizaciones', valor: stats.totalViews },
    { etiqueta: 'Temáticas', valor: stats.totalTematicas }
  ];

  const gridKpi = document.createElement('div');
  gridKpi.className = 'stats-kpi-grid';

  kpis.forEach(({ etiqueta, valor }) => {
    const tarjeta = document.createElement('div');
    tarjeta.className = 'kpi-card';

    const label = document.createElement('span');
    label.className = 'kpi-label';
    label.textContent = etiqueta;

    const numero = document.createElement('strong');
    numero.className = 'kpi-value';
    numero.textContent = valor;

    tarjeta.append(label, numero);
    gridKpi.append(tarjeta);
  });

  const bloqueTemas = document.createElement('div');
  bloqueTemas.className = 'stats-subcard';

  const cabeceraTemas = document.createElement('div');
  cabeceraTemas.className = 'stats-subhead';
  cabeceraTemas.innerHTML = '<h3>Publicaciones por temática</h3><span>Distribución visible</span>';
  bloqueTemas.append(cabeceraTemas);

  const temasOrdenados = Object.entries(stats.porTematica).sort((a, b) => b[1] - a[1]);

  if (temasOrdenados.length === 0) {
    const vacio = document.createElement('p');
    vacio.className = 'muted-text';
    vacio.textContent = 'Sin datos disponibles';
    bloqueTemas.append(vacio);
  } else {
    const maximo = Math.max(...temasOrdenados.map(([, cantidad]) => cantidad), 1);

    temasOrdenados.forEach(([tema, cantidad]) => {
      const fila = document.createElement('div');
      fila.className = 'topic-bar-row';

      const nombre = document.createElement('span');
      nombre.className = 'topic-bar-name';
      nombre.textContent = tema;

      const pista = document.createElement('div');
      pista.className = 'topic-bar-track';

      const relleno = document.createElement('div');
      relleno.className = 'topic-bar-fill';
      relleno.style.width = `${Math.round((cantidad / maximo) * 100)}%`;
      pista.append(relleno);

      const cuenta = document.createElement('span');
      cuenta.className = 'topic-bar-count';
      cuenta.textContent = cantidad;

      fila.append(nombre, pista, cuenta);
      bloqueTemas.append(fila);
    });
  }

  const bloquePopulares = document.createElement('div');
  bloquePopulares.className = 'stats-subcard';

  const cabeceraPopulares = document.createElement('div');
  cabeceraPopulares.className = 'stats-subhead';
  cabeceraPopulares.innerHTML = '<h3>Más populares</h3><span>Según likes acumulados</span>';
  bloquePopulares.append(cabeceraPopulares);

  const top5 = [...publicacionesVisibles]
    .sort((a, b) => (Number(b.likes) || 0) - (Number(a.likes) || 0))
    .slice(0, 5);

  if (top5.length === 0) {
    const vacio = document.createElement('p');
    vacio.className = 'muted-text';
    vacio.textContent = 'No hay publicaciones para clasificar';
    bloquePopulares.append(vacio);
  } else {
    top5.forEach((post, indice) => {
      const fila = document.createElement('button');
      fila.type = 'button';
      fila.className = 'popular-row';
      fila.addEventListener('click', () => onAbrirDetalle(post.id));

      const posicion = document.createElement('span');
      posicion.className = 'popular-rank';
      posicion.textContent = String(indice + 1).padStart(2, '0');

      const texto = document.createElement('span');
      texto.className = 'popular-text';
      texto.textContent = post.content;

      const likes = document.createElement('span');
      likes.className = 'popular-likes';
      likes.textContent = `♥ ${post.likes}`;

      fila.append(posicion, texto, likes);
      bloquePopulares.append(fila);
    });
  }

  contenedorStats.replaceChildren(gridKpi, bloqueTemas, bloquePopulares);
}

export function renderizarBarraUsuario({ navUserPill, logoutBtn, authFormsWrapper, loginForm, usuario, tokenActivo }) {
  if (!navUserPill) return;

  if (usuario && tokenActivo) {
    const nombre = usuario.displayName || usuario.email;
    navUserPill.style.display = 'inline-flex';
    navUserPill.innerHTML = `<span class="avatar avatar-sm">${obtenerIniciales(nombre)}</span><span>${nombre}</span>`;
    if (logoutBtn) logoutBtn.style.display = 'inline-flex';
    if (authFormsWrapper) authFormsWrapper.style.display = 'none';
  } else if (usuario) {
    const nombre = usuario.displayName || usuario.email;
    navUserPill.style.display = 'inline-flex';
    navUserPill.innerHTML = `<span>🔑 Reconectar (${nombre})</span>`;
    if (logoutBtn) logoutBtn.style.display = 'inline-flex';
    if (authFormsWrapper) authFormsWrapper.style.display = 'grid';
    if (loginForm?.elements?.email && !loginForm.elements.email.value) {
      loginForm.elements.email.value = usuario.email;
    }
  } else {
    navUserPill.style.display = 'none';
    if (logoutBtn) logoutBtn.style.display = 'none';
    if (authFormsWrapper) authFormsWrapper.style.display = 'grid';
  }
}

export function renderizarChips(contenedorDestino, temasDisponibles, intereses, onToggleTema, puedeEditar = true) {
  if (!contenedorDestino) return;

  if (!puedeEditar) {
    const aviso = document.createElement('p');
    aviso.className = 'muted-text';
    aviso.textContent = 'Inicia sesión en Cuenta para elegir y guardar tus temáticas favoritas.';
    contenedorDestino.replaceChildren(aviso);
    return;
  }

  if (temasDisponibles.length === 0) return;

  const grupoChips = document.createElement('div');
  grupoChips.className = 'chips-container';

  temasDisponibles.forEach(tema => {
    const activo = intereses.includes(tema);
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = `interest-chip${activo ? ' selected' : ''}`;
    chip.textContent = `${activo ? '✓ ' : '+ '}${tema}`;
    chip.addEventListener('click', () => onToggleTema(tema));
    grupoChips.append(chip);
  });

  contenedorDestino.replaceChildren(grupoChips);
}

export function renderizarPerfil({ profileDiv, usuario, tokenActivo, temasDisponibles, intereses, onToggleTema }) {
  if (!profileDiv) return;

  if (usuario && tokenActivo) {
    const nombre = usuario.displayName || usuario.email;
    const card = document.createElement('div');
    card.className = 'profile-card';

    const top = document.createElement('div');
    top.className = 'profile-top';
    top.innerHTML = `
      <span class="avatar">${obtenerIniciales(nombre)}</span>
      <div>
        <div class="author-name">${nombre}</div>
        <span class="post-date">${usuario.email}</span>
      </div>
    `;
    card.append(top);

    const tituloIntereses = document.createElement('p');
    tituloIntereses.className = 'muted-text';
    tituloIntereses.textContent = 'Tus temáticas favoritas (guardadas por usuario):';
    card.append(tituloIntereses);

    const zonaChips = document.createElement('div');
    renderizarChips(zonaChips, temasDisponibles, intereses, onToggleTema, true);
    card.append(zonaChips);

    profileDiv.replaceChildren(card);
  } else if (usuario) {
    const nombre = usuario.displayName || usuario.email;
    const card = document.createElement('div');
    card.className = 'profile-card';

    const top = document.createElement('div');
    top.className = 'profile-top';
    top.innerHTML = `
      <span class="avatar">${obtenerIniciales(nombre)}</span>
      <div>
        <div class="author-name">${nombre}</div>
        <span class="post-date">${usuario.email}</span>
      </div>
    `;
    card.append(top);

    const aviso = document.createElement('p');
    aviso.className = 'profile-warning';
    aviso.textContent = 'Tu sesión temporal caducó. Introduce tu contraseña abajo para reactivar tus likes, gustos y publicaciones.';
    card.append(aviso);

    profileDiv.replaceChildren(card);
  } else {
    const textoAnonimo = document.createElement('p');
    textoAnonimo.className = 'muted-text';
    textoAnonimo.textContent = 'Inicia sesión o crea una cuenta para publicar, dar me gusta y guardar tus temáticas favoritas.';
    profileDiv.replaceChildren(textoAnonimo);
  }
}

export function mostrarModalDetalle(dialog, post) {
  document.getElementById('dialog-author').textContent = post.author;
  document.getElementById('dialog-body').textContent = post.content;
  document.getElementById('dialog-topic').textContent = post.topic;
  document.getElementById('dialog-meta').textContent = `${new Date(post.publishedAt).toLocaleDateString()} · ${post.likes} likes · ${post.views ?? 0} vistas`;
  dialog.showModal();
}