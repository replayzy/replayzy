# El servidor: qué hay y qué falta

La web puede seguir siendo un Static Site. Amigos y multijugador necesitan piezas nuevas, porque un sitio estático no puede guardar datos compartidos, comprobar identidades ni proteger claves.

## Qué hace falta

| Pieza | Para qué | Opción |
| --- | --- | --- |
| API | Cuentas, amigos y marcas | Web Service en Render |
| Base de datos relacional | Usuarios, amistades, bloqueos y récords | Postgres |
| Upstash Redis | Presencia con caducidad, rankings, límites de peticiones y salas efímeras | Upstash |
| WebSocket | Salas de Party | La misma API |

La clave de Upstash vive **solo** en el servidor. El navegador nunca habla con Redis.

> Las cuentas, el progreso en la nube y los amigos ya están hechos: ver [ACCOUNTS.md](ACCOUNTS.md). Usan Upstash como base de datos; Postgres queda para cuando haga falta crecer.

## Orden recomendado

1. ✅ **Cuentas.** Un proveedor o librería probada, con cookie `HttpOnly`, `Secure` y `SameSite`. No escribáis vuestro propio sistema de contraseñas. Antes de abrir registros: política de privacidad, borrado de cuenta y edad mínima.
2. ✅ **Progreso en la nube.** En `src/platform/account/progressSync.ts`.
3. ✅ **Amigos**, con bloqueo. Falta poder denunciar un nombre.
4. **Rankings.** El servidor no debe creerse la puntuación que recibe. Los juegos son deterministas (paso fijo y semilla): se puede enviar semilla y entradas, y repetir la partida en el servidor. Falta grabar esas entradas.
5. ✅ **Salas (Party).** `server/rooms.ts` y `server/sockets.ts`, con las reglas en `src/platform/multiplayer/party.ts`. El servidor asigna la identidad, limita el tamaño y la frecuencia de los mensajes, comprueba el origen y decide quién puede empezar.
6. ✅ **Juego en vivo.** Todos comparten semilla. En las carreras se ve a los rivales como fantasmas y en cuatro juegos de tablero dos personas comparten partida.

## Cómo funciona una Party

- La web abre un WebSocket a `/api/party`, directamente en Render: el proxy de Cloudflare Pages no interviene.
- Las salas están en memoria y en un solo proceso. Para usar varias instancias habría que llevarlas a Redis.
- `PARTY_ORIGINS` añade webs permitidas además de `SITE_URL`.
- Los puntos los manda cada navegador. Para un torneo de verdad hace falta el paso 4.
