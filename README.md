# Desarrollo-Entorno-Cliente
Javier González Curiel

## UT1: Selección de arquitecturas y tecnologías

- [Auditoría Tecnológica](./UT1/ut1-auditoria-tecnologica.md)
- [Cliente - Servidor](./UT1/ut1-cliente-servidor.md)
- [Herramientas y Pruebas](./UT1/ut1-herramientas-y-pruebas.md)
- [Integración Web](./UT1/ut1-integracion-web.md)
- [Laboratorio DevTools](./UT1/ut1-laboratorio-devtools.md)
- [Lenguajes y Script](./UT1/ut1-lenguajes-y-script.md)

---

## UT2: Sintaxis JavaScript

- [Simulador Bunker (simulador.js)](./UT2/simulador.js)

### 📜 Reglas del Juego
- **Objetivo:** Sobrevivir durante **10 turnos** (10 días) manteniendo vivos a los supervivientes y la moral por encima de 0.
- **Derrota:** El juego termina si el agua, la comida, la energía o la moral llegan a 0, o si mueren todos los supervivientes.
- **Consumo diario:** Al final de cada turno, cada superviviente consume 1 de Agua, 2 de Comida y 1 de Energía.
- **Incidentes:** Al final del día, el nivel de amenaza determina qué ocurre:
  - `0 - 39`: Sin incidentes.
  - `40 - 69`: Alarma exterior (-5 moral).
  - `70 - 100`: Ataque zombi (-1 superviviente, -10 moral).

### 🛠️ Explicación de las Funciones Principales
- **`mostrarInformacion(estado)`**: Imprime por pantalla el estado actual del búnker, los turnos y los recursos.
- **`comprobarFinal(estado)`**: Verifica si se cumple alguna condición de victoria (llegar al turno 10) o de derrota.
- **`nivelAmenaza(estado)`**: Evalúa el nivel de amenaza actual y aplica las penalizaciones de moral o pérdida de supervivientes.
- **`sumarTurno(estado, accion)`**: Registra la acción en el historial, avanza el día, resta el consumo diario y comprueba el final.
- **Acciones (`explorar`, `reparar`, `cultivar`, `animar`, `racionar`)**: Modifican los recursos del estado en función del coste y beneficio de la acción elegida.
- **`menus()`**: Contiene el bucle principal `do...while` que solicita la acción al jugador utilizando la librería `readline-sync`.

### 🔄 Diagrama de Turno

```text
Inicio de Turno
      ↓
Mostrar Estado y Acciones Disponibles
      ↓
Pedir Acción al Jugador
      ↓
¿Hay suficientes recursos para pagarla? 
   ├─ NO -> Mostrar Error y repetir pregunta
   └─ SÍ -> Aplicar coste y beneficios de la acción
            ↓
    Aplicar eventos de Amenaza (Pérdida de moral/supervivientes)
            ↓
    Restar consumo diario de los supervivientes
            ↓
    Guardar la acción en el Historial
            ↓
¿Condición de Victoria o Derrota?
   ├─ SÍ -> Fin del Juego (Mostrar Resultado)
   └─ NO -> Avanzar al siguiente turno
```

---

## UT3: Objetos nativos, almacenamiento y DOM

- [Laboratorio Arcano](./UT3/)

### 🧪 Mecánica y Objetivo
- **Objetivo:** Combinar parejas de ingredientes base (`agua`, `fuego`, `aire`, `tierra`, `cristal`, `planta`) sin consumirlos hasta descubrir **Luz eterna** (`?reto=luz`) o **Antídoto** (`?reto=antidoto`) con el menor número de intentos.
- **Reglas:** El orden de los ingredientes no altera el resultado (`agua + fuego` equivale a `fuego + agua`). Cada combinación válida suma un intento, aunque no tenga receta o ya esté descubierta.

### 🛠️ Arquitectura y Funciones Clave
- **`clavePareja(a, b)`**: Normaliza el par de identificadores ordenándolos para evitar recetas duplicadas.
- **`combinar(estado, a, b)`**: Lógica pura desacoplada del DOM que consulta el recetario (`Map`), registra sustancias únicas (`Set`), registra la fecha ISO de victoria (`Date` / `Intl.DateTimeFormat`) y actualiza los intentos.
- **`validarProgreso(valor)`**: Valida tipos y coherencia de los datos recuperados de `localStorage` (`laboratorio:v1:progreso`) frente a JSON corrupto.
- **Recetario auxiliar**: Apertura en ventana emergente mediante `window.open` con respaldo automático integrado en la propia página si el navegador bloquea ventanas emergentes.

- [El Guardián de Valdoria](./UT3/guardian-de-valdoria/) · ([README y pruebas](./UT3/guardian-de-valdoria/README.md))

### 🛡️ Mecánica y Objetivo
- **Objetivo:** Vigilar las puertas de la villa durante **20 turnos** (20 visitantes únicos seleccionados de un catálogo de 45), manteniendo **Moral** (60), **Seguridad** (60) y **Prosperidad** (40) por encima de `0`.
- **Acciones por turno:** *Interrogar* (muestra `pistaInterrogatorio` una sola vez sin gastar turno), *Dejar pasar* (aplica `efectoEntrada` e incorpora al visitante como residente) y *Rechazar* (aplica `efectoRechazo` sin añadirlo a la villa).
- **Pulsos de vida (turnos 4, 8, 12, 16 y 20):** Aplica el mantenimiento periódico (`-5` moral, `-2` seguridad, `-10` prosperidad y `-3` adicional en valores `<= 30`) y permite asignar trabajo una vez por guardia a un máximo de 2 residentes vivos según `efectosPorOficio`.

### 🛠️ Organización Modular (`js/`)
- **`datos.js` y `estado.js`**: Carga asíncrona de `datos-valdoria.json` mediante `fetch`, selección aleatoria sin repetición de 20 perfiles e inicialización del estado de la guardia.
- **`reglas.js`**: Lógica de decisiones, acotación de estadísticas en `[0, 100]`, cálculo de pulsos, asignación de trabajo y comprobación de victoria o derrota.
- **`almacenamiento.js`**: Guardado y recuperación automática de la partida en `localStorage` bajo la clave `valdoria:save:v2`.
- **`presentacion.js` y `main.js`**: Renderizado seguro en el DOM (`createElement`, `replaceChildren` y `textContent`) y gestión de eventos de usuario.

---

## UT4: Desarrollo modular, eventos, formularios y API REST

- [FEEDLAB - Red Social SPA](./UT4/feedlab-inicio/)

### 🚀 Características Principales
- **Navegación SPA y tema visual:** Enrutado por hash (`#feed`, `#para-ti`, `#cuenta`) sin recargas, vista de detalle en modal nativo `<dialog>` y selector de modo claro/oscuro persistente.
- **Filtrado y paginación:** Búsqueda por texto y temática combinadas, ordenación por recientes/populares y paginación de 10 en 10 en todas las vistas.
- **Sesión y acciones sociales:** Registro e inicio de sesión con token temporal en `sessionStorage` (30 min), creación de publicaciones validadas (`3–500` caracteres) y «me gusta» optimistas sincronizados con la API.
- **Algoritmo «Para ti»:** Cálculo en cliente del ranking personalizado mediante `Map` y puntuación ponderada por intereses, afinidad de likes, popularidad y frescura.

### 🛠️ Organización Modular (`src/`)
- **`main.js` y `ui.js`**: Controlador de estado, eventos y paginación separado del renderizado de componentes en el DOM.
- **`api.js` y `repositorio.js`**: Cliente HTTP (`fetch`) con gestión de errores y fachada de acceso a datos.
- **`feed.js`, `recomendaciones.js`, `estadisticas.js` y `estado.js`**: Funciones puras sin mutación para filtros, ranking, métricas con `.reduce()` y actualizaciones de estado.
- **`auth.js`, `preferencias.js` y `modelos/Publicacion.js`**: Persistencia defensiva en `localStorage` y validación de contratos de entrada y salida.