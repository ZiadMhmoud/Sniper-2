import { defineConfig } from 'vite';

export default defineConfig({
  base: './',                                     // the build works from any folder
  server: { port: 5317, strictPort: true },
  optimizeDeps: { entries: ['index.html', 'menu.html'] },   // ignore the reference projects in this folder
  build: { rollupOptions: { input: { game: 'index.html', menu: 'menu.html' } } },
});
