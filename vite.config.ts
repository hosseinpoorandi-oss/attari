import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';

// The strict CSP in index.html blocks Vite's dev-only inline script, so drop it while developing.
const devCsp: Plugin = {
  name: 'dev-csp',
  apply: 'serve',
  transformIndexHtml: (html) => html.replace(/<meta http-equiv="Content-Security-Policy"[\s\S]*?\/>/, ''),
};

export default defineConfig({
  base: './',
  plugins: [react(), devCsp],
  server: { port: 5173, strictPort: true },
  build: { outDir: 'dist', emptyOutDir: true },
});
