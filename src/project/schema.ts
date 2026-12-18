import {z} from 'zod';

/**
 * The project description. The AI agent writes it, the Player previews it and
 * the on-device renderer turns it into an MP4: all three read this same JSON.
 * Times are in seconds; the video is always 1080×1920.
 */

export const hex = z.string().regex(/^#[0-9a-fA-F]{6}$/, 'boja mora biti #rrggbb');

export const Word = z.object({
	text: z.string().min(1),
	start: z.number().min(0),
	end: z.number().min(0),
});

export const Media = z.object({
	type: z.enum(['image', 'video']),
	/** Full quality, used by the renderer. Relative (media/x.webp) or https. */
	src: z.string().min(1),
	/** Lighter version for the live preview on mobile data. Falls back to src. */
	previewSrc: z.string().optional(),
	/** Horizontal focus 0..1 when cover-cropping. */
	focus: z.number().min(0).max(1).optional(),
	/** Source second to start a video from. */
	from: z.number().min(0).optional(),
	/** Credit, e.g. Pexels author. */
	author: z.string().optional(),
	sourceUrl: z.string().optional(),
});

export const Transition = z.object({
	type: z.enum(['cut', 'tear', 'slide', 'whip', 'flash', 'zoom']),
	/** Seconds; ignored for cut. */
	duration: z.number().min(0).max(1.5).default(0.35),
});

export const Scene = z.object({
	id: z.string().min(1),
	/** Style pack; defaults to the project's. Lets tempo and look change per section. */
	pack: z.string().optional(),
	/** Layout inside the pack, e.g. "title", "photo", "punch". */
	layout: z.string().min(1),
	duration: z.number().min(0.3).max(20),
	text: z.string().default(''),
	sub: z.string().optional(),
	font: z.string().optional(),
	colors: z
		.object({bg: hex.optional(), fg: hex.optional(), accent: hex.optional()})
		.partial()
		.optional(),
	media: Media.optional(),
	/** Pacing hint the layouts use: fast = more cuts, slow = drift, hit = impact. */
	tempo: z.enum(['fast', 'normal', 'slow', 'hit']).default('normal'),
	/** How this scene enters. */
	transition: Transition.default({type: 'cut', duration: 0}),
	/** Hide captions while this scene is on screen (e.g. a hook whose words are already on screen). */
	captions: z.boolean().default(true),
	/** Free-form notes from the user, tied to this scene (shown in the editor). */
	notes: z.array(z.object({at: z.number(), text: z.string()})).optional(),
});

export const Project = z.object({
	schema: z.literal(1),
	id: z.string(),
	title: z.string(),
	pack: z.string(),
	/** Index into the pack's palettes ("Druga boja"). */
	palette: z.number().int().min(0).default(0),
	fps: z.literal(30).default(30),
	scenes: z.array(Scene).min(1),
	voice: z
		.object({
			src: z.string().optional(),
			voiceName: z.string().optional(),
			words: z.array(Word).default([]),
		})
		.optional(),
	captions: z
		.object({
			enabled: z.boolean().default(true),
			/** 0 = top, 1 = bottom; centre of the caption block. */
			y: z.number().min(0.1).max(0.95).default(0.82),
			font: z.string().optional(),
		})
		.default({enabled: true, y: 0.82}),
	music: z
		.object({
			src: z.string(),
			volume: z.number().min(0).max(1).default(0.5),
			/** Volume while the voice speaks. */
			duckTo: z.number().min(0).max(1).default(0.15),
			from: z.number().min(0).default(0),
			title: z.string().optional(),
		})
		.optional(),
	/** Free plan: small "Made with …" mark. */
	watermark: z.boolean().default(true),
});

export type Word = z.infer<typeof Word>;
export type Media = z.infer<typeof Media>;
export type Scene = z.infer<typeof Scene>;
export type Project = z.infer<typeof Project>;
export type ProjectInput = z.input<typeof Project>;

export const FPS = 30;
export const WIDTH = 1080;
export const HEIGHT = 1920;

/** Timeline: scene i starts at the sum of previous durations; its entering transition overlaps the previous scene. */
export const timeline = (p: Project) => {
	let t = 0;
	return p.scenes.map((s, i) => {
		const start = t;
		t += s.duration;
		const next = p.scenes[i + 1];
		const tail = next && next.transition.type !== 'cut' ? next.transition.duration : 0;
		return {scene: s, index: i, start, end: t, tail};
	});
};

export const totalSeconds = (p: Project) => p.scenes.reduce((a, s) => a + s.duration, 0);
export const durationInFrames = (p: Project) => Math.max(1, Math.round(totalSeconds(p) * FPS));
