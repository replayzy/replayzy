import { createCode, parseCode } from '../code';

export const ROOM_CODE_LENGTH = 6;
export const createRoomCode = () => createCode(ROOM_CODE_LENGTH);
export const parseRoomCode = (input: string) => parseCode(input, ROOM_CODE_LENGTH);
