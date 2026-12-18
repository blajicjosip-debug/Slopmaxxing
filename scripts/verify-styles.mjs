// Compares the live preview (DOM) with @remotion/web-renderer output, frame by frame.
// Usage: node scripts/verify-styles.mjs [baseUrl] [compId…]
//   baseUrl defaults to http://localhost:5173/ (npm run dev)
// Writes side-by-side PNGs and a report to scratch/verify/.
import {createRequire} from 'node:module';
const {chromium} = createRequire(import.meta.url)('playwright'); // pre-installed globally
import fs from 'node:fs';
import path from 'node:path';

const base = process.argv[2] || 'http://localhost:5173/';
const only = process.argv.slice(3);
const out = path.resolve('scratch/verify');
fs.mkdirSync(out, {recursive: true});

const browser = await chromium.launch({args: ['--autoplay-policy=no-user-gesture-required']});
const ctx = await browser.newContext({viewport: {width: 1080, height: 1920}, deviceScaleFactor: 1});
const page = await ctx.newPage();
page.on('pageerror', (e) => console.error('pageerror', e.message));
await page.goto(base + 'lab.html');
await page.waitForFunction(() => window.labComps);
const comps = await page.evaluate(() => window.labComps);
const effects = await page.evaluate(() => window.labEffects);

// Diff two PNG data URLs inside the browser; returns per-cell mean abs diff (0..255).
const diff = (a, b, cols, rows) =>
	page.evaluate(
		async ({a, b, cols, rows}) => {
			const load = (u) => new Promise((r) => {const i = new Image(); i.onload = () => r(i); i.src = u;});
			const [ia, ib] = await Promise.all([load(a), load(b)]);
			const px = (img) => {const c = new OffscreenCanvas(1080, 1920); const x = c.getContext('2d'); x.drawImage(img, 0, 0, 1080, 1920); return x.getImageData(0, 0, 1080, 1920).data;};
			const pa = px(ia), pb = px(ib);
			const cw = 1080 / cols, ch = Math.floor(1920 / rows);
			const res = [];
			for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
				let s = 0, n = 0, big = 0;
				for (let y = r * ch + 2; y < (r + 1) * ch - 2; y += 2) for (let x = c * cw + 2; x < (c + 1) * cw - 2; x += 2) {
					const i = (y * 1080 + x) * 4;
					const d = (Math.abs(pa[i] - pb[i]) + Math.abs(pa[i + 1] - pb[i + 1]) + Math.abs(pa[i + 2] - pb[i + 2])) / 3;
					s += d; n++; if (d > 40) big++;
				}
				res.push({mean: s / n, big: big / n});
			}
			return res;
		},
		{a, b, cols, rows},
	);

const report = [];
for (const c of comps) {
	if (only.length && !only.includes(c.id)) continue;
	const frames = c.id === 'effects' ? [0] : [...new Set([0, 15, 45, 75, 120, 200, 300, 420, 600, 800].filter((f) => f < c.durationInFrames)).add(c.durationInFrames - 1)];
	for (const f of frames) {
		const refPage = await ctx.newPage();
		await refPage.goto(`${base}lab.html#ref:${c.id}:${f}`);
		await refPage.waitForSelector('#ref');
		await refPage.evaluate(() => document.fonts.ready);
		await refPage.waitForTimeout(1500); // images/fonts settle
		const shot = await refPage.locator('#ref').screenshot();
		await refPage.close();
		const refUrl = 'data:image/png;base64,' + shot.toString('base64');
		const t0 = Date.now();
		const rendered = await page.evaluate(({id, f}) => window.labRender(id, f), {id: c.id, f});
		const ms = Date.now() - t0;
		fs.writeFileSync(path.join(out, `${c.id}_${f}_ref.png`), shot);
		fs.writeFileSync(path.join(out, `${c.id}_${f}_render.png`), Buffer.from(rendered.split(',')[1], 'base64'));
		if (c.id === 'effects') {
			const cells = await diff(refUrl, rendered, 4, Math.ceil(effects.length / 4));
			effects.forEach((e, i) => report.push({comp: 'effects', id: e.id, label: e.label, mean: +cells[i].mean.toFixed(2), big: +(cells[i].big * 100).toFixed(1)}));
		} else {
			const cells = await diff(refUrl, rendered, 1, 1);
			report.push({comp: c.id, frame: f, mean: +cells[0].mean.toFixed(2), big: +(cells[0].big * 100).toFixed(1), ms});
		}
	}
}
await browser.close();

// Whole frames with halftone photos get a little slack: sub-pixel resampling of fine dots, invisible to the eye.
const ok = (r) => (r.comp === 'effects' ? r.mean < 4 && r.big < 1.5 : r.mean < 5 && r.big < 3);
for (const r of report) console.log(`${ok(r) ? 'OK  ' : 'FAIL'} ${r.comp} ${r.id ?? 'frame ' + r.frame}${r.label ? ' (' + r.label + ')' : ''}  diff=${r.mean} big=${r.big}%${r.ms ? ' ' + r.ms + 'ms' : ''}`);
fs.writeFileSync(path.join(out, 'report.json'), JSON.stringify(report, null, 1));
process.exitCode = report.every(ok) ? 0 : 1;
