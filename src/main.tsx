import React from 'react';
import {createRoot} from 'react-dom/client';
import {App} from './app/App';
import './app/app.css';

createRoot(document.getElementById('root')!).render(<App />);

// PWA: only where service workers are allowed (not inside the claude.ai preview frame).
if ('serviceWorker' in navigator && window.top === window && import.meta.env.PROD) {
	navigator.serviceWorker.register('./sw.js').catch(() => {});
}
