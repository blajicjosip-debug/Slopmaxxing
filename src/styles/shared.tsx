import React from 'react';
import {Img} from 'remotion';
import {Video} from '@remotion/media';
import {asset} from '../lib/assets';
import {rand} from '../lib/math';
import type {Media} from '../project/schema';

/**
 * Rules for everything under src/styles (checked by scripts/verify-styles.mjs, see docs/SPEC.md):
 *  - images only via <Img>/<MediaView> (CSS background-image: url() is drawn wrong)
 *  - no mix-blend-mode multiply, no filter: url(#…), no clip-path: url(#…), no backdrop-filter,
 *    no conic/repeating gradients, no mask-image: url(svg) (throws)
 *  - shadows of non-rectangular shapes: draw an offset copy of the shape, not filter: drop-shadow
 *  - randomness only via rand(seed) so preview and render are identical
 */

export const MediaView: React.FC<{media: Media; mode: 'preview' | 'render'; style?: React.CSSProperties}> = ({media, mode, style}) => {
	const src = asset(mode === 'preview' && media.previewSrc ? media.previewSrc : media.src);
	const pos = `${Math.round((media.focus ?? 0.5) * 100)}% 50%`;
	const st: React.CSSProperties = {width: '100%', height: '100%', objectFit: 'cover', objectPosition: pos, display: 'block', ...style};
	if (media.type === 'video') {
		return <Video src={src} muted trimBefore={Math.round((media.from ?? 0) * 30)} style={st} />;
	}
	return <Img src={src} style={st} />;
};

/** Jagged paper edge as polygon points (deterministic). */
export const tornPoints = (w: number, h: number, seed: string, amp = 9, step = 16) => {
	const pts: string[] = [];
	const n = Math.max(2, Math.round(w / step)), m = Math.max(2, Math.round(h / step));
	const j = (k: string) => (rand(seed + k) - 0.5) * amp;
	for (let i = 0; i <= n; i++) pts.push(`${(i / n) * w},${j('t' + i)}`);
	for (let i = 0; i <= m; i++) pts.push(`${w + j('r' + i)},${(i / m) * h}`);
	for (let i = n; i >= 0; i--) pts.push(`${(i / n) * w},${h + j('b' + i)}`);
	for (let i = m; i >= 0; i--) pts.push(`${j('l' + i)},${(i / m) * h}`);
	return pts.join(' ');
};

/** Same jagged outline as a CSS clip-path polygon (percentages), for clipping photos. */
export const tornClip = (seed: string, amp = 1.4, n = 18) => {
	const j = (k: string) => (rand(seed + k) - 0.5) * amp;
	const p: string[] = [];
	for (let i = 0; i <= n; i++) p.push(`${(i / n) * 100}% ${1 + j('t' + i)}%`);
	for (let i = 0; i <= n; i++) p.push(`${99 + j('r' + i)}% ${(i / n) * 100}%`);
	for (let i = n; i >= 0; i--) p.push(`${(i / n) * 100}% ${99 + j('b' + i)}%`);
	for (let i = n; i >= 0; i--) p.push(`${1 + j('l' + i)}% ${(i / n) * 100}%`);
	return `polygon(${p.join(',')})`;
};

/** Split scene text into words / lines. "/" or a newline forces a line break. */
export const lines = (text: string) => text.split(/\s*(?:\/|\n)\s*/).filter(Boolean);
export const words = (text: string) => text.replace(/\//g, ' ').split(/\s+/).filter(Boolean);

/** Font size so `text` fits `maxW` px in one line (rough average glyph width). */
export const fitSize = (text: string, maxW: number, glyph = 0.62, min = 40, max = 400) =>
	Math.max(min, Math.min(max, maxW / Math.max(1, text.length * glyph)));
