import type React from 'react';
import type {FontId} from '../lib/fonts';
import type {Scene, Word} from '../project/schema';

export type Palette = {bg: string; fg: string; accent: string; [k: string]: string};

/** What every layout receives. `t` is seconds since the scene started (may run past duration during the next transition). */
export type SceneProps = {
	scene: Scene;
	t: number;
	duration: number;
	palette: Palette;
	/** 'preview' uses scene.media.previewSrc when present. */
	mode: 'preview' | 'render';
};

export type CaptionProps = {
	/** The words of the current phrase, with the active index. */
	words: Word[];
	active: number;
	/** Seconds since this phrase started. */
	t: number;
	y: number;
	font?: string;
	palette: Palette;
};

export type LayoutDef = {
	id: string;
	label: string;
	/** Short hint for the AI agent: when to use it and what `text` means. */
	hint: string;
	component: React.FC<SceneProps>;
};

export type StylePack = {
	id: string;
	name: string;
	/** Free packs are available without Pro. */
	tier: 'free' | 'pro';
	description: string;
	palette: Palette;
	/** Alternative palettes for the "Druga boja" button. */
	palettes: Palette[];
	fonts: FontId[];
	defaultFont: FontId;
	layouts: Record<string, LayoutDef>;
	Caption: React.FC<CaptionProps>;
	/** Words per caption phrase. */
	captionChunk: number;
};
