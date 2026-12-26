/** Estanterías de la portada, elegidas a mano. El orden es el que se ve. */
export interface Collection {
  id: string;
  title: string;
  /** Cajas altas, para que la portada no sea una pila de filas iguales. */
  tall?: boolean;
  slugs: readonly string[];
}

export const COLLECTIONS: readonly Collection[] = [
  { id: 'una-mas', title: 'Una más y lo dejo', slugs: ['noche-de-calabazas', 'matrioska', 'cruza-pato', 'buuu', 'fabrica-de-chicles', 'rompehielos', 'botarin', 'tren-de-la-tarde', 'volcan', 'pulpo-dj'] },
  { id: 'un-dedo', title: 'Con un solo dedo', tall: true, slugs: ['gato-de-azotea', 'torre-pastelera', 'gallina-bala', 'ultima-orbita', 'hondo', 'duelo-al-sol', 'liana', 'cabeza-abajo', 'gran-premio-caracol'] },
  { id: 'sin-prisa', title: 'Sin reloj y sin prisa', slugs: ['azulejo', 'alquimia', 'prismalia', 'gotera', 'mudanza', 'tesela', 'museo-de-noche', 'constelario', 'panal', 'patio-de-vecinos', 'eco-estanque'] },
  { id: 'a-fondo', title: 'Pisa a fondo', tall: true, slugs: ['goma-quemada', 'autopista-84', 'carrito-loco', 'bajada-blanca', 'canoa-brava', 'gran-premio-caracol'] },
  { id: 'cabeza', title: 'Ganar pensando', slugs: ['castillo-de-arena', 'micelio', 'chapas', 'cuatro-lunas', 'gato-blanco-gato-negro', 'minigolf-marciano', 'huerto-asediado'] },
  { id: 'comer', title: 'Con hambre no se juega', tall: true, slugs: ['corta-rollo', 'taqueria', 'lluvia-de-croquetas', 'torre-pastelera', 'fabrica-de-chicles', 'huerto-asediado', 'la-gran-pesca'] },
  { id: 'animales', title: 'Animales en apuros', slugs: ['gallina-bala', 'cruza-pato', 'mosquito', 'liana', 'pulpo-dj', 'cabeza-abajo', 'gato-de-azotea', 'eco-estanque', 'gran-premio-caracol'] },
];
