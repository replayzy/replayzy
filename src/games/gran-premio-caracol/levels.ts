/** `zone`: ancho del punto dulce. `rivals`: velocidad media de cada rival. */
export const LEVELS = [
  { id: '1', name: 'Copa Lechuga', length: 900, zone: 0.26, rivals: [34, 38, 42] },
  { id: '2', name: 'Copa Fresa', length: 1050, zone: 0.23, rivals: [38, 44, 49] },
  { id: '3', name: 'Copa Guisante', length: 1200, zone: 0.2, rivals: [42, 48, 54] },
  { id: '4', name: 'Copa Tomate', length: 1350, zone: 0.18, rivals: [46, 53, 59] },
  { id: '5', name: 'Copa Alcachofa', length: 1500, zone: 0.16, rivals: [50, 57, 64] },
  { id: '6', name: 'Copa Calabaza', length: 1650, zone: 0.14, rivals: [54, 61, 68] },
] as const;
