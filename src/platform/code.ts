/** Sin 0/O, 1/I/L ni vocales: se dicta bien y no forma palabras. */
const ALPHABET = '23456789BCDFGHJKMNPQRSTVWXYZ';

export function createCode(length: number): string {
  const limit = 256 - (256 % ALPHABET.length); // evita el sesgo del módulo
  let code = '';
  while (code.length < length) {
    const [byte] = crypto.getRandomValues(new Uint8Array(1));
    if (byte !== undefined && byte < limit) code += ALPHABET[byte % ALPHABET.length];
  }
  return code;
}

/** Admite minúsculas, espacios y guiones. `null` si no puede ser un código. */
export function parseCode(input: string, length: number): string | null {
  const code = input.toUpperCase().replace(/[\s-]/g, '');
  return code.length === length && [...code].every((char) => ALPHABET.includes(char)) ? code : null;
}
