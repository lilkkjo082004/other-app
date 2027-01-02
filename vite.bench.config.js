import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
// Review page only: `npx vite build -c vite.bench.config.js`. Not part of the app.
export default defineConfig({ root: 'bench', plugins: [react()], base: './', define: { 'import.meta.env.VITE_NEW_VISUALS': '"1"' }, publicDir: '../public', build: { outDir: '../dist-bench', emptyOutDir: true, copyPublicDir: false } });
