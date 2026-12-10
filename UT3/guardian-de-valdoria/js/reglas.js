import { TOTAL_TURNOS, TURNOS_PULSO } from './estado.js';
import { obtenerEfectoOficio } from './datos.js';

const STATS = ['moral', 'seguridad', 'prosperidad'];

function limitar(valor) {
  return Math.max(0, Math.min(100, Math.round(valor)));
}

function aplicarEfecto(estado, efecto = {}) {
  for (const stat of STATS) {
    estado[stat] = limitar(estado[stat] + (efecto[stat] || 0));
  }
}

function comprobarColapso(estado) {
  const nombres = { moral: 'Moral', seguridad: 'Seguridad', prosperidad: 'Prosperidad' };
  const caidas = STATS.filter((stat) => estado[stat] <= 0).map((stat) => nombres[stat]);

  if (caidas.length > 0) {
    estado.terminada = true;
    estado.victoria = false;
    estado.motivoFin = `Valdoria ha colapsado al llegar a 0 en: ${caidas.join(', ')}.`;
    return true;
  }
  return false;
}

export function interrogar(estado) {
  if (!estado.terminada && !estado.pulsoActual) {
    estado.interrogado = true;
  }
}

export function decidir(estado, aceptar, reglasPulso) {
  if (estado.terminada || estado.pulsoActual) return;

  const visitante = estado.visitantes[estado.turno];
  if (!visitante) return;

  aplicarEfecto(estado, aceptar ? visitante.efectoEntrada : visitante.efectoRechazo);
  estado.turno++;
  estado.interrogado = false;

  if (aceptar) {
    estado.residentes.push({
      id: visitante.id,
      nombre: visitante.nombre,
      oficio: visitante.oficio,
      vivo: true,
      trabajado: false,
      turnoEntrada: estado.turno
    });
  }

  if (comprobarColapso(estado)) return;

  if (TURNOS_PULSO.includes(estado.turno)) {
    const base = { moral: -5, seguridad: -2, prosperidad: -10 };
    const detalle = {};

    for (const stat of STATS) {
      const previo = estado[stat];
      const trasBase = previo + base[stat];
      const extra = trasBase <= 30 ? -3 : 0;
      const final = limitar(trasBase + extra);

      estado[stat] = final;
      detalle[stat] = { previo, base: base[stat], extra, final };
    }

    estado.pulsoActual = {
      numero: TURNOS_PULSO.indexOf(estado.turno) + 1,
      turno: estado.turno,
      detalle,
      trabajadores: []
    };
    return;
  }

  if (estado.turno >= TOTAL_TURNOS) {
    estado.terminada = true;
    estado.victoria = true;
    estado.motivoFin = 'Has completado los 20 turnos manteniendo Valdoria en pie.';
  }
}

export function asignarTrabajo(estado, idResidente, reglasPulso) {
  const pulso = estado.pulsoActual;
  if (!pulso || pulso.trabajadores.length >= 2) return;

  const residente = estado.residentes.find((r) => r.id === idResidente);
  if (!residente || !residente.vivo || residente.trabajado) return;

  const efecto = obtenerEfectoOficio(reglasPulso, residente.oficio);
  aplicarEfecto(estado, efecto);
  residente.trabajado = true;

  pulso.trabajadores.push({
    nombre: residente.nombre,
    oficio: residente.oficio,
    efecto
  });
}

export function cerrarPulso(estado) {
  if (!estado.pulsoActual) return;

  const turnoCerrado = estado.pulsoActual.turno;
  estado.pulsoActual = null;

  if (comprobarColapso(estado)) return;

  if (turnoCerrado >= TOTAL_TURNOS) {
    estado.terminada = true;
    estado.victoria = true;
    estado.motivoFin = 'Has superado los 20 turnos y los 5 pulsos de Valdoria.';
  }
}