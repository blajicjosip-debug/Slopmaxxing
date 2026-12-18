// Asset URLs are resolved against the page's own URL, not the domain root.
// (Learned in tests: staticFile() with a leading slash breaks when the app
// lives in a sub-path, e.g. a claude.ai artifact or a preview deployment.)
export const asset = (p: string): string => {
	if (/^(https?:|blob:|data:)/.test(p)) return p;
	return new URL(p.replace(/^\/+/, ''), document.baseURI).href;
};
