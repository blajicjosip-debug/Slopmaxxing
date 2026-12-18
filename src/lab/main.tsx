import React, {useState} from 'react';
import {createRoot} from 'react-dom/client';
import {Thumbnail} from '@remotion/player';
import {renderStillOnWeb} from '@remotion/web-renderer';
import {LAB_COMPS, type LabComp} from './comps';
import {EFFECTS} from './effects';

const W = 1080, H = 1920, FPS = 30;
const find = (id: string) => LAB_COMPS.find((c) => c.id === id) ?? LAB_COMPS[0];

const renderStill = async (c: LabComp, frame: number) => {
	const r = await renderStillOnWeb({
		composition: {component: c.component, id: c.id, width: W, height: H, fps: FPS, durationInFrames: c.durationInFrames, defaultProps: c.props ?? {}},
		inputProps: c.props ?? {},
		frame,
	} as any);
	const blob = await r.blob({format: 'png'});
	return await new Promise<string>((res) => {
		const fr = new FileReader();
		fr.onload = () => res(fr.result as string);
		fr.readAsDataURL(blob);
	});
};
// Used by scripts/verify-styles.mjs.
(window as any).labRender = (id: string, frame: number) => renderStill(find(id), frame);
(window as any).labComps = LAB_COMPS.map((c) => ({id: c.id, durationInFrames: c.durationInFrames}));
(window as any).labEffects = EFFECTS.map((e) => ({id: e.id, label: e.label}));

/** #ref:<comp>:<frame> = bare 1080×1920 preview for screenshots. */
const ref = /^#ref:([\w-]+):(\d+)$/.exec(location.hash);

const Ref: React.FC<{c: LabComp; frame: number}> = ({c, frame}) => (
	<div id="ref" style={{width: W, height: H}}>
		<Thumbnail component={c.component} inputProps={c.props ?? {}} compositionWidth={W} compositionHeight={H} durationInFrames={c.durationInFrames} fps={FPS} frameToDisplay={frame} style={{width: W, height: H}} />
	</div>
);

const Human: React.FC = () => {
	const [id, setId] = useState(LAB_COMPS[0].id);
	const [frame, setFrame] = useState(0);
	const [img, setImg] = useState('');
	const [busy, setBusy] = useState(false);
	const c = find(id);
	const box: React.CSSProperties = {width: '100%', aspectRatio: '9/16', background: '#fff', border: '1px solid #0003'};
	return (
		<main style={{maxWidth: 900, margin: '0 auto', padding: 16}}>
			<h1 style={{fontSize: 26, margin: '8px 0'}}>Pregled ↔ render</h1>
			<p>Lijevo je pregled (živi DOM), desno ista sličica iz renderera. Što se razlikuje, stil ne smije koristiti.</p>
			<div style={{display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center'}}>
				<select value={id} onChange={(e) => {setId(e.target.value); setImg('');}} style={{fontSize: 16, padding: 8}}>
					{LAB_COMPS.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
				</select>
				<label>sličica <input type="number" min={0} max={c.durationInFrames - 1} value={frame} onChange={(e) => {setFrame(+e.target.value); setImg('');}} style={{width: 80, fontSize: 16, padding: 6}} /></label>
				<button disabled={busy} style={{fontSize: 16, padding: '10px 16px'}} onClick={async () => {setBusy(true); try {setImg(await renderStill(c, frame));} finally {setBusy(false);}}}>{busy ? 'Renderiram…' : 'Renderiraj sličicu'}</button>
			</div>
			<div style={{display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginTop: 12}}>
				<Thumbnail component={c.component} inputProps={c.props ?? {}} compositionWidth={W} compositionHeight={H} durationInFrames={c.durationInFrames} fps={FPS} frameToDisplay={frame} style={box} />
				{img ? <img src={img} style={box} /> : <div style={{...box, display: 'grid', placeItems: 'center'}}>render</div>}
			</div>
			{id === 'effects' && <ol style={{columns: 2, fontSize: 13}}>{EFFECTS.map((e) => <li key={e.id}>{e.label}</li>)}</ol>}
		</main>
	);
};

createRoot(document.getElementById('root')!).render(ref ? <Ref c={find(ref[1])} frame={+ref[2]} /> : <Human />);
