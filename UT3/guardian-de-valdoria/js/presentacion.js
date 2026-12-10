import { TOTAL_TURNOS, TURNOS_PULSO } from './estado.js';
import { obtenerEfectoOficio } from './datos.js';

export function mostrarAviso(texto = '', esError = false) {
  const aviso = document.querySelector('#mensaje-sistema');
  aviso.textContent = texto;
  aviso.classList.toggle('mensaje-sistema--error', esError);
  aviso.hidden = !texto;
}

function textoEfecto(efecto) {
  const partes = [];
  if (efecto.moral) partes.push(`Moral ${efecto.moral > 0 ? '+' : ''}${efecto.moral}`);
  if (efecto.seguridad) partes.push(`Seguridad ${efecto.seguridad > 0 ? '+' : ''}${efecto.seguridad}`);
  if (efecto.prosperidad) partes.push(`Prosperidad ${efecto.prosperidad > 0 ? '+' : ''}${efecto.prosperidad}`);
  return partes.length ? partes.join(' · ') : 'Sin cambios';
}

export function renderizar(estado, reglasPulso, onTrabajar) {
  // 1. Estadísticas y progreso
  for (const stat of ['moral', 'seguridad', 'prosperidad']) {
    const valor = estado[stat];
    document.querySelector(`#valor-${stat}`).textContent = valor;
    document.querySelector(`#barra-${stat}`).style.width = `${valor}%`;
    document.querySelector(`#barra-${stat}-wrap`).setAttribute('aria-valuenow', valor);
    document.querySelector(`#card-${stat}`).classList.toggle('stat-card--critica', valor <= 30);
  }

  const turnoVisual = Math.min(estado.turno + 1, TOTAL_TURNOS);
  document.querySelector('#indicador-progreso').textContent = estado.terminada
    ? `Guardia terminada (${estado.turno}/${TOTAL_TURNOS})`
    : `Visitante ${turnoVisual} de ${TOTAL_TURNOS}`;

  const restantes = Math.max(0, TOTAL_TURNOS - estado.turno - 1);
  document.querySelector('#texto-restantes').textContent = estado.terminada
    ? 'Guardia finalizada'
    : `${restantes} por visitar tras el actual`;

  const proximoPulso = TURNOS_PULSO.find((t) => t > estado.turno);
  document.querySelector('#texto-proximo-pulso').textContent = proximoPulso
    ? `Próximo pulso: al cerrar el turno ${proximoPulso}`
    : 'Último tramo de la guardia';

  // 2. Lista de residentes
  const lista = document.querySelector('#lista-residentes');
  lista.replaceChildren();
  document.querySelector('#contador-residentes').textContent = `${estado.residentes.length} residentes`;

  if (estado.residentes.length === 0) {
    const li = document.createElement('li');
    li.className = 'residente-item';
    li.textContent = 'Aún no hay residentes en la villa.';
    lista.append(li);
  } else {
    for (const r of estado.residentes) {
      const li = document.createElement('li');
      li.className = 'residente-item';

      const info = document.createElement('div');
      info.className = 'residente-item__info';
      const nombre = document.createElement('strong');
      nombre.textContent = r.nombre;
      const oficio = document.createElement('span');
      oficio.className = 'residente-item__oficio';
      oficio.textContent = `${r.oficio} · Turno ${r.turnoEntrada}`;
      info.append(nombre, oficio);

      const tag = document.createElement('span');
      tag.className = 'residente-item__estado';
      tag.classList.toggle('residente-item__estado--trabajado', r.trabajado);
      tag.textContent = r.trabajado ? 'Ya trabajó' : 'Disponible';

      li.append(info, tag);
      lista.append(li);
    }
  }

  // 3. Visibilidad de paneles
  const zonaJuego = document.querySelector('#zona-juego');
  const panelPulso = document.querySelector('#panel-pulso');
  const panelFinal = document.querySelector('#panel-final');

  zonaJuego.hidden = estado.terminada || Boolean(estado.pulsoActual);
  panelPulso.hidden = estado.terminada || !estado.pulsoActual;
  panelFinal.hidden = !estado.terminada;

  if (estado.terminada) {
    renderizarFinal(estado);
  } else if (estado.pulsoActual) {
    renderizarPulso(estado, reglasPulso, onTrabajar);
  } else {
    renderizarFicha(estado);
  }
}

function renderizarFicha(estado) {
  const v = estado.visitantes[estado.turno];
  const ficha = document.querySelector('#ficha');
  ficha.replaceChildren();

  const img = document.createElement('img');
  img.className = 'ficha-visitante__retrato';
  img.src = `./caras/${v.retrato}`;
  img.alt = `Retrato de ${v.nombre}`;

  const cuerpo = document.createElement('div');
  cuerpo.className = 'ficha-visitante__cuerpo';

  const nombre = document.createElement('h2');
  nombre.textContent = v.nombre;

  const oficio = document.createElement('p');
  oficio.className = 'ficha-visitante__oficio';
  oficio.textContent = `${v.oficio} · ${v.procedencia}`;

  const historia = document.createElement('p');
  historia.className = 'ficha-visitante__historia';
  historia.textContent = v.historia;

  const pista1 = document.createElement('p');
  pista1.className = 'ficha-visitante__pista';
  pista1.textContent = `Pista inicial: ${v.pistaInicial}`;

  cuerpo.append(nombre, oficio, historia, pista1);

  if (estado.interrogado) {
    const pista2 = document.createElement('p');
    pista2.className = 'ficha-visitante__pista ficha-visitante__pista--segunda';
    pista2.textContent = `Interrogatorio: ${v.pistaInterrogatorio}`;
    cuerpo.append(pista2);
  }

  ficha.append(img, cuerpo);

  const btnInterrogar = document.querySelector('#btn-interrogar');
  btnInterrogar.disabled = estado.interrogado;
  btnInterrogar.textContent = estado.interrogado ? 'Ya interrogado' : 'Interrogar';
}

function renderizarPulso(estado, reglasPulso, onTrabajar) {
  const pulso = estado.pulsoActual;
  document.querySelector('#etiqueta-pulso').textContent = `Pulso ${pulso.numero} de 5 · Turno ${pulso.turno}`;
  document.querySelector('#titulo-pulso').textContent = `Resumen tras el turno ${pulso.turno}`;

  const contMant = document.querySelector('#detalle-mantenimiento');
  contMant.replaceChildren();

  const h3 = document.createElement('h3');
  h3.textContent = 'Mantenimiento aplicado';
  const ul = document.createElement('ul');
  ul.className = 'lista-mantenimiento';

  const etiquetas = { moral: 'Moral', seguridad: 'Seguridad', prosperidad: 'Prosperidad' };
  for (const [stat, titulo] of Object.entries(etiquetas)) {
    const d = pulso.detalle[stat];
    const li = document.createElement('li');
    li.className = 'item-mantenimiento';

    const strong = document.createElement('strong');
    strong.textContent = `${titulo}: ${d.previo} → ${d.final}`;

    const p = document.createElement('p');
    p.className = 'texto-tenue';
    p.style.margin = '0.25rem 0 0';
    p.textContent = `Base ${d.base}${d.extra ? ' (-3 extra por <= 30)' : ''}`;

    li.append(strong, p);
    ul.append(li);
  }
  contMant.append(h3, ul);

  // Trabajadores
  document.querySelector('#contador-trabajadores-pulso').textContent = `${pulso.trabajadores.length} / 2 asignados`;
  const grid = document.querySelector('#lista-trabajadores-disponibles');
  grid.replaceChildren();

  for (const t of pulso.trabajadores) {
    const card = document.createElement('article');
    card.className = 'tarjeta-trabajador';
    const nom = document.createElement('strong');
    nom.textContent = `${t.nombre} (${t.oficio})`;
    const ef = document.createElement('p');
    ef.className = 'tarjeta-trabajador__efecto';
    ef.textContent = `Aplicado: ${textoEfecto(t.efecto)}`;
    card.append(nom, ef);
    grid.append(card);
  }

  const disponibles = estado.residentes.filter((r) => r.vivo && !r.trabajado);
  if (disponibles.length === 0 && pulso.trabajadores.length === 0) {
    const p = document.createElement('p');
    p.className = 'texto-tenue';
    p.textContent = 'No hay residentes disponibles para trabajar.';
    grid.append(p);
    return;
  }

  for (const r of disponibles) {
    const card = document.createElement('article');
    card.className = 'tarjeta-trabajador';

    const nom = document.createElement('strong');
    nom.textContent = `${r.nombre} (${r.oficio})`;

    const ef = document.createElement('p');
    ef.className = 'tarjeta-trabajador__efecto';
    ef.textContent = `Efecto: ${textoEfecto(obtenerEfectoOficio(reglasPulso, r.oficio))}`;

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn btn--interrogar';
    btn.textContent = 'Asignar trabajo';
    btn.disabled = pulso.trabajadores.length >= 2;
    btn.addEventListener('click', () => onTrabajar(r.id));

    card.append(nom, ef, btn);
    grid.append(card);
  }
}

function renderizarFinal(estado) {
  document.querySelector('#etiqueta-final').textContent = estado.victoria ? 'Guardia superada' : 'Guardia fallida';
  document.querySelector('#titulo-final').textContent = estado.victoria ? 'Valdoria resiste' : 'Valdoria ha caído';
  document.querySelector('#descripcion-final').textContent = estado.motivoFin;

  const statsBox = document.querySelector('#resumen-final-stats');
  statsBox.replaceChildren();

  const datos = [
    ['Moral final', estado.moral],
    ['Seguridad final', estado.seguridad],
    ['Prosperidad final', estado.prosperidad],
    ['Turnos', `${estado.turno} / ${TOTAL_TURNOS}`]
  ];

  for (const [label, val] of datos) {
    const div = document.createElement('div');
    div.className = 'item-mantenimiento';
    const span = document.createElement('span');
    span.className = 'texto-tenue';
    span.textContent = label;
    const strong = document.createElement('strong');
    strong.style.display = 'block';
    strong.textContent = val;
    div.append(span, strong);
    statsBox.append(div);
  }

  const pobBox = document.querySelector('#resumen-final-poblacion');
  pobBox.replaceChildren();
  const h3 = document.createElement('h3');
  h3.textContent = `Residentes admitidos (${estado.residentes.length})`;
  const p = document.createElement('p');
  p.className = 'texto-tenue';
  p.textContent = estado.residentes.length
    ? estado.residentes.map((r) => `${r.nombre} (${r.oficio})`).join(', ')
    : 'Ningún visitante fue admitido.';
  pobBox.append(h3, p);
}