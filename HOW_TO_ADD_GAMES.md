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
| `scene.ts` | Recomendado | La partida: mover, dibujar y puntuar. |
| `sim.ts` + `sim.test.ts` | Recomendado | Reglas sin dibujo, fáciles de probar. |

## 2. Dónde van los recursos

Dentro de la carpeta del juego, por ejemplo `src/games/mi-juego/assets/nave.webp`, e importados desde el código:

```ts
import shipUrl from './assets/nave.webp';
```

- Portada en proporción **16:10**. Lo importante, en el centro: se recorta en móvil. No pongas el título dentro de la imagen.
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
| `publishedAt` | `AAAA-MM-DD`. Ordena "Recién llegados". |
| `popularity` | De 0 a 100. Es un peso que decidís vosotros, no partidas reales. |
| `featured` | `true` para el mosaico de portada. |
| `accent` | Color principal, en hexadecimal. |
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

### Con tu propio motor

`index.tsx` puede exportar cualquier componente de React. Recibe `{ game, session }`. Llama a `session.start()` al empezar cada partida y a `session.submit(puntos)` al acabar. No uses `localStorage` directamente: guarda con `session.writeSave(datos)` y lee con `session.readSave()`. El contrato completo está en `src/platform/session/types.ts`.

## 5. Probarlo

```bash
npm run check
```

Pasa el lint, los tests y el build. Además, a mano:

- [ ] Se entiende sin explicaciones en los primeros diez segundos.
- [ ] Se puede perder o ganar, y repetir sin recargar.
- [ ] Funciona con ratón o teclado, y con el dedo en un móvil real (vertical y horizontal).
- [ ] El récord sigue ahí al recargar.
- [ ] Pausa, sonido y pantalla completa funcionan.
- [ ] La consola no muestra errores.
- [ ] Aparece al buscarlo por nombre y por etiqueta.

## 6. Publicarlo

1. Cambia `status` a `'published'` y pon la fecha de hoy en `publishedAt`. Los `draft` solo se ven con `npm run dev`.
   - Añade la dirección a `render.yaml` con `npm run add-page -- /games/<slug>`. Si es el primero de su categoría, haz lo mismo con `/categories/<categoria>`. `npm run check` avisa si se te olvida.
2. Sube tu rama y abre un pull request.
3. Al unirlo a `main`, Render publica la web.

Para retirarlo, vuelve a `status: 'draft'` y, en `render.yaml`, cambia el destino de su regla a `/app.html` (Render conserva las reglas borradas). No borres la carpeta si quieres conservar los récords de la gente.
