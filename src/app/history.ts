import {Project} from '../project/schema';

/** Every change is a new version; any old one can be restored (restoring is itself a new version). */
export type Version = {id: number; at: number; label: string; project: Project};

const KEY = 'slop.v1.history';

export const loadHistory = (): Record<string, Version[]> => {
	try {
		const raw = JSON.parse(localStorage.getItem(KEY) ?? '{}');
		const out: Record<string, Version[]> = {};
		for (const [k, vs] of Object.entries(raw)) {
			const ok = (vs as any[]).flatMap((v) => {
				const r = Project.safeParse(v.project);
				return r.success ? [{...v, project: r.data}] : [];
			});
			if (ok.length) out[k] = ok;
		}
		return out;
	} catch {
		return {};
	}
};

export const saveHistory = (h: Record<string, Version[]>) => {
	try {
		// keep the last 40 versions per project
		const trimmed = Object.fromEntries(Object.entries(h).map(([k, v]) => [k, v.slice(-40)]));
		localStorage.setItem(KEY, JSON.stringify(trimmed));
	} catch {}
};
