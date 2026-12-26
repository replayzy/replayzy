# De demostración a servidor real

La web puede seguir siendo un Static Site. Amigos y multijugador necesitan piezas nuevas, porque un sitio estático no puede guardar datos compartidos, comprobar identidades ni proteger claves.

## Qué hace falta

| Pieza | Para qué | Opción |
| --- | --- | --- |
| API | Cuentas, amigos y marcas | Web Service en Render |
| Base de datos relacional | Usuarios, amistades, bloqueos y récords | Postgres |
| Upstash Redis | Presencia con caducidad, rankings, límites de peticiones y salas efímeras | Upstash |
| WebSocket | Salas en vivo | La misma API, siempre encendida |

La clave de Upstash vive **solo** en el servidor. El navegador nunca habla con Redis.

## Orden recomendado

1. **Cuentas.** Un proveedor o librería probada, con cookie `HttpOnly`, `Secure` y `SameSite`. No escribáis vuestro propio sistema de contraseñas. Antes de abrir registros: política de privacidad, borrado de cuenta y edad mínima.
2. **Progreso en la nube.** Implementar `PlayerStorage` (`src/platform/player/storage.ts`) contra la API. Al entrar por primera vez, se sube lo guardado en `replayzy:player`.
3. **Amigos.** Implementar `SocialService` (`src/platform/social/types.ts`) con `mode: 'live'`. La interfaz retira sola los avisos de demostración. Incluir bloquear y denunciar.
4. **Rankings.** El servidor no debe creerse la puntuación que recibe. Los juegos son deterministas (paso fijo y semilla): se puede enviar semilla y entradas, y repetir la partida en el servidor. Falta grabar esas entradas.
5. **Salas.** Implementar `RoomTransport` (`src/platform/multiplayer/types.ts`) sobre WebSocket. `RoomClient` ya cubre código, jugadores, listos, semilla común y estado. El servidor debe asignar la identidad, limitar el tamaño y la frecuencia de los mensajes y decidir quién puede empezar.
6. **Primer juego en vivo.** Goma Quemada: cada jugador simula su coche y dibuja los demás como fantasmas. Tolera bien el retraso porque los coches no chocan.

## Contratos ya preparados

| Contrato | Hoy | Mañana |
| --- | --- | --- |
| `PlayerStorage` | `localStorage` | API |
| `SocialService` | Datos de ejemplo | API |
| `RoomTransport` | Memoria | WebSocket |
| `GameSession.room` | Siempre `null` | Sala conectada |
