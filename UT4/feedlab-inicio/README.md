# FEEDLAB

Aplicación web tipo red social desarrollada en JavaScript moderno, HTML5 y CSS3 para el módulo **Desarrollo Web en Entorno Cliente (DWEC · UT4)**. Permite explorar publicaciones conectadas a una API REST, filtrarlas y paginarlas, consultar estadísticas en tiempo real, gestionar sesiones de usuario, dar «me gusta» con respuesta instantánea, publicar contenido nuevo y calcular un feed personalizado (**«Para ti»**) en el navegador.

---

## Características principales

- **Navegación fluida por vistas (SPA):** Cambio instantáneo entre **Feed**, **Para ti** y **Tu cuenta** mediante rutas hash (`#feed`, `#para-ti`, `#cuenta`) sin recargar la página.

- **Exploración y filtrado combinado:** Búsqueda por palabra clave (`search`), filtrado por temática (`topic`) y ordenación por recientes, populares o relevancia personalizada.

- **Paginación por páginas:** Navegación de 10 en 10 (`limit = 10` y `offset`) con botones **«← Anterior»** y **«Siguiente →»** tanto en el **Feed** como en **«Para ti»**, reiniciando a la página 1 al cambiar filtros u orden.

- **Vista de detalle:** Apertura de publicaciones completas en un modal nativo `<dialog>` consultando `GET /posts/{id}`.

- **Estadísticas en tiempo real:** Cálculo funcional con `.reduce()` de métricas clave (cargadas, total en servidor, likes, media, visualizaciones y temáticas), distribución por temática y ranking Top 5.

- **Autenticación, likes optimistas y publicaciones:** Registro, inicio y cierre de sesión, creación de publicaciones con validación previa (`POST /posts`), actualización optimista e instantánea de «me gusta» (`POST` / `DELETE /posts/{id}/like`) y restauración automática al cargar (`GET /users/me/likes`).

- **Algoritmo «Para ti»:** Recopilación paginada del catálogo evitando duplicados mediante `Map` y ordenación determinista en el cliente según intereses explícitos, afinidad por likes, popularidad y frescura.

- **Persistencia segura y tema claro/oscuro:** Almacenamiento en `localStorage` de intereses, perfil público y modo claro/oscuro con validación defensiva frente a JSON corrupto, manteniendo el token de sesión en `sessionStorage` con caducidad de 30 minutos.

---

## Estructura del proyecto

```text
feedlab-inicio/
├── index.html                  # Estructura semántica, vistas SPA y modal <dialog>
├── styles.css                  # Diseño responsivo con variables CSS para modo claro y oscuro
├── favicon.svg                 # Icono de la aplicación
├── datos-practica.json         # Datos de apoyo para pruebas
├── RECUPERACION.md             # Notas y guía del proyecto
├── README.md                   # Documentación técnica, pruebas e informe Bug Bounty
└── src/
    ├── main.js                 # Punto de entrada, enrutado de vistas y eventos del DOM
    ├── ui.js                   # Construcción y renderizado de componentes visuales en el DOM
    ├── config.js               # Configuración de la URL base de la API (API_BASE_URL)
    ├── api.js                  # Cliente HTTP (fetch), token temporal (30 min) y endpoints REST
    ├── repositorio.js          # Capa de acceso a datos que desacopla main.js de la red
    ├── auth.js                 # Gestión de sesión y persistencia segura del perfil en localStorage
    ├── preferencias.js         # Lectura y guardado defensivo de intereses y tema visual
    ├── feed.js                 # Funciones puras de filtrado, transformación y ordenación
    ├── recomendaciones.js      # Clausuras de puntuación y algoritmo ordenarParaTi
    ├── estadisticas.js         # Agregación de métricas del feed mediante reduce
    ├── estado.js               # Actualizaciones inmutables del estado local (likes y posts)
    └── modelos/
        └── Publicacion.js      # Clase con validación defensiva de API y formularios
```

---

## Arranque y configuración

1. **URL base configurable:** Verifica `API_BASE_URL` en `src/config.js` (`https://feedlab-api.vercel.app/api/feedlab`).
2. **Servidor local:** Inicia un servidor estático desde la raíz del proyecto para permitir la carga de módulos ES:
   ```bash
   npx serve .
   ```
3. **Acceso:** Abre `http://localhost:3000` en navegador de escritorio o móvil.

---

## Rutas de la API verificadas

| Método | Ruta | Uso en FEEDLAB | Autenticación |
| :--- | :--- | :--- | :--- |
| `GET` | `/posts` | Listado paginado (`limit`, `offset`), `topic`, `search` y `sort` | Pública |
| `GET` | `/posts/{id}` | Detalle completo de publicación para el modal `<dialog>` | Pública |
| `GET` | `/topics` | Listado de temáticas disponibles | Pública |
| `POST` | `/auth/register` | Registro de nuevas cuentas de usuario | Pública |
| `POST` | `/auth/login` | Inicio de sesión y obtención del token `Bearer` | Pública |
| `POST` | `/posts` | Creación de nueva publicación (3 a 500 caracteres) | `Bearer` |
| `POST` / `DELETE` | `/posts/{id}/like` | Añadir o retirar «me gusta» | `Bearer` |
| `GET` | `/users/me/likes` | Restauración automática de los likes del usuario | `Bearer` |

---

## Fórmula de recomendación («Para ti»)

Recopila hasta 5 páginas de 50 posts (`Map` por `id` sin duplicados) y ordena una copia (`.slice()`) sin mutar el catálogo:

`Puntuación = P_tema (+25) + P_afinidad (+8/like, máx. 24) + (likes × 1.5 + views × 0.05) + P_frescura (máx. 12) - A_novedad`

- **Ajuste de novedad (`A_novedad`):** `-6` si ya tiene tu *like* y `-4` si eres el autor, priorizando contenido nuevo por descubrir.
- **Desempate determinista:** En igualdad de puntos se ordena mediante `String(a.id).localeCompare(String(b.id))`.

---

## Seguridad y límites conocidos

- **Token temporal con caducidad (30 minutos):** Ninguna contraseña ni token se guarda en el código ni en `localStorage`. El token `Bearer` se almacena en `sessionStorage` con marca de expiración de 30 minutos (`src/api.js`), permitiendo recargar la pestaña (`F5`) manteniendo la sesión y los *likes* activos, y caducando automáticamente al pasar el tiempo o cerrar la pestaña.
- **Persistencia defensiva:** En `localStorage` solo se almacenan perfil público (`feedlab:usuario`), intereses (`feedlab:intereses_locales`) y tema visual (`feedlab:tema_visual`), protegidos con `try/catch` frente a JSON corrupto.
- **Alcance del catálogo:** «Para ti» evalúa un máximo de 250 publicaciones (5 páginas × 50) para evitar sobrecargar la red.

---

## Informe Bug Bounty

- **Identificador:** `BUG-01`
- **Problema y reproducción:** Al pulsar el botón de *like* (`🤍`) dentro de una tarjeta, el evento burbujeaba hacia `.post-card` abriendo simultáneamente el modal de detalle (`GET /posts/{id}`); además, la discrepancia de tipos (`number` vs `string`) en los `id` devueltos por la API provocaba rechazos en `Publicacion` y fallos al restaurar likes en `Set`.
- **Solución:** Se añadió `e.stopPropagation()` en el manejador delegado `.like-button` (`src/main.js`), se normalizaron todos los IDs de `likedPosts` a cadena (`String(id)`) y se admitieron cadenas no vacías además de números positivos en `Publicacion` (`src/modelos/Publicacion.js`).