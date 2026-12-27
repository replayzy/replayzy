/** `depth`: jugadas que ve por delante. `slip`: probabilidad de despistarse. `map`: `#` chimenea, `f` sardina, `.` teja. */
const rival = (id: number, name: string, depth: number, slip: number, line: string, map: string, greedy = false) => {
  const rows = map.trim().split(/\s+/);
  const cells = [...rows.join('')];
  const find = (mark: string) => cells.flatMap((cell, i) => (cell === mark ? [i] : []));
  return { id: String(id), name, depth, slip, line, size: rows.length, blocks: find('#'), fish: find('f'), greedy };
};
const SMALL = '...... ...... ...... ...... ...... ......';
export const LEVELS = [
  rival(1, 'Migas', 1, 0.5, 'Miau. ¿Esto se come?', SMALL),
  rival(2, 'Bolita', 1, 0.2, 'Yo ruedo, luego existo', SMALL),
  rival(3, 'Don Bigotes', 2, 0.16, 'En mis tiempos había más tejado', '...... .f..f. ...... ...... .f..f. ......'),
  rival(4, 'Copo', 2, 0.1, 'Ni se te ocurra pisarme', '#....# ...... f....f ...... ...... #....#'),
  rival(5, 'Marquesa', 2, 0.12, 'Este tejado es de mi familia', '........ ..f..f.. ........ ........ ........ ........ ..f..f.. ........'),
  rival(6, 'Capitán Anzuelo', 2, 0.06, '¡Todas las sardinas son mías!', '..f..f.. ........ f......f ........ ........ f......f ........ ..f..f..', true),
  rival(7, 'Fideo', 3, 0.14, 'Quepo por cualquier hueco', '........ .#....#. ........ ..f..... .....f.. ........ .#....#. ........', true),
  rival(8, 'Detective Miau', 3, 0.08, 'Llevo un rato siguiendo tus pasos', '........ ...##... ..f..f.. ........ ........ ..f..f.. ...##... ........', true),
  rival(9, 'Merengue', 3, 0.06, 'Soy dulce hasta que juego', '#......# ........ ..f..f.. ........ ........ ..f..f.. ........ #......#', true),
  rival(10, 'Duquesa', 3, 0.04, 'Las esquinas las pago yo', '........ .f....f. ........ #....... .......# ........ .f....f. ........', true),
  rival(11, 'Profesor Ronroneo', 3, 0.02, 'Teoría del gato: siempre caigo de pie', '##....## #......# ..f..f.. ........ ........ ..f..f.. #......# ##....##', true),
  rival(12, 'Relámpago', 3, 0, '¡Ya he movido! ¿Y tú?', '........ ..#..#.. .f....f. ........ ........ .f....f. ..#..#.. ........', true),
  rival(13, 'Fantasma', 4, 0.06, 'Buuu… digo, miau', '........ .f.##.f. ........ .#....#. .#....#. ........ .f.##.f. ........', true),
  rival(14, 'Emperatriz', 4, 0.03, 'Arrodíllate, que me tapas el sol', '...ff... ........ ........ ........ ........ ........ ........ ...ff...', true),
  rival(15, 'Siete Vidas', 4, 0.01, 'Ya he perdido seis. Ni una más', '#..ff..# ........ ........ f......f f......f ........ ........ #..ff..#', true),
  rival(16, 'Gato de la Luna', 4, 0, 'Desde arriba se ve todo tu juego', '........ .#.ff.#. ........ .f....f. .f....f. ........ .#.ff.#. ........', true),
] as const;
