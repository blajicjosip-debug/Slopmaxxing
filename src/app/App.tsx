import React, {useEffect, useMemo, useRef, useState} from 'react';
import {Player, type PlayerRef} from '@remotion/player';
import {ProjectVideo} from '../video/ProjectVideo';
import {FPS, HEIGHT, Project, WIDTH, durationInFrames, timeline, totalSeconds, type Scene} from '../project/schema';
import {SAMPLES} from '../project/samples';
import {PACKS, getPack} from '../styles/registry';
import {FONTS, type FontId} from '../lib/fonts';
import {loadHistory, saveHistory, type Version} from './history';
import {RESOLUTIONS, checkDevice, renderOnDevice, saveBlob, type RenderProgress, type RenderRes} from '../render/onDevice';

const fmtS = (ms: number) => (ms / 1000).toFixed(1) + ' s';
const fmtMB = (b: number) => (b / 1024 / 1024).toFixed(1) + ' MB';
const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x));
/** Layout equivalents when switching a scene between packs. */
const LAYOUT_MAP: Record<string, string> = {hook: 'punch', punch: 'hook', photo: 'reveal', reveal: 'photo', fact: 'count', count: 'fact', split: 'stack', stack: 'split', hold: 'hold'};
const TRANSITIONS: Scene['transition']['type'][] = ['cut', 'tear', 'slide', 'whip', 'flash', 'zoom'];
const TR_LABEL: Record<string, string> = {cut: 'Rez', tear: 'Poderani papir', slide: 'Klizanje', whip: 'Trzaj', flash: 'Bljesak', zoom: 'Zum'};

let colorTimer: ReturnType<typeof setTimeout> | undefined;
type Tab = 'scene' | 'style' | 'versions' | 'render' | 'json';

export const App: React.FC = () => {
	const [hist, setHist] = useState<Record<string, Version[]>>(() => {
		const h = loadHistory();
		for (const s of SAMPLES) if (!h[s.id]) h[s.id] = [{id: 1, at: Date.now(), label: 'Početna verzija', project: s}];
		return h;
	});
	const [pid, setPid] = useState(SAMPLES[0].id);
	const versions = hist[pid];
	const project = versions[versions.length - 1].project;
	const [sel, setSel] = useState(0);
	const [tab, setTab] = useState<Tab>('scene');
	const [loopScene, setLoopScene] = useState(false);
	const player = useRef<PlayerRef>(null);
	const scene = project.scenes[Math.min(sel, project.scenes.length - 1)];
	const tl = useMemo(() => timeline(project), [project]);
	const pack = getPack(scene.pack ?? project.pack);

	useEffect(() => saveHistory(hist), [hist]);

	const commit = (label: string, fn: (p: Project) => void) => {
		const next = clone(project);
		fn(next);
		const r = Project.safeParse(next);
		if (!r.success) {
			alertBox(r.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('\n'));
			return;
		}
		setHist((h) => ({...h, [pid]: [...h[pid], {id: (h[pid].at(-1)?.id ?? 0) + 1, at: Date.now(), label, project: r.data}]}));
	};
	const editScene = (label: string, fn: (s: Scene) => void) => commit(label, (p) => fn(p.scenes[Math.min(sel, p.scenes.length - 1)]));
	const [msg, setMsg] = useState('');
	const alertBox = (m: string) => setMsg(m);

	const seekScene = (i: number) => {
		setSel(i);
		player.current?.seekTo(Math.round(tl[i].start * FPS));
	};

	const inputProps = useMemo(() => ({project, mode: 'preview' as const}), [project]);
	const frames = durationInFrames(project);
	const cur = tl[Math.min(sel, tl.length - 1)];
	const loopProps = loopScene ? {inFrame: Math.round(cur.start * FPS), outFrame: Math.min(frames - 1, Math.round(cur.end * FPS) - 1)} : {};

	// quick buttons (no AI)
	const quick = {
		faster: () => commit('Brže', (p) => p.scenes.forEach((s) => (s.duration = Math.max(0.6, +(s.duration * 0.85).toFixed(2))))),
		slower: () => commit('Sporije', (p) => p.scenes.forEach((s) => (s.duration = Math.min(12, +(s.duration * 1.15).toFixed(2))))),
		remove: () => {
			if (project.scenes.length < 2) return alertBox('Video mora imati barem jednu scenu.');
			commit(`Maknuta scena ${sel + 1}`, (p) => p.scenes.splice(sel, 1));
			setSel(Math.max(0, sel - 1));
		},
		font: () => {
			const fs = pack.fonts;
			const now = (scene.font as FontId) ?? pack.defaultFont;
			const next = fs[(fs.indexOf(now) + 1) % fs.length];
			editScene(`Font: ${FONTS[next].label}`, (s) => (s.font = next));
		},
		color: () => commit('Druga boja', (p) => (p.palette = (p.palette + 1) % getPack(p.pack).palettes.length)),
	};

	return (
		<div className="app">
			<header>
				<h1>Shorts studio</h1>
				<select value={pid} onChange={(e) => {setPid(e.target.value); setSel(0);}} aria-label="Projekt">
					{SAMPLES.map((s) => (
						<option key={s.id} value={s.id}>{hist[s.id].at(-1)!.project.title}</option>
					))}
				</select>
			</header>

			<div className="stage">
				<Player
					ref={player}
					component={ProjectVideo}
					inputProps={inputProps}
					durationInFrames={frames}
					fps={FPS}
					compositionWidth={WIDTH}
					compositionHeight={HEIGHT}
					controls
					loop
					clickToPlay
					doubleClickToFullscreen
					acknowledgeRemotionLicense
					{...loopProps}
					style={{width: '100%', height: '100%'}}
				/>
			</div>

			<div className="quick">
				<button onClick={quick.faster}>Brže</button>
				<button onClick={quick.slower}>Sporije</button>
				<button onClick={quick.remove}>Makni ovo</button>
				<button onClick={quick.font}>Drugi font</button>
				<button onClick={quick.color}>Druga boja</button>
				<button disabled title="Treba AI (faza 2)">Novi glas</button>
				<button disabled title="Treba AI (faza 2)">Jača udica</button>
			</div>

			<div className="scenes" role="tablist" aria-label="Scene">
				{tl.map(({scene: s, start}, i) => (
					<button key={s.id} className={i === sel ? 'chip on' : 'chip'} onClick={() => seekScene(i)}>
						<b>{i + 1}</b> {getPack(s.pack ?? project.pack).layouts[s.layout]?.label ?? s.layout}
						<small>{start.toFixed(1)}–{(start + s.duration).toFixed(1)} s</small>
					</button>
				))}
			</div>
			<label className="loop">
				<input type="checkbox" checked={loopScene} onChange={(e) => setLoopScene(e.target.checked)} /> Vrti samo ovu scenu u petlji
			</label>

			<nav className="tabs">
				{(['scene', 'style', 'versions', 'render', 'json'] as Tab[]).map((t) => (
					<button key={t} className={tab === t ? 'on' : ''} onClick={() => setTab(t)}>
						{{scene: 'Scena', style: 'Stil', versions: `Verzije (${versions.length})`, render: 'Renderiraj', json: 'JSON'}[t]}
					</button>
				))}
			</nav>

			{msg && (
				<p className="msg" onClick={() => setMsg('')}>
					{msg} <u>zatvori</u>
				</p>
			)}

			<section className="panel">
				{tab === 'scene' && <SceneEditor key={scene.id + versions.length} scene={scene} index={sel} count={project.scenes.length} packId={scene.pack ?? project.pack} edit={editScene} commit={commit} setSel={setSel} />}
				{tab === 'style' && <StylePanel project={project} commit={commit} />}
				{tab === 'versions' && (
					<ol className="versions" reversed>
						{[...versions].reverse().map((v, i) => (
							<li key={v.id}>
								<span>
									<b>{v.label}</b>
									<small>{new Date(v.at).toLocaleTimeString('hr-HR', {hour: '2-digit', minute: '2-digit'})} · {totalSeconds(v.project).toFixed(1)} s</small>
								</span>
								{i === 0 ? <em>trenutna</em> : <button onClick={() => commit(`Vraćena verzija ${v.id}`, (p) => Object.assign(p, clone(v.project)))}>Vrati</button>}
							</li>
						))}
					</ol>
				)}
				{tab === 'render' && <RenderPanel project={project} />}
				{tab === 'json' && <JsonPanel project={project} commit={commit} />}
			</section>
			<footer>
				Faza 1: bez AI-ja. Pregled koristi isti JSON kao i render. Fotografije: arhiva Croatia Explained. Glazba: vlastita (MIDI). <a href="./lab.html">Laboratorij efekata (pregled ↔ render)</a>
			</footer>
		</div>
	);
};

const SceneEditor: React.FC<{
	scene: Scene;
	index: number;
	count: number;
	packId: string;
	edit: (label: string, fn: (s: Scene) => void) => void;
	commit: (label: string, fn: (p: Project) => void) => void;
	setSel: (i: number) => void;
}> = ({scene, index, count, packId, edit, commit, setSel}) => {
	const pack = getPack(packId);
	const layout = pack.layouts[scene.layout];
	const colors = {...pack.palette, ...(scene.colors ?? {})};
	return (
		<div className="form">
			<label>
				Raspored
				<select value={scene.layout} onChange={(e) => edit(`Scena ${index + 1}: raspored`, (s) => (s.layout = e.target.value))}>
					{Object.values(pack.layouts).map((l) => (
						<option key={l.id} value={l.id}>{l.label}</option>
					))}
				</select>
			</label>
			{layout && <p className="hint">{layout.hint}</p>}
			<label>
				Tekst na ekranu <small>("/" = novi redak)</small>
				<textarea rows={2} defaultValue={scene.text} onBlur={(e) => e.target.value !== scene.text && edit(`Scena ${index + 1}: tekst`, (s) => (s.text = e.target.value))} />
			</label>
			<label>
				Dodatak
				<input defaultValue={scene.sub ?? ''} onBlur={(e) => e.target.value !== (scene.sub ?? '') && edit(`Scena ${index + 1}: dodatak`, (s) => (s.sub = e.target.value || undefined))} />
			</label>
			<label>
				Trajanje: {scene.duration.toFixed(1)} s
				<input type="range" min={0.6} max={8} step={0.1} defaultValue={scene.duration} onPointerUp={(e) => edit(`Scena ${index + 1}: trajanje`, (s) => (s.duration = +(e.target as HTMLInputElement).value))} onKeyUp={(e) => edit(`Scena ${index + 1}: trajanje`, (s) => (s.duration = +(e.target as HTMLInputElement).value))} />
			</label>
			<label>
				Ulazni prijelaz
				<select value={scene.transition.type} onChange={(e) => edit(`Scena ${index + 1}: prijelaz`, (s) => (s.transition = {type: e.target.value as any, duration: e.target.value === 'cut' ? 0 : 0.35}))}>
					{TRANSITIONS.map((t) => (
						<option key={t} value={t}>{TR_LABEL[t]}</option>
					))}
				</select>
			</label>
			<div className="colors">
				{(['bg', 'fg', 'accent'] as const).map((k) => (
					<label key={k}>
						{{bg: 'Podloga', fg: 'Tekst', accent: 'Naglasak'}[k]}
						<input type="color" defaultValue={colors[k]} onChange={(e) => {
							const v = e.target.value;
							clearTimeout(colorTimer);
							colorTimer = setTimeout(() => v !== colors[k] && edit(`Scena ${index + 1}: boja`, (s) => (s.colors = {...(s.colors ?? {}), [k]: v})), 500);
						}} />
					</label>
				))}
				{scene.colors && <button onClick={() => edit(`Scena ${index + 1}: boje stila`, (s) => (s.colors = undefined))}>Boje stila</button>}
			</div>
			<label className="row">
				<input type="checkbox" checked={scene.captions} onChange={(e) => edit(`Scena ${index + 1}: natpisi`, (s) => (s.captions = e.target.checked))} /> Natpisi tijekom ove scene
			</label>
			<label>
				Stil ove scene
				<select value={scene.pack ?? ''} onChange={(e) => edit(`Scena ${index + 1}: stil`, (s) => {
					const to = e.target.value || undefined;
					const target = getPack(to ?? undefined);
					s.pack = to;
					if (!target.layouts[s.layout]) s.layout = LAYOUT_MAP[s.layout] && target.layouts[LAYOUT_MAP[s.layout]] ? LAYOUT_MAP[s.layout] : Object.keys(target.layouts)[0];
					s.font = undefined;
				})}>
					<option value="">kao cijeli video</option>
					{Object.values(PACKS).map((p) => (
						<option key={p.id} value={p.id}>{p.name}</option>
					))}
				</select>
			</label>
			<div className="row">
				<button disabled={index === 0} onClick={() => {commit(`Scena ${index + 1} ranije`, (p) => p.scenes.splice(index - 1, 0, ...p.scenes.splice(index, 1))); setSel(index - 1);}}>← Ranije</button>
				<button disabled={index === count - 1} onClick={() => {commit(`Scena ${index + 1} kasnije`, (p) => p.scenes.splice(index + 1, 0, ...p.scenes.splice(index, 1))); setSel(index + 1);}}>Kasnije →</button>
				<button onClick={() => {commit(`Kopija scene ${index + 1}`, (p) => p.scenes.splice(index + 1, 0, {...clone(p.scenes[index]), id: 's' + Date.now().toString(36)})); setSel(index + 1);}}>Udvostruči</button>
			</div>
		</div>
	);
};

const StylePanel: React.FC<{project: Project; commit: (label: string, fn: (p: Project) => void) => void}> = ({project, commit}) => (
	<div className="form">
		<div className="packs">
			{Object.values(PACKS).map((p) => (
				<button
					key={p.id}
					className={project.pack === p.id ? 'pack on' : 'pack'}
					onClick={() =>
						commit(`Stil: ${p.name}`, (pr) => {
							pr.pack = p.id;
							pr.palette = 0;
							for (const s of pr.scenes) {
								if (s.pack) continue;
								if (!p.layouts[s.layout]) s.layout = LAYOUT_MAP[s.layout] && p.layouts[LAYOUT_MAP[s.layout]] ? LAYOUT_MAP[s.layout] : Object.keys(p.layouts)[0];
								s.font = undefined;
							}
						})
					}
				>
					<span className="sw">{[p.palette.bg, p.palette.fg, p.palette.accent].map((c) => <i key={c} style={{background: c}} />)}</span>
					<b>{p.name}</b>
					<small>{p.description}</small>
					<em>{p.tier === 'free' ? 'Besplatno' : 'Pro'}</em>
				</button>
			))}
		</div>
		<label className="row">
			<input type="checkbox" checked={project.captions.enabled} onChange={(e) => commit(e.target.checked ? 'Natpisi uključeni' : 'Natpisi isključeni', (p) => (p.captions.enabled = e.target.checked))} /> Natpisi riječ po riječ
		</label>
		<label>
			Visina natpisa
			<input type="range" min={0.5} max={0.9} step={0.01} defaultValue={project.captions.y} onPointerUp={(e) => commit('Visina natpisa', (p) => (p.captions.y = +(e.target as HTMLInputElement).value))} />
		</label>
		<label>
			Naslov projekta
			<input defaultValue={project.title} onBlur={(e) => e.target.value !== project.title && commit('Naslov', (p) => (p.title = e.target.value))} />
		</label>
		<p className="hint">Besplatno: mali žig "Made with …" u kutu. Pro (kasnije): bez žiga, svi stilovi, render u oblaku.</p>
	</div>
);

const RenderPanel: React.FC<{project: Project}> = ({project}) => {
	const [check, setCheck] = useState<{ok: boolean; message: string} | null>(null);
	const [busy, setBusy] = useState(false);
	const [prog, setProg] = useState<RenderProgress | null>(null);
	const [result, setResult] = useState<{url: string; blob: Blob; res: string; ms: number; wakeLock: boolean} | null>(null);
	const [err, setErr] = useState('');
	const [note, setNote] = useState('');
	const abort = useRef<AbortController | null>(null);
	useEffect(() => {
		checkDevice().then(setCheck);
	}, []);
	const go = async (r: RenderRes) => {
		setBusy(true);
		setErr('');
		setNote('');
		setProg({progress: 0, etaMs: 0, elapsedMs: 0});
		if (result) URL.revokeObjectURL(result.url);
		setResult(null);
		abort.current = new AbortController();
		try {
			const out = await renderOnDevice(project, r, setProg, abort.current.signal);
			setResult({url: URL.createObjectURL(out.blob), blob: out.blob, res: r.label, ms: out.ms, wakeLock: out.wakeLock});
		} catch (e: any) {
			setErr(abort.current.signal.aborted ? 'Render prekinut.' : 'Greška: ' + (e?.message ?? String(e)));
		} finally {
			setBusy(false);
		}
	};
	const save = async () => {
		if (!result) return;
		const name = `${project.title.replace(/[^\p{L}\p{N}]+/gu, '_').replace(/^_|_$/g, '')}_${result.res}.mp4`;
		try {
			const r = await saveBlob(result.blob, name);
			setNote(r === 'saved' ? 'Video je spremljen.' : r === 'declined' ? 'Spremanje odbijeno.' : 'Preuzimanje je pokrenuto.');
		} catch (e: any) {
			setNote('Spremanje nije uspjelo: ' + (e?.message ?? e?.code ?? e));
		}
	};
	const secs = totalSeconds(project);
	const copy = async () => {
		if (!result) return;
		const txt = `${result.res}: ${fmtS(result.ms)} za ${secs.toFixed(1)} s videa, ${fmtMB(result.blob.size)}\nwake lock: ${result.wakeLock ? 'da' : 'ne'}\n${navigator.userAgent}`;
		try {
			await navigator.clipboard.writeText(txt);
			setNote('Rezultat kopiran, zalijepi ga u chat.');
		} catch {
			setNote(txt);
		}
	};
	return (
		<div className="form">
			<p className={check?.ok ? 'check ok' : 'check'}>{check ? check.message : 'Provjeravam uređaj…'}</p>
			<p className="hint">Video ({secs.toFixed(1)} s) se renderira na ovom uređaju, ništa se ne šalje na server. Ekran ostaje upaljen dok render traje; ne prebacuj se u drugu aplikaciju.</p>
			<div className="row">
				{RESOLUTIONS.map((r) => (
					<button key={r.label} className="primary" disabled={busy || !check?.ok} onClick={() => go(r)}>
						Renderiraj {r.label}
					</button>
				))}
				{busy && <button onClick={() => abort.current?.abort()}>Prekini</button>}
			</div>
			{prog && (busy || !result) && (
				<div className="prog">
					<div className="bar">
						<i style={{width: `${Math.round(prog.progress * 100)}%`}} />
					</div>
					<span>
						{Math.round(prog.progress * 100)} % · {fmtS(prog.elapsedMs)}
						{busy && prog.etaMs > 0 ? ` · još oko ${fmtS(prog.etaMs)}` : ''}
					</span>
				</div>
			)}
			{err && <p className="err">{err}</p>}
			{result && (
				<div className="result">
					<b>
						Gotovo: {result.res} za {fmtS(result.ms)} · {fmtMB(result.blob.size)}
					</b>
					<video src={result.url} controls playsInline loop />
					<div className="row">
						<button className="primary" onClick={save}>Spremi MP4</button>
						<button onClick={copy}>Kopiraj vrijeme rendera</button>
					</div>
				</div>
			)}
			{note && <p className="hint">{note}</p>}
		</div>
	);
};

const JsonPanel: React.FC<{project: Project; commit: (label: string, fn: (p: Project) => void) => void}> = ({project, commit}) => {
	const [txt, setTxt] = useState(() => JSON.stringify(project, null, 1));
	const [err, setErr] = useState('');
	useEffect(() => setTxt(JSON.stringify(project, null, 1)), [project]);
	return (
		<div className="form">
			<p className="hint">Ovo je opis projekta koji će pisati AI. Player i render čitaju točno ovo.</p>
			<textarea className="json" rows={16} value={txt} onChange={(e) => setTxt(e.target.value)} spellCheck={false} />
			{err && <p className="err">{err}</p>}
			<div className="row">
				<button
					className="primary"
					onClick={() => {
						try {
							const r = Project.safeParse(JSON.parse(txt));
							if (!r.success) return setErr(r.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('\n'));
							setErr('');
							commit('Uređen JSON', (p) => Object.assign(p, r.data));
						} catch (e: any) {
							setErr('Neispravan JSON: ' + e.message);
						}
					}}
				>
					Primijeni
				</button>
				<button onClick={() => navigator.clipboard.writeText(txt).catch(() => {})}>Kopiraj</button>
			</div>
		</div>
	);
};
