import {collagePack} from './collage';
import {kineticPack} from './kinetic';
import type {StylePack} from './types';

export const PACKS: Record<string, StylePack> = {
	[collagePack.id]: collagePack,
	[kineticPack.id]: kineticPack,
};
export const getPack = (id: string | undefined): StylePack => PACKS[id ?? ''] ?? collagePack;
