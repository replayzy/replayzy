/** Avatares: una cara dibujada por código. El id es lo único que se guarda. */
export const AVATARS = [
  { id: 'cian', color: '#1ad4f5', eyes: 'round', mouth: 'smile' },
  { id: 'coral', color: '#ff3b5c', eyes: 'wink', mouth: 'grin' },
  { id: 'violeta', color: '#a06bff', eyes: 'sleepy', mouth: 'smile' },
  { id: 'lima', color: '#9be564', eyes: 'round', mouth: 'open' },
  { id: 'sol', color: '#ffb52e', eyes: 'shades', mouth: 'grin' },
  { id: 'chicle', color: '#ff7ac6', eyes: 'wink', mouth: 'open' },
  { id: 'menta', color: '#35d69b', eyes: 'cyclops', mouth: 'smile' },
  { id: 'azul', color: '#4d7cff', eyes: 'cyclops', mouth: 'grin' },
] as const;

export type AvatarSpec = (typeof AVATARS)[number];

export const getAvatar = (id: string): AvatarSpec => AVATARS.find((avatar) => avatar.id === id) ?? AVATARS[0];
