# El Guardián de Valdoria — Práctica UT3

Aplicación web desarrollada en HTML, CSS y JavaScript sin frameworks. El jugador controla la puerta de la villa de Valdoria durante 20 turnos, decidiendo qué visitantes entran y gestionando el mantenimiento y trabajo de los residentes cada 4 turnos.

## Cómo ejecutar el proyecto

Como el juego carga `datos-valdoria.json` mediante `fetch()` y usa módulos ES (`type="module"`), hay que abrirlo desde un servidor local (no funciona abriendo `index.html` con doble clic / `file://`).

1. Asegúrate de tener `datos-valdoria.json` y la carpeta `caras/` en la raíz del proyecto junto a `index.html`.
2. Arranca un servidor estático en la carpeta del proyecto:
   - Con **Live Server** en VS Code: clic derecho en `index.html` -> *Open with Live Server*.
   - Con **Python**: `python3 -m http.server 5500`
   - Con **Node**: `npx serve .`
3. Entra en `http://localhost:5500`.

## Organización del código

- `index.html` y `css/styles.css`: estructura semántica y diseño responsive (móvil y escritorio).
- `js/datos.js`: carga del JSON con `fetch`, selección de 20 perfiles aleatorios sin repetir y consulta de efectos por oficio.
- `js/estado.js`: creación del estado inicial (`moral: 60`, `seguridad: 60`, `prosperidad: 40`) y constantes de turnos.
- `js/reglas.js`: lógica de interrogatorio, decisiones (`Dejar pasar` / `Rechazar`), límites `0–100`, pulsos cada 4 turnos, asignación de trabajo y fin de partida.
- `js/almacenamiento.js`: guardado y lectura automática en `localStorage` con la clave `valdoria:save:v2`.
- `js/presentacion.js`: actualización del DOM usando `createElement`, `replaceChildren` y `textContent`.
- `js/main.js`: inicialización de la app y eventos de los botones.

## Comprobaciones manuales

| # | Prueba | Resultado esperado | Estado |
| - | ------ | ------------------ | ------ |
| 1 | Iniciar guardia nueva | Carga 20 perfiles distintos, muestra el primero y deja 19 por visitar. Estadísticas en 60, 60 y 40. | OK |
| 2 | Pulsar *Interrogar* | Muestra `pistaInterrogatorio`, desactiva el botón para ese visitante y no gasta turno. | OK |
| 3 | Pulsar *Dejar pasar* | Aplica `efectoEntrada` (acotado entre 0 y 100), añade al visitante a la villa y pasa al siguiente. | OK |
| 4 | Pulsar *Rechazar* | Aplica `efectoRechazo` (acotado entre 0 y 100), no añade al visitante a la villa y pasa al siguiente. | OK |
| 5 | Llegar a los turnos 4, 8, 12, 16 y 20 | Abre el resumen del pulso y aplica el mantenimiento (-5 moral, -2 seguridad, -10 prosperidad y -3 extra si baja a 30 o menos). | OK |
| 6 | Asignar trabajo en un pulso | Permite elegir hasta 2 residentes vivos por pulso (máximo 1 vez en toda la guardia) sumando los efectos de su oficio. | OK |
| 7 | Recargar página (`F5`) | Recupera la partida exacta desde `valdoria:save:v2`; si estaba en un pulso, no vuelve a restar el mantenimiento. | OK |
| 8 | Fin de partida y responsive | Termina al llegar una estadística a 0 o tras el turno 20, permite empezar guardia nueva y se adapta bien a móvil y escritorio. | OK |

## Capturas

- **Decisión en la puerta:** `./capturas/01-decision-visitante.png`
- **Resultado final de la guardia:** `./capturas/02-resultado-final.png`