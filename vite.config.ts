import { defineConfig } from 'vite';
import { resolve } from 'node:path';
const buildFolders=['qa','outputs','dist'].map(folder=>resolve(folder,'**'));
export default defineConfig({
  cacheDir: '.vite-cache',
  server: { watch: { ignored: buildFolders } },
  build: { target: 'es2022', rollupOptions: { input: {
    scene: resolve('index.html'), player: resolve('player.html'), viewer: resolve('viewer.html'),
  } } },
});
