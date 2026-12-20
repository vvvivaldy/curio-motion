import {viewerSources} from './scripts/lib/viewer-sources.mjs';
import { defineConfig } from 'vite';
import { resolve } from 'node:path';
import { sourceSnapshot } from './scripts/lib/authoring.mjs';
import {localSoundChoices} from './scripts/lib/local-sound-choices.mjs';
const buildFolders=['qa','outputs','dist','.curio-local'].map(folder=>resolve(folder,'**'));
export default defineConfig(async () => ({
  define: { __CURIO_REVIEW_REVISION__: JSON.stringify((await sourceSnapshot()).sha256) },
  plugins: [localSoundChoices,viewerSources()],
  cacheDir: '.vite-cache',
  optimizeDeps: { include: ['react/jsx-dev-runtime'] },
  server: { watch: { ignored: buildFolders } },
  build: { target: 'es2022', rollupOptions: { input: {
    scene: resolve('index.html'), player: resolve('player.html'), viewer: resolve('viewer.html'),
  } } },
}));
