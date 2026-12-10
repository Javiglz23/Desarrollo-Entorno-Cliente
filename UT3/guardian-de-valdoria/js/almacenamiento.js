const CLAVE = 'valdoria:save:v2';

export function guardarPartida(estado) {
  localStorage.setItem(CLAVE, JSON.stringify(estado));
}

export function cargarPartida() {
  try {
    const guardado = localStorage.getItem(CLAVE);
    if (!guardado) return null;

    const estado = JSON.parse(guardado);
    if (typeof estado?.turno !== 'number' || !Array.isArray(estado?.visitantes)) {
      return null;
    }

    return estado;
  } catch {
    return null;
  }
}

export function borrarPartida() {
  localStorage.removeItem(CLAVE);
}