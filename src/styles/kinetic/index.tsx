import React from 'react';
import {AbsoluteFill} from 'remotion';
import {ff, type FontId} from '../../lib/fonts';
import {clamp01, easeOut, lerp, rand} from '../../lib/math';
import {MediaView, fitSize, lines, words} from '../shared';
import type {CaptionProps, Palette, SceneProps, StylePack} from '../types';

/**
 * Kinetic typography: type IS the picture. Smooth 30 fps, hard cuts between beats,
 * near-black ground, one accent colour, fonts can change per scene.
 */
export const KINETIC: Palette = {bg: '#0e0e0e', fg: '#f4f1ea', accent: '#e9a92b', dim: '#5a5650'};

const font = (p: SceneProps, d: FontId) => ff(p.scene.font as FontId | undefined, d);
const col = (p: SceneProps) => ({...p.palette, ...Object.fromEntries(Object.entries(p.scene.colors ?? {}).filter(([, v]) => v))}) as Palette;
/** Overshoot snap 0→1 over d seconds. */
const snap = (t: number, d = 0.18) => 1.16 - 0.16 * easeOut(clamp01(t / d));

/** Punch: one huge word per beat, hard cut each beat. Beat length follows tempo. Last word in accent. */
const Punch: React.FC<SceneProps> = (p) => {
	const c = col(p);
	const ws = words(p.scene.text);
	const beat = Math.max(0.22, Math.min(0.6, p.duration / Math.max(1, ws.length)));
	const i = Math.min(ws.length - 1, Math.floor(p.t / beat));
	const w = ws[i] ?? '';
	const lt = p.t - i * beat;
	const last = i === ws.length - 1;
	const size = fitSize(w, 940, 0.5, 120, 520);
	const s = 1.12 - 0.12 * easeOut(clamp01(lt / 0.25));
	const flip = rand(p.scene.id + i) > 0.5;
	const invert = p.scene.tempo === 'hit' && last;
	return (
		<AbsoluteFill style={{background: invert ? c.accent : c.bg, alignItems: 'center', justifyContent: 'center'}}>
			<div
				style={{
					fontFamily: font(p, 'anton'),
					fontSize: size,
					lineHeight: 0.9,
					textTransform: 'uppercase',
					color: invert ? c.bg : last ? c.accent : c.fg,
					transform: `scale(${s}) rotate(${flip ? -2 : 2}deg)`,
					whiteSpace: 'nowrap',
				}}
			>
				{w}
			</div>
			{p.scene.sub && last && (
				<div style={{position: 'absolute', bottom: 520, fontFamily: ff('serifIt', 'serifIt'), fontSize: 72, color: invert ? c.bg : c.fg, opacity: clamp01(lt / 0.2)}}>{p.scene.sub}</div>
			)}
		</AbsoluteFill>
	);
};

/** Stack: lines ("/" separated) slide in from alternating sides and stack; every other line in italic serif. */
const Stack: React.FC<SceneProps> = (p) => {
	const c = col(p);
	const ls = lines(p.scene.text);
	const gap = Math.min(0.5, (p.duration * 0.75) / Math.max(1, ls.length));
	const sizes = ls.map((l, i) => (i % 2 ? Math.min(150, fitSize(l, 900, 0.45)) : Math.min(230, fitSize(l, 920, 0.5))));
	const total = sizes.reduce((a, s) => a + s * 0.98, 0);
	let y = 960 - total / 2;
	return (
		<AbsoluteFill style={{background: c.bg}}>
			{ls.map((l, i) => {
				const at = i * gap;
				const k = easeOut(clamp01((p.t - at) / 0.28));
				const from = i % 2 ? 1 : -1;
				const top = y;
				y += sizes[i] * 0.98;
				if (p.t < at) return null;
				const serif = i % 2 === 1;
				return (
					<div
						key={i}
						style={{
							position: 'absolute',
							left: 0,
							right: 0,
							top,
							textAlign: 'center',
							fontFamily: serif ? ff('serifIt', 'serifIt') : font(p, 'anton'),
							fontSize: sizes[i],
							lineHeight: 0.98,
							textTransform: serif ? 'none' : 'uppercase',
							color: i === ls.length - 1 ? c.accent : c.fg,
							transform: `translateX(${(1 - k) * from * 1100}px)`,
							whiteSpace: 'nowrap',
						}}
					>
						{l}
					</div>
				);
			})}
		</AbsoluteFill>
	);
};

/** Count: a number counts up fast and lands; the label under it types on. "1200/islands" */
const Count: React.FC<SceneProps> = (p) => {
	const c = col(p);
	const [num = '0', ...rest] = lines(p.scene.text);
	const m = /^([^\d-]*)(-?[\d.,]+)(.*)$/.exec(num);
	const target = m ? parseFloat(m[2].replace(/,/g, '')) : 0;
	const k = easeOut(clamp01(p.t / Math.min(1.2, p.duration * 0.6)));
	const decimals = m && m[2].includes('.') ? m[2].split('.')[1].length : 0;
	const shown = m ? `${m[1]}${(target * k).toLocaleString('en-US', {minimumFractionDigits: decimals, maximumFractionDigits: decimals})}${m[3]}` : num;
	const label = rest.join(' ');
	const chars = Math.floor(clamp01((p.t - 0.5) / 0.6) * label.length);
	const size = fitSize(num, 960, 0.5, 160, 480);
	const land = k >= 1 ? 1 : 0.96;
	return (
		<AbsoluteFill style={{background: c.bg}}>
			<div style={{position: 'absolute', left: 0, right: 0, top: 960 - size * 0.7, textAlign: 'center', fontFamily: font(p, 'bebas'), fontSize: size, lineHeight: 1, color: c.accent, transform: `scale(${land})`}}>{shown}</div>
			<div style={{position: 'absolute', left: 540 - 300, top: 960 + size * 0.32, width: 600 * k, height: 12, background: c.fg}} />
			<div style={{position: 'absolute', left: 80, right: 80, top: 960 + size * 0.32 + 50, textAlign: 'center', fontFamily: ff('inter', 'inter'), fontSize: 64, color: c.fg, textTransform: 'uppercase', letterSpacing: 4}}>{label.slice(0, chars)}</div>
		</AbsoluteFill>
	);
};

/** Reveal: each line is wiped on by an accent block (clip-path inset), over optional media. */
const Reveal: React.FC<SceneProps> = (p) => {
	const c = col(p);
	const ls = lines(p.scene.text);
	const size = Math.min(170, ...ls.map((l) => fitSize(l, 920, 0.5)));
	const top0 = 960 - (ls.length * size * 1.1) / 2;
	return (
		<AbsoluteFill style={{background: c.bg}}>
			{p.scene.media && (
				<AbsoluteFill style={{opacity: 0.45, transform: `scale(${1.05 + 0.04 * clamp01(p.t / p.duration)})`}}>
					<MediaView media={p.scene.media} mode={p.mode} style={{filter: 'grayscale(1) contrast(1.2)'}} />
				</AbsoluteFill>
			)}
			{ls.map((l, i) => {
				const at = 0.15 + i * 0.35;
				const a = clamp01((p.t - at) / 0.22); // block grows
				const b = clamp01((p.t - at - 0.22) / 0.22); // block leaves, text stays
				const top = top0 + i * size * 1.1;
				const w = Math.min(1040, l.length * size * 0.56 + 80);
				const x0 = 540 - w / 2;
				const shown = b > 0 ? 1 : a;
				return (
					<div key={i} style={{position: 'absolute', left: 0, width: 1080, top, height: size * 1.05}}>
						{/* text spans the full width so nothing is cut; the clip follows the accent block */}
						<div style={{position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: font(p, 'anton'), fontSize: size, lineHeight: 1, color: c.fg, textTransform: 'uppercase', whiteSpace: 'nowrap', clipPath: `inset(0 ${Math.max(0, 1080 - (x0 + shown * w))}px 0 0)`, opacity: shown > 0 ? 1 : 0}}>
							{l}
						</div>
						<div style={{position: 'absolute', left: x0, width: w, top: 0, bottom: 0, background: c.accent, clipPath: `inset(0 ${(1 - a) * 100}% 0 ${b * 100}%)`}} />
					</div>
				);
			})}
		</AbsoluteFill>
	);
};

/** Hold: a beat of near-silence; one small line slowly growing. */
const Hold: React.FC<SceneProps> = (p) => {
	const c = col(p);
	return (
		<AbsoluteFill style={{background: c.bg, alignItems: 'center', justifyContent: 'center'}}>
			<div style={{fontFamily: font(p, 'serifIt'), fontSize: 90, color: c.fg, opacity: lerp(p.t, [0, 0.35], [0, 1]), transform: `scale(${1 + 0.05 * clamp01(p.t / p.duration)})`, textAlign: 'center', padding: '0 120px', lineHeight: 1.05}}>
				{p.scene.text}
			</div>
		</AbsoluteFill>
	);
};

const Caption: React.FC<CaptionProps> = ({words: ws, active, t, y, font: fid, palette}) => {
	const w = ws[active] ?? ws[0];
	if (!w) return null;
	const lt = t - (w.start - ws[0].start);
	return (
		<div style={{position: 'absolute', left: 0, right: 0, top: y * 1920 - 70, textAlign: 'center'}}>
			<span style={{display: 'inline-block', fontFamily: ff(fid as FontId | undefined, 'anton'), fontSize: 110, lineHeight: 1, textTransform: 'uppercase', color: palette.fg, WebkitTextStroke: `4px ${palette.bg}`, textShadow: `0 8px 0 ${palette.bg}`, transform: `scale(${snap(lt)})`}}>
				{w.text}
			</span>
		</div>
	);
};

export const kineticPack: StylePack = {
	id: 'kinetic',
	name: 'Kinetička tipografija',
	tier: 'free',
	description: 'Tekst je slika: velike riječi u ritmu glasa, tvrdi rezovi, tamna podloga i jedna boja naglaska.',
	palette: KINETIC,
	palettes: [KINETIC, {bg: '#f4f1ea', fg: '#0e0e0e', accent: '#d63a2f', dim: '#bdb6aa'}, {bg: '#2747c9', fg: '#f4f1ea', accent: '#e9a92b', dim: '#8796d8'}],
	fonts: ['anton', 'bebas', 'archivo', 'serifIt', 'inter', 'marker'],
	defaultFont: 'anton',
	captionChunk: 1,
	Caption,
	layouts: {
		punch: {id: 'punch', label: 'Udarac', hint: 'Riječ po riječ, jedna golema riječ po taktu. Za udicu i udarce. tempo "hit" na zadnjoj riječi okrene boje.', component: Punch},
		stack: {id: 'stack', label: 'Slaganje', hint: 'Retci odvojeni "/" ulijeću s izmjeničnih strana; svaki drugi kurzivom.', component: Stack},
		count: {id: 'count', label: 'Brojač', hint: 'Broj koji odbroji pa oznaka: "1,244/otoka". Za brojke i činjenice.', component: Count},
		reveal: {id: 'reveal', label: 'Otkrivanje', hint: 'Retci ("/") se otkrivaju trakom boje; može imati media u pozadini (crno-bijelo).', component: Reveal},
		hold: {id: 'hold', label: 'Tišina', hint: 'Trenutak mira: jedna kratka rečenica, sporo raste. 0,8–1,5 s.', component: Hold},
	},
};
