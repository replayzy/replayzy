# Cuentas y amigos

## Cómo encaja

```
Navegador ── replayzy (Static Site) ── regla /api/* ── replayzy-api (Web Service) ── Upstash Redis
                                                              └── Google (solo para entrar)
```

La web envía `/api/*` a la API con `functions/api/` en Cloudflare Pages (y una regla en la copia de Render). El navegador solo ve un dominio, así que la cookie de sesión es propia y funciona también en Safari.

| Archivo de `server/` | Qué hace |
| --- | --- |
| `config.ts` | Variables de entorno. Se niega a arrancar si algo es inseguro. |
| `app.ts` | Rutas, sesión y permisos. |
| `google.ts` | Entrada con Google (código de autorización y PKCE). |
| `store.ts` | Usuarios, sesiones, progreso y borrado. Todas las claves de Redis. |
| `friends.ts` | Solicitudes, amistades y bloqueos. |
| `presence.ts` | Quién está conectado (en memoria). |

Decisiones que conviene conocer:

- **Se guarda lo mínimo.** A Google solo se le pide `openid`: no llegan correo, nombre ni foto.
- **La sesión** es una cookie `HttpOnly`. En Redis se guarda su huella, no el valor.
- **No hay buscador de personas.** Solo se añade a quien te da su código.
- **El progreso lleva número de versión.** Si dos dispositivos coinciden, se mezclan: gana la mejor marca.
- **Un solo servidor.** La presencia y los límites de uso viven en su memoria. Para tener varios, habría que pasarlos a Redis.

## Desarrollar en local

En una terminal, la API con usuarios de prueba (Ana, Leo y Sara) y datos en memoria:

```bash
npm run dev:api
```

En otra, la web con las cuentas activadas:

```bash
VITE_ACCOUNTS=on npm run dev
```

Para probar dos personas a la vez, abre una ventana normal y otra privada.

## Credencial de Google

1. En [Google Cloud](https://console.cloud.google.com/), crea un proyecto llamado `Replayzy`.
2. Abre **Google Auth Platform** y complétalo: nombre `Replayzy`, público **Externo**.
3. En **Clientes**, crea uno de tipo **Aplicación web**. En *URI de redireccionamiento autorizados* pon exactamente:

   ```
   https://replayzy.pages.dev/api/auth/callback
   ```

4. Copia el ID y el secreto en Render, servicio `replayzy-api` → **Environment**, como `GOOGLE_CLIENT_ID` y `GOOGLE_CLIENT_SECRET`. No los mandes por chat ni los subas a GitHub.
5. En **Público**, pulsa **Publicar aplicación**. Si no, solo podrán entrar los usuarios de prueba que añadas.

Si cambiáis de dominio, añadid la nueva dirección en el paso 3 y cambiad `SITE_URL` en `render.yaml`.

## Activarlo

El servicio `replayzy-api` y la regla `/api/*` ya están en `render.yaml`. Falta:

1. Rellenar los cuatro secretos de `replayzy-api` en Render: dos de Upstash y dos de Google.
2. Añadir en Cloudflare Pages (proyecto `replayzy` → **Settings → Variables**) las variables `VITE_ACCOUNTS=on` y `VITE_CONTACT_EMAIL`.

Para apagarlo, quita `VITE_ACCOUNTS`: desaparece la lista de amigos y no se borra ningún dato.

## Límites del plan gratuito

- El servidor se duerme tras 15 minutos sin visitas y tarda cerca de un minuto en despertar. La web lo avisa y los juegos no se ven afectados. Solo se le llama en Friends, en el perfil o si ya tienes cuenta.
- Upstash gratuito tiene un tope mensual de órdenes (500 000 en nuestra base actual).
