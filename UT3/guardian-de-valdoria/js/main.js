import { cargarCatalogo, elegirVisitantes } from './datos.js';
import { crearEstado } from './estado.js';
import { interrogar, decidir, asignarTrabajo, cerrarPulso } from './reglas.js';
import { guardarPartida, cargarPartida, borrarPartida } from './almacenamiento.js';
import { renderizar, mostrarAviso } from './presentacion.js';

let datosCatalogo = null;
let estado = null;

function actualizar() {
  guardarPartida(estado);
  renderizar(estado, datosCatalogo.pulso, (idResidente) => {
    asignarTrabajo(estado, idResidente, datosCatalogo.pulso);
    actualizar();
  });
}

function empezarNuevaGuardia(pedirConfirmacion = true) {
  if (pedirConfirmacion && !estado.terminada && estado.turno > 0) {
    if (!confirm('¿Empezar una guardia nueva? Se perderá la actual.')) return;
  }
  borrarPartida();
  estado = crearEstado(elegirVisitantes(datosCatalogo.catalogoVisitantes));
  actualizar();
}

async function iniciar() {
  try {
    datosCatalogo = await cargarCatalogo();
    estado = cargarPartida() || crearEstado(elegirVisitantes(datosCatalogo.catalogoVisitantes));

    document.querySelector('#btn-interrogar').addEventListener('click', () => {
      interrogar(estado);
      actualizar();
    });

    document.querySelector('#btn-aceptar').addEventListener('click', () => {
      decidir(estado, true, datosCatalogo.pulso);
      actualizar();
    });

    document.querySelector('#btn-rechazar').addEventListener('click', () => {
      decidir(estado, false, datosCatalogo.pulso);
      actualizar();
    });

    document.querySelector('#btn-continuar-pulso').addEventListener('click', () => {
      cerrarPulso(estado);
      actualizar();
    });

    document.querySelector('#btn-nueva-guardia').addEventListener('click', () => empezarNuevaGuardia(true));
    document.querySelector('#btn-reiniciar-final').addEventListener('click', () => empezarNuevaGuardia(false));

    actualizar();
  } catch (error) {
    console.error(error);
    mostrarAviso('Error al cargar el catálogo. Abre el proyecto desde un servidor local.', true);
  }
}

iniciar();

//esta todo hecho como he aprendido a hacer lo del feedlab