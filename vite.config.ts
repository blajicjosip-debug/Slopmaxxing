import {defineConfig} from 'vite';
import react from '@vitejs/plugin-react';
import {resolve} from 'node:path';

// base './' so the build works from any sub-path (claude.ai artifact, Vercel, GitHub Pages…).
export default defineConfig({
	base: './',
	plugins: [react()],
	build: {
		target: 'es2022',
		chunkSizeWarningLimit: 4000,
		rollupOptions: {
			input: {
				main: resolve(__dirname, 'index.html'),
				lab: resolve(__dirname, 'lab.html'),
			},
		},
	},
});
