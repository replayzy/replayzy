import type { ZoneId } from './land';
import type { Weather } from './view/air';

export type FoeKind = 'dron' | 'grajo' | 'as' | 'buitre' | 'radar' | 'aa' | 'sam' | 'barco';
/** Enemigos que entran juntos. `at`: dónde, respecto al centro de la zona (en metros). Sin `at`, delante de ti. */
export interface Wave { foes: readonly { kind: FoeKind; count: number; at?: readonly (readonly [x: number, z: number])[] }[]; line?: Line }
export type Speaker = 'faro' | 'tramontana' | 'grajo';
export type Line = readonly [who: Speaker, text: string];
export interface Mission {
  id: string; name: string; zone: ZoneId; weather: Weather; goal: string;
  /** Salida: posición, altura sobre el suelo y rumbo en grados. */
  start: readonly [x: number, z: number, up: number, bearing: number];
  waves: readonly Wave[];
  open: Line; close: Line;
  /** Segundos para la tercera estrella. */
  par: number;
  wingman?: boolean;
  /** Por encima de esta altura sobre el terreno te ven los radares. */
  ceiling?: number;
  /** Los bombarderos van hacia este punto: si llegan, se pierde. */
  guard?: readonly [x: number, z: number];
  skill: number;
}

const day: Weather = { sun: [34, 130], power: 1, haze: 1, cover: 0.42, base: 1900, top: 3300, dense: 1, night: 0, exposure: 0.62, shades: '#eef2fb', lights: '#fff9ee', saturation: 1.04 };
const SKIES = {
  dawn: { ...day, sun: [9, 62], haze: 1.6, cover: 0.46, exposure: 0.95, shades: '#e6ecff', lights: '#fff3e0' },
  clear: day,
  noon: { ...day, sun: [52, 160], haze: 0.8, cover: 0.36, base: 1700, top: 2900, exposure: 0.55 },
  golden: { ...day, sun: [11, 292], haze: 1.9, cover: 0.4, base: 1300, top: 2500, exposure: 0.9, shades: '#e9e9fb', lights: '#fff2dc' },
  dusk: { ...day, sun: [2.6, 286], haze: 1.7, cover: 0.42, base: 1500, top: 2700, night: 0.45, exposure: 1.7, shades: '#e4e6ff', lights: '#fff0dd' },
  night: { ...day, sun: [38, 200], power: 0.012, haze: 2.2, cover: 0.38, base: 1500, top: 2600, night: 1, exposure: 4.2, shades: '#e2e8ff', lights: '#fff8ee', saturation: 0.95 },
  storm: { ...day, sun: [15, 250], haze: 2.4, cover: 0.68, base: 1900, top: 4300, dense: 1.25, exposure: 0.95, shades: '#e6ecf8', lights: '#fff4e6', saturation: 0.94 },
} satisfies Record<string, Weather>;

export const LEVELS: readonly Mission[] = [
  {
    id: '1', name: 'Aire frío', zone: 'sierra', weather: SKIES.dawn, start: [1500, 5200, 620, -10], par: 80, skill: 0, wingman: true,
    goal: 'Derriba los drones y a su escolta',
    open: ['faro', 'Cierzo Dos, aquí Faro. Tres drones cruzan el valle. Bájalos.'],
    waves: [{ foes: [{ kind: 'dron', count: 3 }] }, { foes: [{ kind: 'grajo', count: 2 }], line: ['tramontana', 'No venían solos. Dos cazas negros, cola roja.'] }],
    close: ['faro', 'Cielo limpio. Buen vuelo, Cierzo Dos.'],
  },
  {
    id: '2', name: 'Valle cerrado', zone: 'sierra', weather: SKIES.clear, start: [-3200, 6200, 700, 30], par: 120, skill: 0.15, wingman: true, guard: [3800, -5200],
    goal: 'Los bombarderos no pueden llegar a la presa',
    open: ['faro', 'Dos bombarderos van hacia la presa. No los dejes pasar.'],
    waves: [{ foes: [{ kind: 'buitre', count: 2, at: [[-1400, 1200], [-1900, 1500]] }, { kind: 'grajo', count: 2, at: [[-1300, 1900], [-2100, 2100]] }] }, { foes: [{ kind: 'grajo', count: 2 }], line: ['tramontana', 'Dos más por la derecha. Quieren cubrir la retirada.'] }],
    close: ['tramontana', 'La presa sigue en pie. Y nosotros también.'],
  },
  {
    id: '3', name: 'Puerto Alba', zone: 'ciudad', weather: SKIES.golden, start: [2600, 5600, 420, -18], par: 130, skill: 0.25, wingman: true,
    goal: 'Limpia el cielo de la ciudad',
    open: ['faro', 'Los Grajos vuelan sobre Puerto Alba. Que no se queden.'],
    waves: [{ foes: [{ kind: 'grajo', count: 3, at: [[500, 200], [900, -400], [100, -900]] }] }, { foes: [{ kind: 'grajo', count: 3 }], line: ['grajo', 'Ese Cierzo vuela bien. A por él.'] }],
    close: ['faro', 'La ciudad respira. Vuelve a casa.'],
  },
  {
    id: '4', name: 'Cota cero', zone: 'canon', weather: SKIES.noon, start: [0, 7000, 190, 0], par: 105, skill: 0.3, ceiling: 380,
    goal: 'Destruye los tres radares sin salir del cañón',
    open: ['faro', 'Tres radares en el cañón. Si subes, te ven. Vuela pegado al suelo.'],
    waves: [{ foes: [{ kind: 'radar', count: 3, at: [[0, 3800], [0, 300], [0, -3300]] }, { kind: 'aa', count: 4, at: [[0, 4500], [0, 2100], [0, -900], [0, -2500]] }] }, { foes: [{ kind: 'grajo', count: 2 }], line: ['tramontana', 'Ya no tienen ojos. Dos cazas despegan, sube a por ellos.'] }],
    close: ['faro', 'Sin radares, el desierto es nuestro.'],
  },
  {
    id: '5', name: 'El estrecho', zone: 'islas', weather: SKIES.clear, start: [-2600, 7200, 420, 12], par: 150, skill: 0.4, wingman: true,
    goal: 'Hunde los tres barcos',
    open: ['faro', 'Tres barcos cierran el paso entre las islas. Ábrelo.'],
    waves: [{ foes: [{ kind: 'barco', count: 3 }, { kind: 'grajo', count: 2 }] }, { foes: [{ kind: 'grajo', count: 3 }], line: ['tramontana', 'Llegan refuerzos desde el norte.'] }],
    close: ['tramontana', 'Paso abierto. Qué azul se ve todo desde aquí.'],
  },
  {
    id: '6', name: 'Rascacielos', zone: 'ciudad', weather: SKIES.dusk, start: [-3800, 3600, 330, 45], par: 140, skill: 0.5,
    goal: 'Derriba los drones que vuelan entre las torres',
    open: ['faro', 'Seis drones entre los edificios. Entra bajo y cuida las alas.'],
    waves: [{ foes: [{ kind: 'dron', count: 6, at: [[-1300, 900], [-400, 300], [300, 100], [500, -900], [-700, -1100], [1200, -300]] }] }, { foes: [{ kind: 'grajo', count: 3 }, { kind: 'as', count: 1 }], line: ['grajo', 'Soy Grajo Uno. Bonita ciudad para despedirse.'] }],
    close: ['faro', 'Grajo Uno ha caído. Lo ha visto toda la ciudad.'],
  },
  {
    id: '7', name: 'Mesa roja', zone: 'canon', weather: SKIES.golden, start: [-1800, 7600, 700, 8], par: 160, skill: 0.62, wingman: true,
    goal: 'Acaba con las lanzaderas y sus escoltas',
    open: ['faro', 'Cuatro lanzaderas en la mesa. En cuanto te fijen, bengalas.'],
    waves: [{ foes: [{ kind: 'sam', count: 4, at: [[-1500, 2600], [1900, 1100], [-900, -1500], [2300, -2600]] }, { kind: 'grajo', count: 2 }] }, { foes: [{ kind: 'grajo', count: 3 }, { kind: 'as', count: 1 }], line: ['tramontana', 'El de rojo es Grajo Dos. No le des la espalda.'] }],
    close: ['tramontana', 'Se acabó. Me debes un café, Cierzo Dos.'],
  },
  {
    id: '8', name: 'Luces de Alba', zone: 'ciudad', weather: SKIES.night, start: [3600, 5200, 520, -35], par: 160, skill: 0.72, wingman: true, guard: [320, -448],
    goal: 'Protege la Aguja de los bombarderos',
    open: ['faro', 'Tres bombarderos con las luces apagadas. Van a por la Aguja.'],
    waves: [{ foes: [{ kind: 'buitre', count: 3, at: [[5200, -6200], [5700, -5700], [6200, -6300]] }, { kind: 'grajo', count: 3, at: [[2800, 1800], [3300, 900], [2200, 2300]] }] }, { foes: [{ kind: 'as', count: 2 }], line: ['grajo', 'Grajo Tres y Cuatro. Apagad esas luces.'] }],
    close: ['faro', 'La Aguja sigue encendida. Gracias, Cierzo.'],
  },
  {
    id: '9', name: 'Cola de viento', zone: 'islas', weather: SKIES.dusk, start: [3000, 7600, 500, -12], par: 180, skill: 0.84, wingman: true,
    goal: 'Hunde la flota antes de que anochezca',
    open: ['faro', 'Es su última flota. Cuatro barcos y todo lo que les queda.'],
    waves: [{ foes: [{ kind: 'barco', count: 4 }, { kind: 'grajo', count: 3 }] }, { foes: [{ kind: 'grajo', count: 3 }, { kind: 'as', count: 1 }], line: ['tramontana', 'Tengo a dos detrás. ¡Quítamelos!'] }],
    close: ['tramontana', 'Solo queda uno. Y no va a esperar.'],
  },
  {
    id: '10', name: 'Grajo Cero', zone: 'sierra', weather: SKIES.storm, start: [2200, 6400, 800, -20], par: 200, skill: 1, wingman: true,
    goal: 'Derriba al jefe de los Grajos y a sus ases',
    open: ['grajo', 'Aquí Grajo Cero. Te he visto volar, Cierzo. Sube.'],
    waves: [{ foes: [{ kind: 'grajo', count: 4 }] }, { foes: [{ kind: 'as', count: 2 }], line: ['faro', 'Dos ases a tus doce. La tormenta los tapa.'] }, { foes: [{ kind: 'as', count: 1 }, { kind: 'grajo', count: 2 }], line: ['grajo', 'Ya basta. Esto es entre tú y yo.'] }],
    close: ['faro', 'Grajo Cero ha caído. Se acabó, Cierzo. Vuelve a casa.'],
  },
];
