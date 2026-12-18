import type React from 'react';
import {EffectsComp} from './effects';
import {ProjectVideo} from '../video/ProjectVideo';
import {SAMPLES} from '../project/samples';
import {durationInFrames} from '../project/schema';

export type LabComp = {id: string; label: string; component: React.FC<any>; props?: Record<string, unknown>; durationInFrames: number};

export const LAB_COMPS: LabComp[] = [
	{id: 'effects', label: 'Efekti (CSS/SVG)', component: EffectsComp, durationInFrames: 1},
	...SAMPLES.map((p) => ({id: p.id, label: p.title, component: ProjectVideo, props: {project: p, mode: 'render'}, durationInFrames: durationInFrames(p)})),
];
