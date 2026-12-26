/** Sin 0/O, 1/I/L ni vocales: se dicta bien y no forma palabras. */
const ALPHABET = '23456789BCDFGHJKMNPQRSTVWXYZ';
export const ROOM_CODE_LENGTH = 6;

export function createRoomCode(): string {
  const limit = 256 - (256 % ALPHABET.length); // evita el sesgo del módulo
  let code = '';
  while (code.length < ROOM_CODE_LENGTH) {
    const [byte] = crypto.getRandomValues(new Uint8Array(1));
    if (byte !== undefined && byte < limit) code += ALPHABET[byte % ALPHABET.length];
  }
  return code;
}

export function parseRoomCode(input: string): string | null {
  const code = input.toUpperCase().replace(/[\s-]/g, '');
  return code.length === ROOM_CODE_LENGTH && [...code].every((char) => ALPHABET.includes(char)) ? code : null;
}
