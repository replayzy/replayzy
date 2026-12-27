# Replayzy

Plataforma de minijuegos originales para el navegador. Web estática con React, TypeScript y Vite, y una API pequeña opcional para cuentas y amigos.

- **Añadir un juego:** [HOW_TO_ADD_GAMES.md](HOW_TO_ADD_GAMES.md)
- **Los 50 juegos, su mecánica y su estilo:** [docs/CATALOGO.md](docs/CATALOGO.md)
- **Cuentas y amigos, cómo funcionan y cómo se activan:** [docs/ACCOUNTS.md](docs/ACCOUNTS.md)
- **Lo que falta para rankings y multijugador:** [docs/BACKEND_PLAN.md](docs/BACKEND_PLAN.md)

## Empezar

Necesitas Node 22 o superior.

```bash
npm install
```

```bash
npm run dev
```

| Comando | Qué hace |
| --- | --- |
| `npm run dev` | Desarrollo en `localhost:5173`. Muestra también los juegos en `draft`. |
| `npm run dev:es` | Lo mismo, en español. |
| `npm run missing-english` | Textos que aún no tienen inglés. |
| `npm run check` | Lint, tests y build. Pásalo antes de subir cambios. |
| `npm run build` | Genera `dist/`. |
| `npm run dev:api` | Arranca la API en local, con usuarios de prueba y sin Google. |
| `npm run preview` | Sirve `dist/` en `localhost:4173` con las mismas reglas que Render. |
| `npm run new-game -- "Nombre" categoria` | Crea un juego nuevo que ya funciona. |

## Idiomas

Inglés en `/` y español en `/es`. El código está en español; al compilar en inglés, `scripts/i18n.mjs` cambia cada texto por el de `src/i18n/en.json` o `src/games/<slug>/en.json`. El botón de idioma guarda la elección en el navegador.

## Qué funciona

- Los 50 juegos, en ordenador y táctil
- Buscador, categorías, juego del día y recomendaciones
- Favoritos, récords, recientes y perfil
- Retos por enlace, reto del día, logros, y tienda, mejoras y misiones en los juegos destacados
- Party: partidas entre personas, en línea o en el mismo dispositivo
- Cuentas, amigos y progreso en la nube, al activar `VITE_ACCOUNTS=on`

Matices:

- **`popularity` es un peso editorial**, no un contador de partidas.
- **Los retos viajan en la URL**, así que se pueden editar a mano. Valen para picarse, no para un ranking oficial.
- **Sin cuenta, el perfil vive en `localStorage`.** Con cuenta se sincroniza entre dispositivos.
- **Las marcas de los amigos no se comprueban en el servidor.** Alguien con conocimientos podría falsear las suyas.
- **Las salas de Party viven en la memoria del servidor.** Si se reinicia, se pierden las que estén abiertas. En el plan gratis de Render, la primera sala tras un rato sin uso tarda hasta un minuto en abrirse.
- **En una Party cada navegador cuenta sus puntos.** Vale para jugar con conocidos, no para un torneo.

## Estructura

```
src/
  games/       Un juego por carpeta. No se importan entre sí.
  game-kit/    Piezas comunes: menús, pausa, marcador, táctil, sonido, música, resultados.
  platform/    Lógica sin interfaz.
    registry/     Descubre y valida juegos, busca y recomienda.
    session/      Lo único que un juego sabe de la plataforma.
    player/       Favoritos, récords y perfil.
    account/      Sesión y sincronización del progreso.
    challenge/    Retos por enlace.
    social/       Amigos, con cuenta.
    multiplayer/  Party: reglas, códigos, mensajes y conexión.
    seo/          Títulos, metadatos y datos estructurados.
  components/  Interfaz reutilizable.
  pages/       Una por ruta.
  styles/      CSS por zonas; los colores están en base.css.
server/        API de cuentas y amigos, y salas de Party.
scripts/       Prerender, servidor de prueba y generador de juegos.
```

Dos reglas mantienen el orden: los juegos solo importan de `@/game-kit` y de los tipos de `platform`, y nadie lee `localStorage` fuera de `platform/player`.

El build crea un HTML por ruta para que buscadores y redes vean título, descripción e imagen, además de `sitemap.xml` y `robots.txt`.

### Dependencias

React, React Router, los iconos de Lucide y las tipografías de la web y de cada juego, servidas desde la propia web. La API usa Hono (rutas) y jose (verificar la entrada con Google). En desarrollo: Vite, TypeScript, Vitest, oxlint y sharp (imágenes para redes).

## Añadir un juego

Cada juego es una carpeta en `src/games/`. No hay que tocar la portada, el buscador ni las categorías: lo recogen solos.

1. **Crea tu rama:**

   ```bash
   git switch main && git pull && git switch -c game/mi-juego
   ```

2. **Genera el juego.** Sale uno mínimo que ya se puede jugar. Categorías: `reflejos`, `puzzles`, `carreras`, `estrategia`, `fisica`, `plataformas`, `arcade` y `accion`.

   ```bash
   npm run new-game -- "Mi Juego" arcade
   ```

3. **Ábrelo** en `http://localhost:5173/games/mi-juego`:

   ```bash
   npm run dev
   ```

4. **Hazlo tuyo**, dentro de `src/games/mi-juego/`:

   | Archivo | Qué cambiar |
   | --- | --- |
   | `game.ts` | Nombre, descripción, etiquetas, instrucciones, controles y puntuación |
   | `scene.ts` | El juego: movimiento, dibujo, puntos y final de partida |
   | `index.tsx` | Tamaño de la vista, teclas, botones táctiles y niveles |
   | `theme.css` | La tipografía, los colores y los botones de sus menús |
   | `cover.svg` | La portada, en proporción 16:10, con el protagonista grande a la derecha y sin texto |
   | `logo.svg` | (Lo añades tú) El título dibujado |

5. **Publícalo.** En `game.ts`, pon `status: 'published'` y la fecha de hoy en `publishedAt`. Después registra su dirección:

   ```bash
   npm run add-page -- /games/mi-juego
   ```

   Si es el primer juego de su categoría, registra también la categoría:

   ```bash
   npm run add-page -- /categories/arcade
   ```


6. **Compruébalo** y pruébalo en un móvil:

   ```bash
   npm run check
   ```

7. **Súbelo** y abre un pull request. Al unirlo a `main`, Render lo publica.

   ```bash
   git add -A && git commit -m "Añade Mi Juego" && git push -u origin HEAD
   ```

La guía completa, con todos los campos, la API para programar la partida y la lista de pruebas, está en [HOW_TO_ADD_GAMES.md](HOW_TO_ADD_GAMES.md).

## Trabajar dos personas

`main` siempre debe poder publicarse. Nadie trabaja directamente en ella.

1. Parte de lo último:

   ```bash
   git switch main && git pull
   ```

2. Crea una rama por tarea: `game/…`, `feature/…` o `fix/…`.

   ```bash
   git switch -c game/mi-juego
   ```

3. Comprueba, guarda y sube:

   ```bash
   npm run check
   ```

   ```bash
   git add -A && git commit -m "Añade Mi Juego" && git push -u origin HEAD
   ```

4. Abre un pull request. La otra persona lo prueba y lo une. GitHub ejecuta `npm run check` en cada uno.

Consejos: ramas de uno o dos días; cada juego en su carpeta, así casi no hay conflictos; avisad antes de tocar `game-kit/` o `platform/`, porque afecta a todos los juegos. En GitHub, *Settings → Branches*, conviene proteger `main` y exigir que pase la CI.

## Publicar en Render

`render.yaml` ya trae la configuración. En Render: **New → Blueprint** y elige este repositorio.

Si prefieres crear el **Static Site** a mano:

| Ajuste | Valor |
| --- | --- |
| Rama | `main` |
| Build command | `npm ci --include=dev && npm run build` |
| Publish directory | `dist` |
| Redirects/Rewrites | Las reglas de `routes` en `render.yaml`, en el mismo orden |

Render solo sirve `/friends/index.html` si se pide `/friends/`, con barra. Por eso cada página tiene su regla y la última (`/*`) cubre el resto. Un test avisa si falta o sobra alguna.

Con dominio propio, define `SITE_URL` (por ejemplo `https://midominio.com`) para que el sitemap, los enlaces canónicos y las imágenes sociales lo usen. Sin ella se usa la dirección que da Render.

Tras el primer despliegue, abre `/games/botarin` directamente y recárgala.

## Publicar en Cloudflare Pages

**La web principal es https://replayzy.pages.dev.** Se publica sola al actualizar `main`. La API sigue en Render, que también guarda una copia de la web en la dirección antigua.

| Ajuste | Valor |
| --- | --- |
| Rama | `main` |
| Build command | `npm run build` |
| Build output directory | `dist` |
| Variable `NODE_VERSION` | `22` |

El build detecta Cloudflare y se adapta solo: no usa las reglas de `render.yaml`. `functions/api/` pasa `/api/*` a la API. Para que las cuentas funcionen en esa dirección, `SITE_URL` de `replayzy-api` en `render.yaml` tiene que ser la misma.

## Seguridad

- No hay claves en el proyecto. Todo lo que llega al navegador es público: **nunca** pongas un secreto en una variable `VITE_*` ni en `src/`.
- `.env` está en `.gitignore`; `.env.example` documenta las variables.
- Los datos de `localStorage` y de las URL se validan antes de usarse.
