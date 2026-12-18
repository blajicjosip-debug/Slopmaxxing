import {loadFont} from '@remotion/fonts';
import {asset} from './assets';

/** Every font a style may use. Ids are what the project JSON stores. */
export const FONTS = {
	archivo: {family: 'Archivo Black', file: 'ArchivoBlack-Regular.ttf', label: 'Archivo Black'},
	anton: {family: 'Anton', file: 'Anton-Regular.ttf', label: 'Anton'},
	bebas: {family: 'Bebas Neue', file: 'BebasNeue.ttf', label: 'Bebas Neue'},
	serif: {family: 'Instrument Serif', file: 'InstrumentSerif-Regular.ttf', label: 'Instrument Serif'},
	serifIt: {family: 'Instrument Serif Italic', file: 'InstrumentSerif-Italic.ttf', label: 'Instrument Serif kurziv'},
	caveat: {family: 'Caveat', file: 'Caveat.ttf', label: 'Caveat (rukopis)'},
	courier: {family: 'Courier Prime', file: 'CourierPrime-Bold.ttf', label: 'Courier Prime'},
	marker: {family: 'Permanent Marker', file: 'PermanentMarker.ttf', label: 'Permanent Marker'},
	inter: {family: 'Inter', file: 'Inter-Bold.otf', label: 'Inter Bold'},
} as const;
export type FontId = keyof typeof FONTS;
export const FONT_IDS = Object.keys(FONTS) as FontId[];

let loaded = false;
/** Registers all fonts once. loadFont() holds the render (delayRender) until each is ready. */
export const ensureFonts = () => {
	if (loaded) return;
	loaded = true;
	for (const f of Object.values(FONTS)) {
		loadFont({family: f.family, url: asset(`fonts/${f.file}`), weight: f.family === 'Caveat' ? '400 900' : '400'}).catch(() => {});
	}
};
export const ff = (id: FontId | undefined, fallback: FontId) => `"${FONTS[id ?? fallback]?.family ?? FONTS[fallback].family}", sans-serif`;
