/** `depth`: jugadas que ve por delante. `slip`: probabilidad de despistarse. `blocks`: casillas tapadas. `gems`: casillas con estrella. `greedy`: usa poderes. */
const rival = (id: number, name: string, depth: number, slip: number, line: string, { blocks = [] as number[], gems = [] as number[], greedy = false } = {}) => ({ id: String(id), name, depth, slip, line, blocks, gems, greedy });
export const LEVELS = [
  rival(1, 'Piscis', 1, 0.45, '¿Jugamos? Se me ha olvidado cómo se gana'),
  rival(2, 'Tauro', 2, 0.32, 'Voy de frente, como siempre'),
  rival(3, 'Géminis', 2, 0.18, 'Dos cabezas piensan más que una', { gems: [23, 25] }),
  rival(4, 'Cáncer', 3, 0.2, 'Yo ataco de lado', { gems: [31, 17] }),
  rival(5, 'Leo', 3, 0.12, '¡Abran paso al rey!', { gems: [22, 26], greedy: true }),
  rival(6, 'Virgo', 4, 0.13, 'Tienes una ficha torcida', { blocks: [38], gems: [24, 10] }),
  rival(7, 'Libra', 4, 0.08, 'Que gane el más justo', { blocks: [35, 41], gems: [23, 25], greedy: true }),
  rival(8, 'Escorpio', 4, 0.05, 'No mires mi cola', { gems: [31, 16, 18], greedy: true }),
  rival(9, 'Sagitario', 5, 0.08, 'Nunca fallo. Bueno, casi nunca', { blocks: [30, 32], gems: [17] }),
  rival(10, 'Capricornio', 5, 0.05, 'Subo despacio, pero llego arriba', { blocks: [38, 31], gems: [22, 26], greedy: true }),
  rival(11, 'Acuario', 5, 0.03, 'Todo fluye, incluso tu derrota', { blocks: [36, 40], gems: [24, 16, 18], greedy: true }),
  rival(12, 'Aries', 6, 0.04, '¡Cuidado, que embisto!', { gems: [30, 32], greedy: true }),
  rival(13, 'Luna Nueva', 6, 0.02, 'No me ves, pero estoy aquí', { blocks: [24], gems: [16, 18], greedy: true }),
  rival(14, 'Luna Creciente', 6, 0.01, 'Cada noche juego mejor', { blocks: [37, 39], gems: [17, 23, 25], greedy: true }),
  rival(15, 'Luna Menguante', 7, 0.01, 'Me queda poco, así que date prisa', { blocks: [23, 25], gems: [31, 10], greedy: true }),
  rival(16, 'Luna Llena', 7, 0, 'Por fin alguien a mi altura', { blocks: [31], gems: [22, 26, 17], greedy: true }),
] as const;
