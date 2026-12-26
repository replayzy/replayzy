/** Bolsa de cada juego: monedas, mejoras, aspectos y misiones. Todo se gana jugando. */
export interface Upgrade {
  id: string;
  name: string;
  hint: string;
  /** Precio de cada nivel. */
  prices: readonly number[];
}

export interface Skin {
  id: string;
  name: string;
  /** Los gratuitos se tienen desde el principio. */
  price: number;
  /** Dos colores para la ficha de la tienda. */
  colors: readonly [string, string];
  hint?: string;
}

export interface Mission {
  id: string;
  text: string;
  /** Nombre del contador en `GameResult.counts`. */
  stat: string;
  goal: number;
  reward: number;
  /** En una sola partida, en vez de sumando todas. */
  once?: boolean;
}

export interface BagConfig {
  /** "Tienda", "Garaje"... */
  title: string;
  /** Nombre de la moneda en plural y su color. */
  coin: { name: string; color: string };
  skins: readonly Skin[];
  skinNoun: string;
  upgrades: readonly Upgrade[];
  missions: readonly Mission[];
}

export interface BagSave {
  coins: number;
  upgrades: Record<string, number>;
  skins: string[];
  skin: string;
  counts: Record<string, number>;
  done: string[];
}

const ACTIVE = 3;
const isDict = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);
const amount = (value: unknown) => (typeof value === 'number' && Number.isFinite(value) && value > 0 ? Math.floor(value) : 0);
const numbers = (value: unknown) => Object.fromEntries(isDict(value) ? Object.entries(value).map(([key, n]) => [key, amount(n)]) : []);
const strings = (value: unknown) => (Array.isArray(value) ? [...new Set(value.filter((id): id is string => typeof id === 'string'))] : []);

export function readBag(raw: unknown): BagSave {
  const { coins, upgrades, skins, skin, counts, done } = isDict(raw) ? raw : {};
  return { coins: amount(coins), upgrades: numbers(upgrades), skins: strings(skins), skin: typeof skin === 'string' ? skin : '', counts: numbers(counts), done: strings(done) };
}

export const upgradeLevel = (config: BagConfig, bag: BagSave, id: string) =>
  Math.min(bag.upgrades[id] ?? 0, config.upgrades.find((upgrade) => upgrade.id === id)?.prices.length ?? 0);
export const ownsSkin = (bag: BagSave, skin: Skin) => skin.price === 0 || bag.skins.includes(skin.id);
export const wornSkin = (config: BagConfig, bag: BagSave) =>
  (config.skins.find((skin) => skin.id === bag.skin && ownsSkin(bag, skin)) ?? config.skins[0]!).id;

export function buyUpgrade(config: BagConfig, bag: BagSave, id: string): BagSave | null {
  const level = upgradeLevel(config, bag, id);
  const price = config.upgrades.find((upgrade) => upgrade.id === id)?.prices[level];
  if (price === undefined || price > bag.coins) return null;
  return { ...bag, coins: bag.coins - price, upgrades: { ...bag.upgrades, [id]: level + 1 } };
}

/** Compra el aspecto si hace falta y se lo pone. */
export function takeSkin(config: BagConfig, bag: BagSave, id: string): BagSave | null {
  const skin = config.skins.find((item) => item.id === id);
  if (!skin) return null;
  if (ownsSkin(bag, skin)) return { ...bag, skin: id };
  if (skin.price > bag.coins) return null;
  return { ...bag, coins: bag.coins - skin.price, skins: [...bag.skins, id], skin: id };
}

/** Las tres misiones que tocan ahora. */
export const activeMissions = (config: BagConfig, bag: BagSave) => config.missions.filter(({ id }) => !bag.done.includes(id)).slice(0, ACTIVE);
export const missionProgress = (mission: Mission, bag: BagSave) => Math.min(mission.goal, bag.counts[mission.id] ?? 0);

/** Suma lo ganado en una partida y cobra las misiones cumplidas. */
export function payRun(config: BagConfig, bag: BagSave, coins: number, counts: Record<string, number>) {
  const next: BagSave = { ...bag, coins: bag.coins + amount(coins), counts: { ...bag.counts }, done: [...bag.done] };
  const completed: Mission[] = [];
  for (const mission of activeMissions(config, bag)) {
    const gained = amount(counts[mission.stat]);
    const before = next.counts[mission.id] ?? 0;
    next.counts[mission.id] = mission.once ? Math.max(before, gained) : before + gained;
    if (next.counts[mission.id]! < mission.goal) continue;
    delete next.counts[mission.id];
    next.done.push(mission.id);
    next.coins += mission.reward;
    completed.push(mission);
  }
  return { bag: next, completed };
}
