import React from 'react';
import {AbsoluteFill, Img} from 'remotion';
import {asset} from '../lib/assets';
import {ensureFonts} from '../lib/fonts';

/**
 * Effects lab: one tile per CSS/SVG technique. scripts/verify-styles.mjs renders
 * this composition with @remotion/web-renderer and compares every tile with the
 * live DOM (the preview). The result is the "allowed effects" list in docs/SPEC.md.
 */
type Effect = {id: string; label: string; el: () => React.ReactNode};

const C = {blue: '#2747c9', cream: '#f0e8d6', ink: '#151311', red: '#d63a2f', mustard: '#e9a92b'};
const box: React.CSSProperties = {position: 'absolute', left: 45, top: 40, width: 180, height: 130};
const word = (extra: React.CSSProperties = {}): React.CSSProperties => ({
	fontFamily: '"Archivo Black"',
	fontSize: 54,
	color: C.ink,
	position: 'absolute',
	left: 20,
	top: 60,
	...extra,
});
const torn = (w: number, h: number, amp = 10) => {
	const p: string[] = [];
	const r = (i: number) => (Math.sin(i * 12.9898) * 43758.5453) % 1;
	for (let i = 0; i <= 12; i++) p.push(`${(i / 12) * w},${r(i) * amp}`);
	for (let i = 0; i <= 8; i++) p.push(`${w + r(i + 40) * amp},${(i / 8) * h}`);
	for (let i = 12; i >= 0; i--) p.push(`${(i / 12) * w},${h + r(i + 80) * amp}`);
	for (let i = 8; i >= 0; i--) p.push(`${r(i + 120) * amp},${(i / 8) * h}`);
	return p.join(' ');
};

export const EFFECTS: Effect[] = [
	{id: 'solid-radius', label: 'border-radius', el: () => <div style={{...box, background: C.red, borderRadius: 30}} />},
	{id: 'border', label: 'border solid/dashed', el: () => <div style={{...box, border: `8px dashed ${C.ink}`, outline: `6px solid ${C.red}`}} />},
	{id: 'linear-gradient', label: 'linear-gradient', el: () => <div style={{...box, background: `linear-gradient(135deg, ${C.blue}, ${C.mustard})`}} />},
	{id: 'radial-gradient', label: 'radial-gradient', el: () => <div style={{...box, background: `radial-gradient(circle at 30% 40%, ${C.mustard}, ${C.red} 60%, ${C.ink})`}} />},
	{id: 'repeating-gradient', label: 'repeating-linear-gradient', el: () => <div style={{...box, background: `repeating-linear-gradient(45deg, ${C.ink} 0 10px, ${C.cream} 10px 22px)`}} />},
	{id: 'conic-gradient', label: 'conic-gradient', el: () => <div style={{...box, background: `conic-gradient(${C.red}, ${C.mustard}, ${C.blue}, ${C.red})`}} />},
	{id: 'box-shadow', label: 'box-shadow', el: () => <div style={{...box, background: C.cream, boxShadow: `14px 14px 0 ${C.ink}, 0 20px 30px rgba(0,0,0,.4)`}} />},
	{id: 'text-shadow', label: 'text-shadow', el: () => <div style={word({color: C.mustard, textShadow: `5px 5px 0 ${C.ink}`})}>HIT</div>},
	{id: 'text-stroke', label: '-webkit-text-stroke', el: () => <div style={word({color: 'transparent', WebkitTextStroke: `3px ${C.ink}`})}>HIT</div>},
	{id: 'transform', label: 'transform rotate/scale', el: () => <div style={{...box, background: C.blue, transform: 'rotate(-12deg) scale(0.85)'}} />},
	{id: 'opacity', label: 'opacity', el: () => <div style={{...box, background: C.red, opacity: 0.4}} />},
	{id: 'clip-polygon', label: 'clip-path: polygon()', el: () => <div style={{...box, background: C.red, clipPath: 'polygon(0 10%, 100% 0, 92% 100%, 6% 88%)'}} />},
	{id: 'clip-inset', label: 'clip-path: inset()', el: () => <div style={{...box, background: C.blue, clipPath: 'inset(10% 20% 15% 5% round 20px)'}} />},
	{id: 'clip-url', label: 'clip-path: url(#svg)', el: () => (
		<>
			<svg width={0} height={0} style={{position: 'absolute'}}>
				<defs>
					<clipPath id="labclip">
						<circle cx={90} cy={65} r={60} />
					</clipPath>
				</defs>
			</svg>
			<div style={{...box, background: C.mustard, clipPath: 'url(#labclip)'}} />
		</>
	)},
	{id: 'mask-gradient', label: 'mask-image gradient', el: () => <div style={{...box, background: C.blue, maskImage: 'linear-gradient(to right, black, transparent)', WebkitMaskImage: 'linear-gradient(to right, black, transparent)'}} />},
	{id: 'filter-drop-shadow', label: 'filter: drop-shadow', el: () => (
		<div style={{...box, filter: `drop-shadow(8px 10px 0 ${C.ink})`}}>
			<svg width={180} height={130} style={{overflow: 'visible'}}><polygon points={torn(180, 130)} fill={C.cream} /></svg>
		</div>
	)},
	{id: 'filter-blur', label: 'filter: blur', el: () => <div style={{...box, background: C.red, filter: 'blur(6px)'}} />},
	{id: 'filter-css', label: 'filter: grayscale/contrast', el: () => <Img src={asset('media/square.webp')} style={{...box, objectFit: 'cover', filter: 'grayscale(1) contrast(1.6) sepia(0.4)'}} />},
	{id: 'filter-url', label: 'filter: url(#svg) duotone', el: () => (
		<>
			<svg width={0} height={0} style={{position: 'absolute'}}>
				<filter id="labduo">
					<feColorMatrix type="matrix" values="0.33 0.33 0.33 0 0 0.33 0.33 0.33 0 0 0.33 0.33 0.33 0 0 0 0 0 1 0" />
					<feComponentTransfer>
						<feFuncR type="table" tableValues="0.15 0.84" />
						<feFuncG type="table" tableValues="0.28 0.23" />
						<feFuncB type="table" tableValues="0.79 0.18" />
					</feComponentTransfer>
				</filter>
			</svg>
			<Img src={asset('media/square.webp')} style={{...box, objectFit: 'cover', filter: 'url(#labduo)'}} />
		</>
	)},
	{id: 'blend-multiply', label: 'mix-blend-mode: multiply', el: () => (
		<div style={{...box, background: C.mustard}}>
			<div style={{position: 'absolute', inset: 0, background: `repeating-linear-gradient(0deg, ${C.blue} 0 8px, white 8px 16px)`, mixBlendMode: 'multiply'}} />
		</div>
	)},
	{id: 'svg-polygon', label: 'SVG polygon (poderani rub)', el: () => <svg style={box} width={180} height={130}><polygon points={torn(180, 130)} fill={C.red} /></svg>},
	{id: 'svg-dash-pathlength', label: 'SVG crtanje: pathLength', el: () => (
		<svg style={box} width={180} height={130}>
			<path d="M10 110 C 60 0, 120 0, 170 110" stroke={C.ink} strokeWidth={10} fill="none" pathLength={1} strokeDasharray="1 1" strokeDashoffset={0.45} />
		</svg>
	)},
	{id: 'svg-dash-abs', label: 'SVG crtanje: dasharray px', el: () => (
		<svg style={box} width={180} height={130}>
			<path d="M10 110 C 60 0, 120 0, 170 110" stroke={C.ink} strokeWidth={10} fill="none" strokeDasharray="120 400" />
		</svg>
	)},
	{id: 'svg-text', label: 'SVG <text>', el: () => (
		<svg style={box} width={180} height={130}>
			<text x={10} y={85} fontFamily="Anton" fontSize={70} fill={C.blue}>SVG</text>
		</svg>
	)},
	{id: 'svg-pattern', label: 'SVG pattern (halftone)', el: () => (
		<svg style={box} width={180} height={130}>
			<defs>
				<pattern id="labdots" width={12} height={12} patternUnits="userSpaceOnUse">
					<circle cx={6} cy={6} r={4} fill={C.ink} />
				</pattern>
			</defs>
			<rect width={180} height={130} fill="url(#labdots)" />
		</svg>
	)},
	{id: 'svg-gradient', label: 'SVG linearGradient', el: () => (
		<svg style={box} width={180} height={130}>
			<defs>
				<linearGradient id="labgrad" x1="0" x2="1">
					<stop offset="0" stopColor={C.red} />
					<stop offset="1" stopColor={C.blue} />
				</linearGradient>
			</defs>
			<rect width={180} height={130} rx={20} fill="url(#labgrad)" />
		</svg>
	)},
	{id: 'svg-filter-inside', label: 'SVG filter na elementu u SVG-u', el: () => (
		<svg style={box} width={180} height={130}>
			<filter id="labturb">
				<feTurbulence baseFrequency="0.05" numOctaves={2} seed={3} />
				<feDisplacementMap in="SourceGraphic" scale={18} />
			</filter>
			<rect x={20} y={20} width={140} height={90} fill={C.red} filter="url(#labturb)" />
		</svg>
	)},
	{id: 'img-cover', label: '<Img> object-fit: cover', el: () => <Img src={asset('media/tower.webp')} style={{...box, objectFit: 'cover'}} />},
	{id: 'bg-image', label: 'background-image: url()', el: () => <div style={{...box, backgroundImage: `url(${asset('media/split.webp')})`, backgroundSize: 'cover', backgroundPosition: 'center'}} />},
	{id: 'font-spacing', label: 'font + letter-spacing', el: () => <div style={word({fontFamily: '"Bebas Neue"', letterSpacing: 12, fontSize: 70, top: 50})}>BEBAS</div>},
	{id: 'text-wrap', label: 'prijelom + underline', el: () => <div style={word({fontFamily: '"Instrument Serif"', fontSize: 34, lineHeight: 1.05, width: 220, textDecoration: `underline ${C.red} 4px`, top: 40})}>What if the sea was gone?</div>},
	{id: 'persp-3d', label: '3D perspective rotateY', el: () => <div style={{...box, background: C.mustard, transform: 'perspective(400px) rotateY(40deg)'}} />},
	{id: 'backdrop', label: 'backdrop-filter: blur', el: () => (
		<div style={{...box, backgroundImage: `repeating-linear-gradient(90deg, ${C.ink} 0 10px, ${C.cream} 10px 20px)`}}>
			<div style={{position: 'absolute', left: 30, top: 30, width: 120, height: 70, backdropFilter: 'blur(6px)'}} />
		</div>
	)},
	// mask-image: url(svg) is left out on purpose: the renderer THROWS ("Expected a raster image") and the whole render fails.
	{id: 'blend-screen', label: 'mix-blend-mode: screen', el: () => (
		<div style={{...box, background: C.blue}}>
			<div style={{position: 'absolute', left: 40, top: 20, width: 100, height: 90, borderRadius: '50%', background: C.red, mixBlendMode: 'screen'}} />
		</div>
	)},
];

const COLS = 4;
export const TILE_W = 270;
export const TILE_H = Math.floor(1920 / Math.ceil(EFFECTS.length / COLS));

export const EffectsComp: React.FC = () => {
	ensureFonts();
	return (
		<AbsoluteFill style={{background: '#ffffff'}}>
			{EFFECTS.map((e, i) => (
				<div
					key={e.id}
					style={{
						position: 'absolute',
						left: (i % COLS) * TILE_W,
						top: Math.floor(i / COLS) * TILE_H,
						width: TILE_W,
						height: TILE_H,
						overflow: 'hidden',
						background: '#f4f1ea',
						boxSizing: 'border-box',
						border: '1px solid #ddd',
					}}
				>
					{e.el()}
				</div>
			))}
		</AbsoluteFill>
	);
};
