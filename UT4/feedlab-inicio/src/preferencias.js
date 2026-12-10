// TODO sesión 11: guardar y leer temas locales mediante JSON y localStorage.

const CLAVE_TEMA = 'feedlab:tema_visual';

try {
  localStorage.removeItem('feedlab:intereses_locales');
} catch {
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