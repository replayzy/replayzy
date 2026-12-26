export interface Floor {
  id: string;
  name: string;
  /** Pasos de la mejor solución, calculada con un resolutor. */
  par: number;
  /** `#` pared, `@` tú, `$` mueble, `.` su sitio. */
  rows: readonly string[];
}

export const LEVELS: readonly Floor[] = [
  { id: '1', name: 'El recibidor', par: 8, rows: [
    '######',
    '#  # #',
    '# $ @#',
    '# . ##',
    '######',
  ] },
  { id: '2', name: 'La lámpara', par: 16, rows: [
    '######',
    '#  . #',
    '#@ $ #',
    '#  ###',
    '# ####',
    '######',
  ] },
  { id: '3', name: 'El pasillo', par: 20, rows: [
    '#######',
    '#   .@#',
    '# # $ #',
    '#   # #',
    '# $ .##',
    '#######',
  ] },
  { id: '4', name: 'La cocina', par: 30, rows: [
    '#######',
    '#.  ###',
    '#    .#',
    '# $$# #',
    '# #@  #',
    '#######',
  ] },
  { id: '5', name: 'El sofá', par: 40, rows: [
    '#######',
    '#.    #',
    '#.  ###',
    '##@$  #',
    '#  $  #',
    '##  # #',
    '#######',
  ] },
  { id: '6', name: 'La nevera', par: 42, rows: [
    '#######',
    '# $.  #',
    '#  .  #',
    '#  $ ##',
    '# #$  #',
    '### .@#',
    '#######',
  ] },
  { id: '7', name: 'El piano', par: 52, rows: [
    '########',
    '# $  .##',
    '#   $ ##',
    '# ### .#',
    '# .  $ #',
    '#@  #  #',
    '########',
  ] },
  { id: '8', name: 'La biblioteca', par: 57, rows: [
    '########',
    '#     ##',
    '##$ $ ##',
    '# @$  ##',
    '# #.# ##',
    '#..    #',
    '########',
  ] },
  { id: '9', name: 'El trastero', par: 58, rows: [
    '########',
    '## ##.##',
    '##@  $ #',
    '###    #',
    '#### $##',
    '#### $ #',
    '###  ..#',
    '########',
  ] },
  { id: '10', name: 'La mansión', par: 63, rows: [
    '########',
    '#  . @.#',
    '## #  ##',
    '#      #',
    '# $$ ###',
    '#  #   #',
    '########',
  ] },
];
