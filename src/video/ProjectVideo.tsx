import React, {useMemo} from 'react';
import {AbsoluteFill, Sequence, useCurrentFrame} from 'remotion';
import {Audio} from '@remotion/media';
import {asset} from '../lib/assets';
import {ensureFonts} from '../lib/fonts';
import {clamp01, rand, smooth} from '../lib/math';
import {APP_NAME} from '../brand';
import {FPS, timeline, type Project, type Scene, type Word} from '../project/schema';
import {getPack} from '../styles/registry';
import type {Palette} from '../styles/types';

export type VideoProps = {project: Project; mode: 'preview' | 'render'};

/** How a scene enters. p = 0..1 progress of the transition. Only renderer-safe CSS. */
const enter = (type: Scene['transition']['type'], p: number, seed: string): {style: React.CSSProperties; overlay?: React.ReactNode} => {
	if (p >= 1) return {style: {}};
	const e = smooth(p);
	switch (type) {
		case 'slide':
			return {style: {transform: `translateX(${(1 - e) * 100}%)`}};
		case 'whip':
			return {style: {transform: `translateX(${(1 - e) * 100}%)`, filter: p < 0.85 ? `blur(${(1 - e) * 24}px)` : undefined}};
		case 'zoom':
			return {style: {transform: `scale(${1.35 - 0.35 * e})`, opacity: e}};
		case 'flash':
			return {style: {}, overlay: <AbsoluteFill style={{background: '#fff', opacity: 1 - e}} />};
		case 'tear': {
			// a jagged edge travels from the bottom to the top (12 fps steps, like paper)
			const ps = Math.floor(p * 12) / 12;
			const y = 108 - smooth(ps) * 118;
			const pts = Array.from({length: 22}, (_, i) => `${(i / 21) * 100}% ${y + (rand(seed + i) - 0.5) * 5}%`);
			return {style: {clipPath: `polygon(0 100%, ${pts.join(',')}, 100% 100%)`}};
		}
		default:
			return {style: {}};
	}
};

/** Words grouped into caption phrases: chunk size from the pack, also break after punctuation or pauses. */
const phrases = (ws: Word[], chunk: number) => {
	const out: Word[][] = [];
	let cur: Word[] = [];
	ws.forEach((w, i) => {
		cur.push(w);
		const next = ws[i + 1];
		if (cur.length >= chunk || /[.!?,;:]$/.test(w.text) || !next || next.start - w.end > 0.35) {
			out.push(cur);
			cur = [];
		}
	});
	return out;
};

export const ProjectVideo: React.FC<VideoProps> = ({project, mode}) => {
	ensureFonts();
	const frame = useCurrentFrame();
	const t = frame / FPS;
	const tl = useMemo(() => timeline(project), [project]);
	const words = project.voice?.words ?? [];
	const curScene = tl.find((s) => t >= s.start && t < s.end) ?? tl[tl.length - 1];
	const capPack = getPack(curScene.scene.pack ?? project.pack);
	const groups = useMemo(() => phrases(words, capPack.captionChunk), [words, capPack.captionChunk]);
	const g = groups.find((g, i) => t >= g[0].start && t < Math.max(g[g.length - 1].end + 0.25, 0) && (!groups[i + 1] || t < groups[i + 1][0].start));
	const voiceOn = (f: number) => words.some((w) => f / FPS >= w.start - 0.1 && f / FPS <= w.end + 0.25);

	return (
		<AbsoluteFill style={{background: '#000'}}>
			{tl.map(({scene, start, end, tail, index}) => {
				const pack = getPack(scene.pack ?? project.pack);
				const layout = pack.layouts[scene.layout] ?? Object.values(pack.layouts)[0];
				const palette: Palette = pack.palettes[project.palette % pack.palettes.length] ?? pack.palette;
				const from = Math.round(start * FPS);
				const len = Math.max(1, Math.round((end + tail) * FPS) - from);
				const lt = t - start;
				const tr = scene.transition;
				const p = index === 0 || tr.type === 'cut' ? 1 : clamp01(lt / Math.max(0.05, tr.duration));
				const en = enter(tr.type, p, scene.id);
				const L = layout.component;
				return (
					<Sequence key={scene.id} from={from} durationInFrames={len} layout="none">
						<AbsoluteFill style={{overflow: 'hidden', ...en.style}}>
							<L scene={scene} t={Math.max(0, lt)} duration={scene.duration} palette={palette} mode={mode} />
						</AbsoluteFill>
						{en.overlay}
					</Sequence>
				);
			})}
			{project.captions.enabled && curScene.scene.captions && g && (
				<capPack.Caption
					words={g}
					active={Math.max(0, g.findLastIndex((w) => t >= w.start))}
					t={t - g[0].start}
					y={project.captions.y}
					font={project.captions.font}
					palette={capPack.palettes[project.palette % capPack.palettes.length] ?? capPack.palette}
				/>
			)}
			{project.voice?.src && <Audio src={asset(project.voice.src)} />}
			{project.music && (
				<Audio
					src={asset(project.music.src)}
					trimBefore={Math.round(project.music.from * FPS)}
					volume={(f) => {
						const m = project.music!;
						const base = project.voice?.src && voiceOn(f) ? m.duckTo : m.volume;
						// short fade in/out at the very ends
						const total = tl[tl.length - 1].end * FPS;
						return base * Math.min(1, f / 15, (total - f) / 30);
					}}
				/>
			)}
			{project.watermark && (
				<div style={{position: 'absolute', right: 34, bottom: 40, padding: '8px 16px', background: 'rgba(0,0,0,.45)', borderRadius: 10, color: '#fff', fontFamily: '"Inter", sans-serif', fontSize: 30, opacity: 0.85}}>
					Made with {APP_NAME}
				</div>
			)}
		</AbsoluteFill>
	);
};
