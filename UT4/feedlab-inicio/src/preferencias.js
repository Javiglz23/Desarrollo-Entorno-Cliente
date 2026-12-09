// TODO sesión 11: guardar y leer temas locales mediante JSON y localStorage.

const CLAVE_INTERESES = 'feedlab:intereses_locales';
const CLAVE_TEMA = 'feedlab:tema_visual';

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
    if (Array.isArray(datos) && datos.every(t => typeof t === 'string')) {
      return datos;
    }
    return [];
  } catch {
    return [];
  }
}

export function guardarTemaLocal(tema) {
  if (tema !== 'light' && tema !== 'dark') return;
  try {
    localStorage.setItem(CLAVE_TEMA, tema);
  } catch (error) {
    console.error('No se pudo guardar el tema en localStorage:', error);
  }
}

export function leerTemaLocal() {
  try {
    const tema = localStorage.getItem(CLAVE_TEMA);
    return tema === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}