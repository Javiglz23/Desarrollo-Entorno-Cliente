export const TOTAL_TURNOS = 20;
export const TURNOS_PULSO = [4, 8, 12, 16, 20];

export function crearEstado(visitantes) {
  return {
    moral: 60,
    seguridad: 60,
    prosperidad: 40,
    visitantes,
    turno: 0,
    interrogado: false,
    residentes: [],
    pulsoActual: null,
    terminada: false,
    victoria: false,
    motivoFin: ''
  };
} 