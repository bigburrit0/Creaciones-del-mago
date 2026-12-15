// El creador se publica en creacionesdelmago.com/lampara/ (GitHub Pages, sitio estático).
// `npm run build` escribe el resultado en /lampara de la raíz del repo, igual que build.py
// escribe el index.html de la raíz. Las fuentes y el logo se toman de la web (/fonts, /assets).
import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';

export default defineConfig({
  root: fileURLToPath(new URL('.', import.meta.url)),
  base: '/lampara/',
  publicDir: false,
  build: {
    outDir: fileURLToPath(new URL('../../lampara', import.meta.url)),
    emptyOutDir: true,
    target: 'es2020',
    assetsInlineLimit: 0,
    chunkSizeWarningLimit: 1200,
    rollupOptions: {
      output: { manualChunks: (id) => (id.includes('node_modules/three') ? 'three' : id.includes('manifold-3d') ? 'manifold' : undefined) },
    },
  },
  server: { port: 5173 },
});
