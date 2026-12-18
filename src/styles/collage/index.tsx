import React from 'react';
import {AbsoluteFill, Img} from 'remotion';
import {asset} from '../../lib/assets';
import {ff, type FontId} from '../../lib/fonts';
import {clamp01, lerp, rand, stepT} from '../../lib/math';
import {MediaView, fitSize, lines, tornClip, tornPoints, words} from '../shared';
import type {CaptionProps, Palette, SceneProps, StylePack} from '../types';

/**
 * Paper collage: halftone cut-outs, torn edges, masking tape, stop-motion at 12 fps.
 * Base palette from the Croatia Explained tests.
 */
export const COLLAGE: Palette = {bg: '#2747c9', fg: '#151311', accent: '#d63a2f', cream: '#f0e8d6', mustard: '#e9a92b', kraft: '#c9a77c'};

const st = (t: number) => stepT(t, 12);
/** Paper lands: oversized → slight undershoot → settle, stepped. */
const land = (t: number, at: number, d = 0.33) => {
	if (t < at) return 0;
	const x = clamp01((st(t) - at) / d);
	return x < 0.5 ? lerp(x, [0, 0.5], [1.45, 0.94]) : lerp(x, [0.5, 1], [0.94, 1]);
};
/** Hand-held jitter that changes 12× a second. */
const jit = (t: number, seed: string, amp = 1) => {
	const s = Math.floor(t * 12);
	return {x: (rand(`${seed}x${s}`) - 0.5) * 5 * amp, y: (rand(`${seed}y${s}`) - 0.5) * 5 * amp, r: (rand(`${seed}r${s}`) - 0.5) * 0.9 * amp};
};
const font = (p: SceneProps, d: FontId) => ff(p.scene.font as FontId | undefined, d);
const col = (p: SceneProps) => ({...p.palette, ...Object.fromEntries(Object.entries(p.scene.colors ?? {}).filter(([, v]) => v))}) as Palette;

/** Paper strip with torn edges and a hard offset shadow (a second polygon, not a CSS filter). */
const Strip: React.FC<{w: number; h: number; seed: string; color: string; children?: React.ReactNode; shadow?: boolean}> = ({w, h, seed, color, children, shadow = true}) => (
	<div style={{position: 'relative', width: w, height: h}}>
		<svg width={w + 20} height={h + 24} style={{position: 'absolute', left: 0, top: 0, overflow: 'visible'}}>
			{shadow && <polygon points={tornPoints(w, h, seed)} fill="rgba(10,12,30,.28)" transform="translate(7 10)" />}
			<polygon points={tornPoints(w, h, seed)} fill={color} />
		</svg>
		<div style={{position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>{children}</div>
	</div>
);

const Tape: React.FC<{x: number; y: number; r: number; w?: number}> = ({x, y, r, w = 170}) => (
	<div
		style={{
			position: 'absolute',
			left: x - w / 2,
			top: y - 24,
			width: w,
			height: 48,
			transform: `rotate(${r}deg)`,
			background: 'rgba(240,226,190,.85)',
			boxShadow: '0 2px 4px rgba(0,0,0,.18)',
			clipPath: 'polygon(0 8%,4% 0,8% 10%,12% 0,100% 0,96% 12%,100% 25%,96% 40%,100% 55%,96% 70%,100% 85%,96% 100%,0 100%,4% 85%,0 70%,4% 55%,0 40%,4% 25%)',
		}}
	/>
);

/** Paper texture: semi-transparent grain image on top (normal blend — multiply does not render). */
const Grain: React.FC<{o?: number}> = ({o = 0.5}) => (
	<AbsoluteFill style={{pointerEvents: 'none'}}>
		<Img src={asset('media/grain-a.webp')} style={{width: '100%', height: '100%', opacity: o}} />
	</AbsoluteFill>
);

/** Halftone dot field (SVG pattern renders 1:1). */
const Dots: React.FC<{color: string; x: number; y: number; w: number; h: number; r?: number; gap?: number; o?: number}> = ({color, x, y, w, h, r = 5, gap = 18, o = 1}) => (
	<svg width={w} height={h} style={{position: 'absolute', left: x, top: y, opacity: o}}>
		<defs>
			<pattern id={`d${color.slice(1)}${gap}${r}`} width={gap} height={gap} patternUnits="userSpaceOnUse">
				<circle cx={gap / 2} cy={gap / 2} r={r} fill={color} />
			</pattern>
		</defs>
		<rect width={w} height={h} fill={`url(#d${color.slice(1)}${gap}${r})`} />
	</svg>
);

// ─── Layouts ────────────────────────────────────────────────────────────────

/** Hook: every word lands on its own torn strip, one per ~0.4 s. Last word in the accent. */
const Hook: React.FC<SceneProps> = (p) => {
	const c = col(p);
	const ws = words(p.scene.text);
	const gap = Math.min(0.45, (p.duration * 0.7) / Math.max(1, ws.length));
	const f = font(p, 'archivo');
	let y = 330;
	return (
		<AbsoluteFill style={{background: c.bg}}>
			<Dots color={c.cream} x={640} y={80} w={380} h={300} r={4} gap={20} o={0.35} />
			<Dots color={c.cream} x={40} y={1500} w={320} h={300} r={4} gap={20} o={0.35} />
			{ws.map((w, i) => {
				const at = i * gap;
				const k = land(p.t, at);
				const last = i === ws.length - 1;
				const size = Math.min(150, fitSize(w, 820, 0.72));
				const sw = Math.min(980, w.length * size * 0.72 + 90);
				const sh = size * 1.3;
				const x = Math.max(40, Math.min(1040 - sw, 540 - sw / 2 + (rand(`${p.scene.id}hx${i}`) - 0.5) * 120));
				const r = (rand(`${p.scene.id}hr${i}`) - 0.5) * 9;
				const top = y;
				y += sh + 18;
				if (k === 0) return null;
				const j = jit(p.t, `${p.scene.id}${i}`);
				return (
					<div key={i} style={{position: 'absolute', left: x + j.x, top: top + j.y, transform: `rotate(${r + j.r}deg) scale(${k})`}}>
						<Strip w={sw} h={sh} seed={`${p.scene.id}s${i}`} color={last ? c.accent : c.cream}>
							<span style={{fontFamily: f, fontSize: size, color: last ? c.cream : c.fg, lineHeight: 1, textTransform: 'uppercase', marginTop: size * 0.08}}>{w}</span>
						</Strip>
						{i === 0 && <Tape x={sw * 0.15} y={4} r={-14} w={150} />}
					</div>
				);
			})}
			{p.scene.sub && p.t > ws.length * gap && (
				<div style={{position: 'absolute', left: 90, right: 90, top: Math.min(y + 40, 1500), fontFamily: ff('caveat', 'caveat'), fontSize: 76, color: c.cream, transform: `rotate(-3deg)`}}>{p.scene.sub}</div>
			)}
			<Grain />
		</AbsoluteFill>
	);
};

/** Photo: halftone cut-out on torn paper, taped down, stepped push-in; label strip. */
const Photo: React.FC<SceneProps> = (p) => {
	const c = col(p);
	const k = land(p.t, 0, 0.42);
	const j = jit(p.t, p.scene.id, p.scene.tempo === 'fast' ? 2.2 : 1);
	const zoom = 1 + 0.08 * clamp01(st(p.t) / Math.max(1, p.duration));
	const W = 900, H = 1180;
	const label = p.scene.text;
	const lk = land(p.t, 0.45);
	return (
		<AbsoluteFill style={{background: c.kraft ?? c.cream}}>
			<Dots color={c.fg} x={0} y={0} w={1080} h={1920} r={2.2} gap={14} o={0.12} />
			<div style={{position: 'absolute', left: 90 + j.x, top: 300 + j.y, transform: `rotate(${-2.5 + j.r}deg) scale(${k})`}}>
				<Strip w={W} h={H} seed={`${p.scene.id}bk`} color={c.cream}>
					<div style={{position: 'absolute', left: 26, top: 26, width: W - 52, height: H - 52, overflow: 'hidden', clipPath: tornClip(p.scene.id, 1.2)}}>
						{p.scene.media ? (
							<MediaView media={p.scene.media} mode={p.mode} style={{transform: `scale(${zoom})`}} />
						) : (
							<AbsoluteFill style={{background: c.bg}} />
						)}
					</div>
				</Strip>
				<Tape x={110} y={10} r={-28} />
				<Tape x={W - 110} y={H - 6} r={-24} />
			</div>
			{label && lk > 0 && (
				<div style={{position: 'absolute', left: 60, top: 1290, transform: `rotate(${2 + jit(p.t, p.scene.id + 'l').r}deg) scale(${lk})`, transformOrigin: 'left center'}}>
					<Strip w={Math.min(960, label.length * 44 + 80)} h={110} seed={`${p.scene.id}lb`} color={c.mustard ?? c.accent}>
						<span style={{fontFamily: font(p, 'courier'), fontSize: 64, color: c.fg, textTransform: 'uppercase'}}>{label}</span>
					</Strip>
				</div>
			)}
			{p.scene.sub && lk > 0 && (
				<div style={{position: 'absolute', left: 90, top: 1420, fontFamily: ff('caveat', 'caveat'), fontSize: 70, color: c.fg, transform: 'rotate(-2deg)'}}>{p.scene.sub}</div>
			)}
			<Grain />
		</AbsoluteFill>
	);
};

/** Fact: one big number or short phrase on the accent field, a hand-drawn ring is drawn around it. */
const Fact: React.FC<SceneProps> = (p) => {
	const c = col(p);
	const k = land(p.t, 0.05, 0.3);
	const ls = lines(p.scene.text);
	const big = ls[0] ?? '';
	const rest = ls.slice(1).join(' ');
	const size = fitSize(big, 860, 0.7, 120, 360);
	const draw = clamp01((st(p.t) - 0.35) / 0.5);
	const j = jit(p.t, p.scene.id);
	return (
		<AbsoluteFill style={{background: c.accent}}>
			<Dots color={c.fg} x={0} y={1180} w={1080} h={740} r={6} gap={22} o={0.22} />
			<div style={{position: 'absolute', left: 0, right: 0, top: 620, textAlign: 'center', transform: `translate(${j.x}px, ${j.y}px) rotate(${-3 + j.r}deg) scale(${k})`}}>
				<span style={{fontFamily: font(p, 'archivo'), fontSize: size, color: c.cream, lineHeight: 1, textShadow: `10px 10px 0 ${c.fg}`}}>{big}</span>
			</div>
			<svg width={1080} height={1920} style={{position: 'absolute', inset: 0}}>
				<path
					d="M 170 760 C 120 560, 520 470, 860 560 C 1010 610, 1000 900, 760 960 C 520 1020, 150 980, 150 800 C 150 700, 260 600, 380 590"
					stroke={c.mustard ?? c.cream}
					strokeWidth={16}
					strokeLinecap="round"
					fill="none"
					pathLength={1}
					strokeDasharray="1 1"
					strokeDashoffset={1 - draw}
				/>
			</svg>
			{rest && p.t > 0.5 && (
				<div style={{position: 'absolute', left: 80, right: 80, top: 1100, textAlign: 'center', fontFamily: ff('caveat', 'caveat'), fontSize: 84, color: c.cream, lineHeight: 1.05}}>{rest}</div>
			)}
			<Grain />
		</AbsoluteFill>
	);
};

/** Hold: the calm before the hit. Almost empty cream page, small italic line, barely moves. */
const Hold: React.FC<SceneProps> = (p) => {
	const c = col(p);
	const o = clamp01(st(p.t) / 0.4);
	return (
		<AbsoluteFill style={{background: c.cream}}>
			<div style={{position: 'absolute', left: 120, right: 120, top: 860, textAlign: 'center', fontFamily: font(p, 'serifIt'), fontSize: 88, lineHeight: 1.05, color: c.fg, opacity: o}}>{p.scene.text}</div>
			<Grain o={0.65} />
		</AbsoluteFill>
	);
};

/** Split: two cut-outs (top media + bottom solid) torn apart, a label in the gap. */
const Split: React.FC<SceneProps> = (p) => {
	const c = col(p);
	const open = lerp(st(p.t), [0, 0.5], [0, 1], (x) => 1 - (1 - x) ** 3);
	const j = jit(p.t, p.scene.id, 0.8);
	return (
		<AbsoluteFill style={{background: c.fg}}>
			<div style={{position: 'absolute', left: 0, top: -open * 120, width: 1080, height: 980, clipPath: `polygon(0 0,100% 0,100% 92%,${tornEdge(p.scene.id + 'a')}0 96%)`}}>
				{p.scene.media ? <MediaView media={p.scene.media} mode={p.mode} /> : <AbsoluteFill style={{background: c.bg}} />}
			</div>
			<div style={{position: 'absolute', left: 0, top: 940 + open * 120, width: 1080, height: 980, background: c.bg, clipPath: `polygon(0 4%,${tornEdge(p.scene.id + 'b', 4, true)}100% 6%,100% 100%,0 100%)`}}>
				<Dots color={c.cream} x={0} y={0} w={1080} h={980} r={5} gap={20} o={0.3} />
			</div>
			<div style={{position: 'absolute', left: 0, right: 0, top: 880, display: 'flex', justifyContent: 'center', transform: `translate(${j.x}px,${j.y}px) rotate(${-2 + j.r}deg) scale(${land(p.t, 0.3)})`}}>
				<Strip w={Math.min(1000, p.scene.text.length * fitSize(p.scene.text, 880, 0.74, 40, 84) * 0.74 + 90)} h={150} seed={p.scene.id + 'st'} color={c.cream}>
					<span style={{fontFamily: font(p, 'archivo'), fontSize: fitSize(p.scene.text, 880, 0.74, 40, 84), whiteSpace: 'nowrap', color: c.fg, textTransform: 'uppercase'}}>{p.scene.text}</span>
				</Strip>
			</div>
			<Grain />
		</AbsoluteFill>
	);
};
/** Torn horizontal edge as polygon points, left→right (or right→left). */
const tornEdge = (seed: string, base = 94, reverse = false) => {
	const pts = Array.from({length: 24}, (_, i) => `${(i / 23) * 100}% ${base + (rand(seed + i) - 0.5) * 4}%`);
	return (reverse ? pts : pts.reverse()).join(',') + ',';
};

// ─── Captions ───────────────────────────────────────────────────────────────

const Caption: React.FC<CaptionProps> = ({words: ws, active, t, y, font: fid, palette}) => {
	const k = land(t, 0, 0.25);
	return (
		<div style={{position: 'absolute', left: 60, right: 60, top: y * 1920 - 80, display: 'flex', justifyContent: 'center'}}>
			<div style={{transform: `rotate(-1.5deg) scale(${k})`, display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '6px 14px', padding: '18px 28px', background: palette.cream ?? '#f0e8d6', boxShadow: `8px 10px 0 rgba(10,12,30,.35)`}}>
				{ws.map((w, i) => (
					<span key={i} style={{fontFamily: ff(fid as FontId | undefined, 'archivo'), fontSize: 66, lineHeight: 1.1, textTransform: 'uppercase', color: palette.fg, background: i === active ? (palette.mustard ?? palette.accent) : 'transparent', padding: '0 8px'}}>
						{w.text}
					</span>
				))}
			</div>
		</div>
	);
};

export const collagePack: StylePack = {
	id: 'collage',
	name: 'Papirnati kolaž',
	tier: 'free',
	description: 'Halftone izrezi, poderani rubovi, ljepljiva traka, stop-motion 12 fps. Topao, ručno rađen dojam.',
	palette: COLLAGE,
	palettes: [
		COLLAGE,
		{bg: '#151311', fg: '#151311', accent: '#e9a92b', cream: '#f0e8d6', mustard: '#d63a2f', kraft: '#d8c3a0'},
		{bg: '#d63a2f', fg: '#151311', accent: '#2747c9', cream: '#f0e8d6', mustard: '#e9a92b', kraft: '#e6d8bd'},
	],
	fonts: ['archivo', 'courier', 'caveat', 'serifIt', 'marker', 'bebas'],
	defaultFont: 'archivo',
	captionChunk: 3,
	Caption,
	layouts: {
		hook: {id: 'hook', label: 'Udica', hint: 'Prve 3 s. Kratka rečenica (do 6 riječi); svaka riječ padne na svoj papirić, zadnja u boji naglaska. sub = rukom pisan dodatak.', component: Hook},
		photo: {id: 'photo', label: 'Fotografija', hint: 'Slika ili snimka (media) zalijepljena trakom; text = kratka oznaka (do 4 riječi), sub = rukopis.', component: Photo},
		fact: {id: 'fact', label: 'Činjenica', hint: 'Veliki broj ili 1–2 riječi, oko njega se nacrta krug. "/" odvaja veliki dio od objašnjenja.', component: Fact},
		split: {id: 'split', label: 'Rascjep', hint: 'Slika gore, boja dolje, papir se razdvaja; text = kratka poruka u sredini. Za kontrast/obrat.', component: Split},
		hold: {id: 'hold', label: 'Tišina', hint: 'Trenutak mira prije udarca: kratka rečenica, gotovo prazna stranica. 0,8–1,5 s.', component: Hold},
	},
};
