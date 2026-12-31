# Cómo añadir un juego

No hace falta entender toda la plataforma. Un juego es **una carpeta** en `src/games/`. Al existir, aparece solo en la portada, el buscador, su categoría, las recomendaciones, el sitemap y su página `/games/<slug>`.

## Vía rápida

```bash
npm run new-game -- "Nombre del juego" arcade
```

```bash
npm run dev
```

Eso crea un juego mínimo que ya se puede jugar en `http://localhost:5173/games/nombre-del-juego`. Después, cámbialo por el tuyo.

## 1. Crear la carpeta

`src/games/<slug>/`, con el slug en minúsculas y con guiones (`mi-juego`). El nombre de la carpeta es la URL.

| Archivo | Obligatorio | Para qué |
| --- | --- | --- |
| `game.ts` | Sí | Ficha del juego. **Es el único registro.** |
| `index.tsx` | Sí | Exporta por defecto el componente del juego. |
| `cover.svg` | Sí | Portada (también vale `.webp`, `.png`, `.jpg` o `.avif`). |
| `logo.svg` | Recomendado | El título dibujado, con fondo transparente. Sin él se escribe con la tipografía de la web. |
| `en.json` | Sí | Los textos en inglés. Mira «Los dos idiomas». |
| `guide.es.json` y `guide.en.json` | Sí | La guía de la ficha: `intro`, `tips` y `faq` (parejas de pregunta y respuesta). Cuenta trucos de verdad, distintos de los de otros juegos. Copia el formato de `src/games/hondo/`. |
| `logo.en.svg` | Si cambia el título | El título dibujado en inglés. |
| `theme.css` | Recomendado | Tipografía, papel y botones propios de los menús. |
| `scene.ts` | Recomendado | La partida: mover, dibujar y puntuar. |
| `sim.ts` + `sim.test.ts` | Recomendado | Reglas sin dibujo, fáciles de probar. |

## 2. Dónde van los recursos

Dentro de la carpeta del juego, por ejemplo `src/games/mi-juego/assets/nave.webp`, e importados desde el código:

```ts
import shipUrl from './assets/nave.webp';
```

- Portada en proporción **16:10**. El protagonista, a la derecha, y la izquierda tranquila: ahí van el logotipo y los botones. No pongas el título ni otro texto dentro de la imagen. En la web se recorta en cuadrado por la derecha y se ve desde muy pequeña: un solo protagonista, grande.
- Usa solo material propio o con licencia que lo permita. Nada de marcas o personajes ajenos.
- Para sonidos cortos, usa `api.play('coin')`: se generan por código, sin archivos.

## 3. Registrar los metadatos

En `game.ts`. TypeScript marca lo que falte y el registro comprueba los valores.

| Campo | Qué es |
| --- | --- |
| `id` | Clave permanente de los récords. **No lo cambies después de publicar.** |
| `slug` | Igual que la carpeta. |
| `title`, `tagline`, `description` | Nombre, frase corta y texto para la ficha y buscadores. |
| `category` | Una de `src/platform/registry/categories.ts`. |
| `tags` | Palabras por las que alguien lo buscaría. |
| `publishedAt` | `AAAA-MM-DD`. Ordena por "Novedades". |
| `popularity` | De 0 a 100. Es un peso que decidís vosotros, no partidas reales. |
| `accent` | Color principal, en hexadecimal. |
| `world` | Los colores de su mundo: fondo (`paper`), texto (`ink`), botón principal (`primary`) y su texto (`onPrimary`). Tiñen su página y la portada. Se comprueba que se lean bien. |
| `status` | `draft`, `beta` o `published`. |
| `fullscreen`, `mobile`, `multiplayer` | Pantalla completa, compatibilidad móvil y multijugador (`none`, `challenge` o `realtime`). |
| `howToPlay`, `controls` | Instrucciones y controles, para ordenador y táctil. |
| `score` | Nombre, orden (`desc` gana el mayor, `asc` el menor), formato y tablas (`boards`). |

## 4. Conectar el componente

### Con el kit (recomendado)

`createCanvasGame` pone la pantalla de inicio, las instrucciones, la pausa, el marcador, los botones táctiles, el sonido, los niveles, los resultados y el botón de repetir. Tú escribes la partida:

```ts
export class GameScene implements Scene {
  constructor(private api: SceneApi) {}
  update(dt: number) {}                       // 120 veces por segundo, siempre igual
  render(ctx: CanvasRenderingContext2D, view: View) {}
  onPointer(input: PointerInput) {}           // ratón y dedo
  onAction(action: string, down: boolean) {}  // teclas y botones táctiles
  hud() { return [{ label: 'Puntos', value: '0' }]; }
}
```

- Para terminar: `api.finish({ outcome: 'finished', headline: '¡Fin!', score })`.
- Usa `createRng(api.seed)` en lugar de `Math.random()`. Así dos personas podrán jugar la misma partida cuando haya salas.
- `view.top` y `view.bottom` indican cuánto tapan el marcador y los botones.
- Importa siempre desde `@/game-kit`. Los tipos comentados están en `src/game-kit/types.ts`.
- Ejemplos: `ultima-orbita` (un botón), `paso-doble` (teclado, táctil y niveles), `goma-quemada` (varias tablas y datos guardados).

`BaseScene` ya trae el reloj (`time`), los puntos, las partículas, la sacudida y el final (`end`). Tú escribes `step` (mover) y `draw` (dibujar). Para tableros, `fitBoard` calcula el tamaño de la casilla y qué casilla se ha tocado.

### Party, tienda, 3D y logros

La Party funciona sin tocar nada: todos reciben la misma semilla y se comparan las marcas. Por eso no uses `Math.random()`, solo `this.rng`. Lo demás es opcional, y es lo que hace que un juego se sienta completo:

- **Tienda, mejoras y misiones.** Un `bag.ts` con un `BagConfig` (moneda, aspectos, mejoras y misiones) y `bag: BAG` en `index.tsx`. En la escena: `api.skin`, `api.upgrade('id')`, y al acabar `coins` y `counts` en el resultado. En Party y en el reto del día las mejoras valen 0, para que sea justo. No cambies los `id` después de publicar.
- **3D.** `stage: createStage` en `index.tsx` y un `world` en la escena (`src/game-kit/three/`): modelos hechos con piezas de colores, copias en una sola llamada con `Batch`, chispas y cámara. `showcase` pone una escena viva detrás del menú. Mira `cruza-pato`.
- **Destacado.** `flagship: true` solo para juegos completos: salen en grande en la portada.
- **Logros.** `awards`, con tres marcas en `score` o en `stars`, de fácil a difícil, y los nombres de ganar una Party y de jugar tres días el reto del día.
- **Rivales a la vista.** En juegos de recorrido, `ghost()` devuelve dónde estás y `this.api.rivals()` dónde van los demás; píntalos con `rivalFace`.
- **Duelo en el mismo tablero.** `versus: true` en `game.ts`. Mueve solo si `this.mine(bando)`, manda la jugada con `this.sendMove(jugada)` y aplícala cuando llegue por `this.nextMove()`, comprobando que sea válida. Las dos pantallas pueden medir distinto: no mandes píxeles. `src/games/versus.test.ts` comprueba que las dos acaban igual.

### Con tu propio motor

`index.tsx` puede exportar cualquier componente de React. Recibe `{ game, session }`. Llama a `session.start()` al empezar cada partida y a `session.submit(puntos)` al acabar. No uses `localStorage` directamente: guarda con `session.writeSave(datos)` y lee con `session.readSave()`. El contrato completo está en `src/platform/session/types.ts`.

## 5. Que parezca un juego, no una plantilla

Cada juego es un mundo aparte: al entrar no debe notarse que comparte piezas con los demás.

- Elige una idea visual concreta (un cartel de rally, un cuaderno, una vidriera) y aplícala a todo: portada, logotipo, menús y partida.
- En `theme.css`, cambia las variables `--kit-*` y las formas. Mira cómo lo hacen `botarin` o `prismalia`.
- En `index.tsx`: `font` (la letra del lienzo), `gesture` (la mano que enseña a jugar), `voice` (el timbre de los efectos) y `music` (una melodía escrita como texto; ver `src/game-kit/music.ts`).
- Pensamos en peques que aún no leen bien: instrucciones de una línea, iconos grandes y nada que dependa solo del color. Al perder, ánimo y nunca burla.
- El modo tranquilo (todo más despacio) viene con el kit. Si tu juego no tiene prisa, quítalo con `calm: false`.

### Los dos idiomas

La web sale en inglés y se puede cambiar a español (`/es`). El código se escribe **en español**, como siempre, y el inglés va aparte:

1. Escribe el juego con sus textos en español.
2. `npm run missing-english` lista los que faltan. Pégalos en `src/games/<slug>/en.json` y escribe el inglés: `"Sales en {0}": "Starts in {0}"`. Los `{0}`, `{1}`… son los valores que cambian y se pueden mover de sitio.
3. `npm run dev` enseña el juego en inglés; `npm run dev:es`, en español.

El `slug` no cambia con el idioma. `npm run check` falla si queda algo sin traducir. No pintes identificadores (`id`, `kind`) en pantalla: esos no se traducen.

## 6. Probarlo

```bash
npm run check
```

Pasa el lint, los tests y el build. Entre los tests:

- `src/games/smoke.test.ts` juega al azar a todos los juegos y avisa si alguno se rompe. No hay que apuntar nada.
- `src/games/puzzles.test.ts` resuelve los niveles de los puzzles. Si añades uno con niveles, añade su solucionador: es la única forma de saber que todos tienen solución.
- `src/games/balance.test.ts` y `balance-arcade.test.ts` ponen a un jugador automático: comprueban que jugar bien compensa y que quedarse quieto no.

Además, a mano:

- [ ] Se entiende sin explicaciones en los primeros diez segundos.
- [ ] Se puede perder o ganar, y repetir sin recargar.
- [ ] Funciona con ratón o teclado, y con el dedo en un móvil real (vertical y horizontal).
- [ ] El récord sigue ahí al recargar.
- [ ] Pausa, sonido y pantalla completa funcionan.
- [ ] La consola no muestra errores.
- [ ] Aparece al buscarlo por nombre y por etiqueta.

## 7. Publicarlo

1. Cambia `status` a `'published'` y pon la fecha de hoy en `publishedAt`. Los `draft` solo se ven con `npm run dev`.
   - Añade la dirección a `render.yaml` con `npm run add-page -- /games/<slug>`. Si es el primero de su categoría, haz lo mismo con `/categories/<categoria>`. `npm run check` avisa si se te olvida.
   - Apúntalo en `docs/CATALOGO.md`. En la portada sale solo, en el mosaico.
2. Sube tu rama y abre un pull request.
3. Al unirlo a `main`, Render publica la web.

Para retirarlo, vuelve a `status: 'draft'` y, en `render.yaml`, cambia el destino de su regla a `/app.html` (Render conserva las reglas borradas). No borres la carpeta si quieres conservar los récords de la gente.
