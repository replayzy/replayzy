/** `pad`: ancho de la plataforma. `wind`: viento solar lateral. `rough`: relieve. */
export const LEVELS = [
  { id: '1', name: 'Mar de la Calma', pad: 130, gravity: 34, fuel: 100, wind: 0, rough: 0.35, seed: 5 },
  { id: '2', name: 'Bahía del Arcoíris', pad: 116, gravity: 38, fuel: 95, wind: 0, rough: 0.55, seed: 12 },
  { id: '3', name: 'Lago del Sueño', pad: 104, gravity: 42, fuel: 90, wind: 3, rough: 0.7, seed: 23 },
  { id: '4', name: 'Montes Apeninos', pad: 96, gravity: 46, fuel: 88, wind: 0, rough: 1, seed: 34 },
  { id: '5', name: 'Cráter Tycho', pad: 88, gravity: 48, fuel: 85, wind: -5, rough: 1, seed: 48 },
  { id: '6', name: 'Océano de Tormentas', pad: 82, gravity: 52, fuel: 84, wind: 7, rough: 0.9, seed: 57 },
  { id: '7', name: 'Cara oculta', pad: 74, gravity: 56, fuel: 82, wind: -7, rough: 1.15, seed: 71 },
] as const;
