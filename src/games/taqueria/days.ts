export const RAW = ['carne', 'pollo', 'elote'] as const;
export const TOPPINGS = ['queso', 'tomate', 'aguacate', 'cebolla', 'chile'] as const;
export const DRINKS = ['jamaica', 'horchata'] as const;
export type Raw = (typeof RAW)[number];
export type Topping = (typeof TOPPINGS)[number];
export type Drink = (typeof DRINKS)[number];
export type Food = Raw | Topping;
/** `n` cliente normal, `a` abuela con calma, `p` con prisa, `l` luchador con hambre, `m` mariachi, `c` crítica. */
export type GuestKind = 'n' | 'a' | 'p' | 'l' | 'm' | 'c';

export interface Day {
  id: string;
  name: string;
  /** 0 el barrio, 1 la playa, 2 la feria de noche. */
  place: 0 | 1 | 2;
  /** Quién viene, en orden. */
  line: string;
  /** Segundos entre clientes y paciencia base. */
  gap: number;
  patience: number;
}

/** Desde qué día se sirve cada cosa: se aprende de una en una. */
export const UNLOCK: Record<Food | Drink, number> = {
  carne: 1, queso: 1, tomate: 1, jamaica: 2, aguacate: 3, pollo: 4, cebolla: 6, elote: 7, horchata: 9, chile: 11,
};
export const NEWS: Record<Food | Drink, string> = {
  carne: 'Carne', queso: 'Queso', tomate: 'Tomate', aguacate: 'Aguacate', cebolla: 'Cebolla', chile: 'Chile', pollo: 'Pollo', elote: 'Elote a la plancha', jamaica: 'Agua de jamaica', horchata: 'Horchata',
};

export const DAYS: readonly Day[] = [
  { id: '1', name: 'Primer día', place: 0, line: 'nnnnnn', gap: 7, patience: 42 },
  { id: '2', name: 'Agua fresca', place: 0, line: 'nnannnnn', gap: 6, patience: 36 },
  { id: '3', name: 'Vuelta del cole', place: 0, line: 'nnnpnnnnp', gap: 5.5, patience: 34 },
  { id: '4', name: 'Sale el pollo', place: 0, line: 'nannpnnnnan', gap: 5.2, patience: 34 },
  { id: '5', name: 'Viene la crítica', place: 0, line: 'nnpnnannpnnc', gap: 5, patience: 33 },
  { id: '6', name: 'Junto al mar', place: 1, line: 'nnnpannnpnnn', gap: 4.8, patience: 32 },
  { id: '7', name: 'Elotes', place: 1, line: 'nnnnlnnpnnnn', gap: 4.7, patience: 34 },
  { id: '8', name: 'Suena la banda', place: 1, line: 'nnpnmnnlnnpnm', gap: 4.6, patience: 33 },
  { id: '9', name: 'Doble jarra', place: 1, line: 'nnapnlnnpmnnnl', gap: 4.4, patience: 32 },
  { id: '10', name: 'La crítica, otra vez', place: 1, line: 'nnplnnmnppnnlnc', gap: 4.3, patience: 32 },
  { id: '11', name: 'Noche de feria', place: 2, line: 'nnnnlnpnmnnnpn', gap: 4.2, patience: 31 },
  { id: '12', name: 'Lucha libre', place: 2, line: 'lnlnnlpnlmnlnl', gap: 4.6, patience: 33 },
  { id: '13', name: 'Todos con prisa', place: 2, line: 'pnppnpnppmpnpppn', gap: 3.9, patience: 33 },
  { id: '14', name: 'Boda en la plaza', place: 2, line: 'mnnlnapnnlmnplnnan', gap: 3.9, patience: 30 },
  { id: '15', name: 'La mejor del barrio', place: 2, line: 'nlpnmplnnplnmpnlpnc', gap: 3.7, patience: 30 },
];
