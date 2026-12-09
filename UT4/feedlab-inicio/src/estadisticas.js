// TODO sesión 6: estadísticas con reduce sobre las publicaciones cargadas.
export function calcularEstadisticas(publicaciones = []) {
  if (!Array.isArray(publicaciones) || publicaciones.length === 0) {
    return {
      totalPublicaciones: 0,
      totalLikes: 0,
      mediaLikes: 0,
      totalViews: 0,
      totalTematicas: 0,
      porTematica: {}
    };
  }

  const resumen = publicaciones.reduce(
    (acc, post) => {
      const likes = Number(post.likes) || 0;
      const views = Number(post.views) || 0;
      const tema = post.topic || 'General';

      acc.totalLikes += likes;
      acc.totalViews += views;
      acc.porTematica[tema] = (acc.porTematica[tema] || 0) + 1;
      return acc;
    },
    { totalLikes: 0, totalViews: 0, porTematica: {} }
  );

  const totalPublicaciones = publicaciones.length;
  const mediaLikes = resumen.totalLikes / totalPublicaciones;
  const totalTematicas = Object.keys(resumen.porTematica).length;

  return {
    totalPublicaciones,
    totalLikes: resumen.totalLikes,
    mediaLikes,
    totalViews: resumen.totalViews,
    totalTematicas,
    porTematica: resumen.porTematica
  };
}