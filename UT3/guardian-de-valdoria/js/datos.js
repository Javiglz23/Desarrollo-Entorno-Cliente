export async function cargarCatalogo() {
  const respuesta = await fetch('./datos-valdoria.json');
  if (!respuesta.ok) {
    throw new Error('No se pudo cargar datos-valdoria.json');
  }
  return respuesta.json();
}

export function elegirVisitantes(catalogo, cantidad = 20) {
  return [...catalogo]
    .sort(() => Math.random() - 0.5)
    .slice(0, cantidad);
}

export function obtenerEfectoOficio(reglasPulso, oficio) {
  return reglasPulso?.trabajo?.efectosPorOficio?.[oficio] || {};
}