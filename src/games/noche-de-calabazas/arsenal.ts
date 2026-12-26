/** Armas y dones. Cada arma al máximo, con su don, se transforma. */
export const TOP = 5;

interface Weapon { name: string; steps: readonly [string, string, string, string, string]; pair: Gift; evolved: string; about: string; color: string }
interface GiftInfo { name: string; text: string; max: number; color: string }

export const WEAPONS = {
  candy: { name: 'Caramelos', steps: ['Lanza caramelos al más cercano', 'Un caramelo más', 'Más daño', 'Un caramelo más', 'Atraviesan a uno más'], pair: 'haste', evolved: 'Tormenta dulce', about: 'Ráfagas sin parar que lo atraviesan todo', color: '#ff5ca8' },
  broom: { name: 'Escobas', steps: ['Una escoba gira a tu alrededor', 'Otra escoba', 'Más grandes', 'Otra escoba', 'Más rápidas'], pair: 'boots', evolved: 'Ciclón de escobas', about: 'Seis escobas en dos anillos', color: '#c98a4b' },
  lantern: { name: 'Farol', steps: ['Quema a quien se acerca', 'Más luz', 'Más daño', 'Más luz', 'Más daño'], pair: 'heart', evolved: 'Luna llena', about: 'Una luz enorme que además cura', color: '#ffd23f' },
  bolt: { name: 'Relámpago', steps: ['Cae un rayo sobre un enemigo', 'Un rayo más', 'Más daño', 'Un rayo más', 'Más daño'], pair: 'sour', evolved: 'Tempestad', about: 'Seis rayos que saltan a los de al lado', color: '#6fd8ff' },
  bat: { name: 'Bumerán', steps: ['Va, vuelve y golpea dos veces', 'Otro bumerán', 'Más grande', 'Otro bumerán', 'Más daño'], pair: 'magnet', evolved: 'Luna afilada', about: 'Bumeranes gigantes que recogen caramelos', color: '#a78bff' },
  slime: { name: 'Baba', steps: ['Dejas charcos que queman', 'Charcos mayores', 'Más daño', 'Duran más', 'Charcos mayores'], pair: 'armor', evolved: 'Pantano', about: 'Charcos inmensos que frenan a todos', color: '#8ee04a' },
  ghost: { name: 'Fantasma amigo', steps: ['Persigue enemigos por ti', 'Otro fantasma', 'Más daño', 'Otro fantasma', 'Más rápidos'], pair: 'luck', evolved: 'Santa Compaña', about: 'Seis fantasmas en procesión', color: '#d8ecff' },
} as const satisfies Record<string, Weapon>;
export type WeaponId = keyof typeof WEAPONS;

export type Gift = 'haste' | 'boots' | 'heart' | 'sour' | 'magnet' | 'armor' | 'luck';
export const GIFTS: Record<Gift, GiftInfo> = {
  haste: { name: 'Reloj roto', text: 'Atacas un 9 % más rápido', max: 5, color: '#ff8a1e' },
  boots: { name: 'Botas nuevas', text: 'Corres un 8 % más', max: 5, color: '#c46b3a' },
  heart: { name: 'Chocolate', text: 'Un corazón más y te curas dos', max: 5, color: '#ff4d6b' },
  sour: { name: 'Ácido', text: 'Un 14 % más de daño', max: 5, color: '#b4e63c' },
  magnet: { name: 'Bolsa grande', text: 'Recoges de más lejos', max: 5, color: '#3fc7ff' },
  armor: { name: 'Disfraz grueso', text: 'Más tiempo a salvo tras un golpe', max: 5, color: '#8fa3bf' },
  luck: { name: 'Trébol', text: 'Más monedas y mejores premios', max: 5, color: '#4fd07a' },
};
export type Choice = { kind: 'weapon'; id: WeaponId } | { kind: 'gift'; id: Gift } | { kind: 'evolve'; id: WeaponId } | { kind: 'coins' };

/** Con qué empieza cada disfraz. */
export const STARTER: Record<string, WeaponId> = { calabacin: 'candy', brujita: 'broom', vampi: 'bat', fantasmin: 'ghost', robotin: 'bolt', luna: 'lantern' };
