import type { CSSProperties } from 'react';
import type { GameEntry } from '@/platform/registry/types';

/** Los colores de un juego como variables CSS, para su página, su menú y su tarjeta. */
export const worldStyle = ({ world, accent }: GameEntry) =>
  ({ '--paper': world.paper, '--ink': world.ink, '--primary': world.primary, '--on-primary': world.onPrimary, '--accent': accent }) as CSSProperties;
