// TODO sesión 8: modelo Publicacion con validación de datos de la API y validación para nueva publicación (content 3-500 caracteres, topic válido).

export class Publicacion {
  constructor({ id, author, content, topic, likes, views, publishedAt } = {}) {
    const idValido =
      (typeof id === 'number' && !Number.isNaN(id) && id > 0) ||
      (typeof id === 'string' && id.trim() !== '');

    if (!idValido) {
      throw new Error('ID inválido');
    }
    if (typeof author !== 'string' || author.trim() === '') {
      throw new Error('Autor inválido');
    }
    if (typeof content !== 'string' || content.trim().length < 3 || content.trim().length > 500) {
      throw new Error('Contenido inválido: debe tener entre 3 y 500 caracteres');
    }
    if (typeof topic !== 'string' || topic.trim() === '') {
      throw new Error('Tema inválido');
    }
    if (typeof likes !== 'number' || likes < 0) {
      throw new Error('Likes inválidos');
    }
    if (typeof views !== 'number' || views < 0) {
      throw new Error('Vistas inválidas');
    }

    const fecha = new Date(publishedAt);
    if (!publishedAt || isNaN(fecha.getTime())) {
      throw new Error('Fecha de publicación inválida');
    }

    this.id = id;
    this.author = author.trim();
    this.content = content.trim();
    this.topic = topic.trim();
    this.likes = likes;
    this.views = views;
    this.publishedAt = fecha;
  }

  static validarParaEnvio({ content, topic } = {}, listaTemas = []) {
    if (typeof content !== 'string' || content.trim().length < 3 || content.trim().length > 500) {
      throw new Error('El contenido debe tener entre 3 y 500 caracteres');
    }

    if (typeof topic !== 'string' || topic.trim() === '') {
      throw new Error('Debes seleccionar una temática válida');
    }

    if (Array.isArray(listaTemas) && listaTemas.length > 0 && !listaTemas.includes(topic)) {
      throw new Error(`Temática no válida. Opciones: ${listaTemas.join(', ')}`);
    }

    return true;
  }
}