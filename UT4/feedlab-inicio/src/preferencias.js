// TODO sesión 11: guardar y leer temas locales mediante JSON y localStorage.

const CLAVE_INTERESES = 'feedlab:intereses_locales';

export function guardarInteresesLocales(intereses) {
  try {
    localStorage.setItem(CLAVE_INTERESES, JSON.stringify(intereses));
  } catch (error) {
    console.error('No se pudo guardar en localStorage:', error);
  }
}

export function leerInteresesLocales() {
  try {
    const texto = localStorage.getItem(CLAVE_INTERESES);
    if (!texto) return [];

    const datos = JSON.parse(texto);
    // Validación defensiva: verificar que es un array de cadenas
    if (Array.isArray(datos) && datos.every(t => typeof t === 'string')) {
      return datos;
    }
    return [];
  } catch {
    // Si el JSON en el almacenamiento está corrupto, devolvemos una lista segura
    return [];
  }
}
