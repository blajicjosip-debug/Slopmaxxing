import {canRenderMediaOnWeb, renderMediaOnWeb} from '@remotion/web-renderer';
import {ProjectVideo} from '../video/ProjectVideo';
import {FPS, HEIGHT, WIDTH, durationInFrames, type Project} from '../project/schema';

export type RenderRes = {label: string; scale: number};
export const RESOLUTIONS: RenderRes[] = [
	{label: '1080p', scale: 1},
	{label: '720p', scale: 2 / 3},
];

export const checkDevice = async () => {
	try {
		const r = await canRenderMediaOnWeb({width: WIDTH, height: HEIGHT, container: 'mp4', muted: false});
		return {ok: r.canRender, message: r.canRender ? `Uređaj može renderirati (${r.resolvedVideoCodec}).` : r.issues.map((i) => i.message).join('; ')};
	} catch (e: any) {
		return {ok: false, message: 'Provjera nije uspjela: ' + (e?.message ?? e)};
	}
};

/**
 * Keeps the screen on while rendering. Without it the phone dims, the browser
 * pauses the page and the render stalls. Re-acquired when the page becomes
 * visible again (the lock is dropped whenever the tab is hidden).
 */
const holdWakeLock = () => {
	let lock: any = null;
	let on = true;
	const get = async () => {
		try {
			if (on && document.visibilityState === 'visible') lock = await (navigator as any).wakeLock?.request('screen');
		} catch {}
	};
	const vis = () => get();
	document.addEventListener('visibilitychange', vis);
	get();
	return {
		supported: 'wakeLock' in navigator,
		release: async () => {
			on = false;
			document.removeEventListener('visibilitychange', vis);
			try {
				await lock?.release();
			} catch {}
		},
	};
};

export type RenderProgress = {progress: number; etaMs: number; elapsedMs: number};

export const renderOnDevice = async (project: Project, res: RenderRes, onProgress: (p: RenderProgress) => void, signal: AbortSignal) => {
	const t0 = performance.now();
	const wl = holdWakeLock();
	try {
		const frames = durationInFrames(project);
		const out = await renderMediaOnWeb({
			composition: {component: ProjectVideo as any, id: project.id, width: WIDTH, height: HEIGHT, fps: FPS, durationInFrames: frames, defaultProps: {project, mode: 'render'}},
			inputProps: {project, mode: 'render'},
			container: 'mp4',
			muted: false,
			scale: res.scale,
			videoBitrate: 'high',
			signal,
			licenseKey: 'free-license',
			onProgress: (p: any) => onProgress({progress: p.progress, etaMs: p.renderEstimatedTime, elapsedMs: performance.now() - t0}),
		} as any);
		const blob = await out.getBlob();
		return {blob, ms: performance.now() - t0, wakeLock: wl.supported};
	} finally {
		await wl.release();
	}
};

/** Save: the claude.ai artifact frame blocks normal downloads, so use its downloads capability there; elsewhere a plain link. */
export const saveBlob = async (blob: Blob, filename: string): Promise<'saved' | 'declined' | 'link'> => {
	const c = (window as any).claude;
	if (c?.use) {
		const d = await c.use('downloads').catch(() => null);
		if (d) {
			try {
				await d.save({filename, data: blob});
				return 'saved';
			} catch (e: any) {
				if (e?.code === 'declined') return 'declined';
				throw e;
			}
		}
	}
	const url = URL.createObjectURL(blob);
	const a = document.createElement('a');
	a.href = url;
	a.download = filename;
	document.body.appendChild(a);
	a.click();
	setTimeout(() => a.remove(), 1000);
	setTimeout(() => URL.revokeObjectURL(url), 60_000);
	return 'link';
};
