export function puntuarPublicacion(publicacion, intereses = []) {
  if (!publicacion || typeof publicacion !== 'object') {
    throw new TypeError('La publicación debe ser un objeto válido');
  }
  if (!Array.isArray(intereses)) {
    throw new TypeError('Los intereses deben ser un array');
  }

  const coincideTema = intereses.includes(publicacion.topic);
  const puntosTema = coincideTema ? 10 : 0;
  const puntosLikes = Number(publicacion.likes) || 0;

  return puntosTema + puntosLikes;
}

export function crearPuntuador(intereses = []) {
  if (!Array.isArray(intereses)) {
    throw new TypeError('Los intereses deben ser un array');
  }

  return (publicacion) => puntuarPublicacion(publicacion, intereses);
}

export function ordenarParaTi(lista, intereses) {
  if (!Array.isArray(lista) || !Array.isArray(intereses)) {
    throw new Error('Datos inválidos');
  }

  const puntuar = crearPuntuador(intereses);

  return lista.slice().sort((a, b) => {
    const puntuacionA = puntuar(a);
    const puntuacionB = puntuar(b);

    if (puntuacionA !== puntuacionB) {
      return puntuacionB - puntuacionA;
    }

    return String(a.id).localeCompare(String(b.id));
  });
}