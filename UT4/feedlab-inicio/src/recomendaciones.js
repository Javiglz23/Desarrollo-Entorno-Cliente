export function puntuarPublicacion(publicacion, intereses = [], contexto = {}) {
  if (!publicacion || typeof publicacion !== 'object') {
    throw new TypeError('La publicación debe ser un objeto válido');
  }
  if (!Array.isArray(intereses)) {
    throw new TypeError('Los intereses deben ser un array');
  }

  const {
    afinidadLikes = {},
    likedPostIds = new Set(),
    usuarioActual = null,
    ahora = Date.now()
  } = contexto;

  const coincideTema = intereses.includes(publicacion.topic);
  const puntosTema = coincideTema ? 25 : 0;

  const likesEnEsteTema = Number(afinidadLikes[publicacion.topic]) || 0;
  const puntosAfinidad = Math.min(likesEnEsteTema * 8, 24);

  const likes = Number(publicacion.likes) || 0;
  const views = Number(publicacion.views) || 0;
  const puntosEngagement = likes * 1.5 + views * 0.05;

  let puntosFrescura = 0;
  if (publicacion.publishedAt) {
    const fechaMs = new Date(publicacion.publishedAt).getTime();
    if (!Number.isNaN(fechaMs)) {
      const horasAntiguedad = Math.max(0, (ahora - fechaMs) / (1000 * 60 * 60));
      puntosFrescura = Math.max(0, 12 - horasAntiguedad * 0.15);
    }
  }

  let ajusteNovedad = 0;
  if (likedPostIds instanceof Set && likedPostIds.has(publicacion.id)) {
    ajusteNovedad -= 6;
  }
  if (usuarioActual && publicacion.author === usuarioActual) {
    ajusteNovedad -= 4;
  }

  return puntosTema + puntosAfinidad + puntosEngagement + puntosFrescura + ajusteNovedad;
}

//sacada de metodo de la ia, y queda genial añadido, q la sesion se quedaba corta

export function explicarRecomendacion(publicacion, intereses = [], contexto = {}) {
  const { afinidadLikes = {}, likedPostIds = new Set() } = contexto;

  if (intereses.includes(publicacion.topic)) {
    return `✨ Porque sigues ${publicacion.topic}`;
  }
  if ((Number(afinidadLikes[publicacion.topic]) || 0) > 0) {
    return `💡 Similar a tus likes en ${publicacion.topic}`;
  }
  if (likedPostIds instanceof Set && likedPostIds.has(publicacion.id)) {
    return '❤️ Te gustó esta publicación';
  }
  if ((Number(publicacion.likes) || 0) >= 10) {
    return '🔥 Popular en la comunidad';
  }
  return '🆕 Reciente para descubrir';
}

export function crearPuntuador(intereses = [], contexto = {}) {
  if (!Array.isArray(intereses)) {
    throw new TypeError('Los intereses deben ser un array');
  }

  return (publicacion) => puntuarPublicacion(publicacion, intereses, contexto);
}

export function ordenarParaTi(lista, intereses, contexto = {}) {
  if (!Array.isArray(lista) || !Array.isArray(intereses)) {
    throw new Error('Datos inválidos');
  }

  const puntuar = crearPuntuador(intereses, contexto);

  return lista.slice().sort((a, b) => {
    const puntuacionA = puntuar(a);
    const puntuacionB = puntuar(b);

    if (puntuacionA !== puntuacionB) {
      return puntuacionB - puntuacionA;
    }

    return String(a.id).localeCompare(String(b.id));
  });
}