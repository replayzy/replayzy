# Música de Cota Cero

Tema original de espías y acción, en mi menor a 148 pulsaciones. 48 compases que dan la vuelta sin corte, en dos pistas: `vuelo` (bajo, guitarra, bongos, trompeta con sordina, flauta) y `combate` (cuerda, batería, timbales y metales).

- Instrumentos: [VSCO 2 Community Edition](https://github.com/sgossner/VSCO-2-CE), dominio público (CC0 1.0). El bajo y la guitarra eléctricos se calculan en `orquesta.mjs`.
- `partitura.mjs`: las notas y la mezcla. `salida.mjs`: los archivos del juego (necesita `afconvert`, de macOS).

```
node art/musica-cota-cero/partitura.mjs <carpeta de VSCO 2> <salida>
node art/musica-cota-cero/salida.mjs <salida> src/games/cota-cero/music <para escuchar.m4a>
```

Si cambia la duración, hay que actualizar `LOOP` en `src/games/cota-cero/score.ts`.
