import {Project, type ProjectInput, type Word} from './schema';

/**
 * Demo projects for phase 1 (no AI yet). Word timings are spread evenly over each
 * scene, standing in for ElevenLabs "with-timestamps" alignment.
 */
type Draft = Omit<ProjectInput, 'voice' | 'scenes'> & {scenes: (ProjectInput['scenes'][number] & {say?: string})[]};

const withWords = (d: Draft): Project => {
	const words: Word[] = [];
	let t = 0;
	for (const s of d.scenes) {
		const say = s.say?.split(/\s+/).filter(Boolean) ?? [];
		const a = t + 0.12, b = t + s.duration - 0.12;
		const total = say.reduce((n, w) => n + w.length + 2, 0);
		let x = a;
		for (const w of say) {
			const len = ((w.length + 2) / total) * (b - a);
			words.push({text: w, start: +x.toFixed(3), end: +(x + len * 0.9).toFixed(3)});
			x += len;
		}
		t += s.duration;
	}
	const scenes = d.scenes.map(({say, ...s}) => s);
	return Project.parse({...d, scenes, voice: {words}});
};

export const collageDemo = withWords({
	schema: 1,
	id: 'demo-collage',
	title: 'Dubrovnik bez zidina (kolaž)',
	pack: 'collage',
	music: {src: 'media/bed.mp3', volume: 0.55, duckTo: 0.15, from: 0, title: 'Bed (iz MIDI-ja)'},
	scenes: [
		{id: 's1', layout: 'hook', duration: 2.6, text: 'What if Dubrovnik lost its walls?', captions: false, tempo: 'fast', say: 'What if Dubrovnik lost its walls?'},
		{id: 's2', layout: 'photo', duration: 3.2, text: 'Minčeta tower', sub: 'finished 1464', media: {type: 'image', src: 'media/tower.webp'}, transition: {type: 'tear', duration: 0.42}, say: 'For five hundred years these walls kept every army out.'},
		{id: 's3', layout: 'fact', duration: 2.6, text: '1,940 m/of stone around the old town', transition: {type: 'slide', duration: 0.3}, say: 'Almost two kilometres of solid stone.'},
		{id: 's4', layout: 'split', duration: 3.0, text: 'Then the ships came', media: {type: 'image', src: 'media/square.webp'}, transition: {type: 'tear', duration: 0.42}, say: 'But walls that stopped whole armies'},
		{id: 's5', layout: 'hold', duration: 1.4, text: '…can’t stop a cruise ship.', captions: false, say: 'can’t stop a cruise ship.'},
		{id: 's6', layout: 'fact', duration: 2.4, text: '4,000/cruise visitors a day, max', tempo: 'hit', transition: {type: 'flash', duration: 0.25}, say: 'Now the city caps them, four thousand a day.'},
		{id: 's7', layout: 'photo', duration: 3.0, text: 'Old town', sub: 'part 2 tomorrow', media: {type: 'image', src: 'media/split.webp', focus: 0.6}, transition: {type: 'zoom', duration: 0.35}, say: 'So who are the walls protecting now?'},
	],
});

export const kineticDemo = withWords({
	schema: 1,
	id: 'demo-kinetic',
	title: 'Hrvatska bez obale (kinetička)',
	pack: 'kinetic',
	music: {src: 'media/bed.mp3', volume: 0.55, duckTo: 0.15, from: 20, title: 'Bed (iz MIDI-ja)'},
	scenes: [
		{id: 'k1', layout: 'punch', duration: 2.2, text: 'What if Croatia had no coast?', tempo: 'hit', captions: false, say: 'What if Croatia had no coast?'},
		{id: 'k2', layout: 'count', duration: 2.6, text: '1,244/islands gone', transition: {type: 'flash', duration: 0.2}, captions: false, say: 'Twelve hundred islands. Gone.'},
		{id: 'k3', layout: 'stack', duration: 3.0, text: 'No Split/no summer/no Hvar/nothing', transition: {type: 'slide', duration: 0.25}, captions: false, say: 'No Split. No summer. No Hvar. Nothing.'},
		{id: 'k4', layout: 'hold', duration: 1.3, text: 'Just… Zagreb.', say: 'Just Zagreb.'},
		{id: 'k5', layout: 'reveal', duration: 3.0, text: 'Still/worth/visiting?', media: {type: 'image', src: 'media/square.webp'}, transition: {type: 'whip', duration: 0.3}, say: 'Honestly? Still worth visiting.'},
		{id: 'k6', layout: 'punch', duration: 2.0, text: 'Follow for part two', tempo: 'hit', transition: {type: 'zoom', duration: 0.25}, captions: false, say: 'Follow for part two.'},
	],
});

export const SAMPLES: Project[] = [collageDemo, kineticDemo];
