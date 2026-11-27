import { writeFile } from 'node:fs/promises';
import puppeteer from 'puppeteer-core';
import { createServer } from 'vite';
import { findTool } from './tools.mjs';

// Run from the repository root. An optional positional argument saves the JSON receipt.
const server = await createServer({ server: { host: '127.0.0.1', port: 0 }, logLevel: 'error' });
let browser;
try {
  await server.listen();
  browser = await puppeteer.launch({
    executablePath: findTool('chrome'), headless: true,
    args: ['--no-sandbox', '--enable-unsafe-swiftshader'],
  });
  const page = await browser.newPage();
  await page.goto('http://127.0.0.1:' + server.httpServer.address().port + '/?example=bookbinder-grip');
  await page.waitForFunction(() => document.documentElement.dataset.ready === '1');
  const result = await page.evaluate(async () => {
    const { createPixiStage } = await import('/src/core/stage.ts');
    const { bookbinderGripScene: scene, gripFrames } = await import('/src/examples/bookbinder/grip-scene.ts');
    const { width, height } = scene.settings;
    const pixels = document.createElement('canvas');
    pixels.width = width;
    pixels.height = height;
    const ctx = pixels.getContext('2d', { willReadFrequently: true });
    async function fixture(background) {
      const host = document.createElement('div');
      let parts;
      const stage = await createPixiStage(host, { ...scene, settings: { ...scene.settings, background },
        createDrawing(root) { parts = scene.createDrawing(root); return parts; },
      });
      const { atlas, fingers, forearm } = parts;
      const group = atlas.parent;
      if (fingers.parent !== group) throw Error('Expected rear pads and whole atlas to share a coordinate frame.');
      const visibility = group.children.map(child => child.visible);
      function sample(frame, mode) {
        const flip = ['padsInFront', 'reversedPair', 'clearance'].includes(mode);
        group.children.forEach((child, i) => {
          if (mode === 'book') child.visible = child === atlas;
          else if (mode === 'clearance') child.visible = child === atlas || child === fingers || child === forearm;
          else if (mode === 'pair' || mode === 'reversedPair') child.visible = child === atlas || child === fingers;
          else child.visible = visibility[i] && (child !== fingers || mode !== 'withoutPads');
        });
        if (flip) group.swapChildren(fingers, atlas);
        try {
          stage.draw(frame);
          ctx.drawImage(host.querySelector('canvas'), 0, 0);
          return ctx.getImageData(0, 0, width, height).data;
        } finally {
          if (flip) group.swapChildren(fingers, atlas);
        }
      }
      return { sample, destroy: () => stage.destroy() };
    }
    const black = await fixture(0x000000), white = await fixture(0xffffff);
    function colorDiff(a, b, i) {
      return Math.max(Math.abs(a[i] - b[i]), Math.abs(a[i+1] - b[i+1]), Math.abs(a[i+2] - b[i+2]));
    }
    const records = [];
    try {
      const checkedFrames = [['rest', 0], ...Object.entries(gripFrames).filter(([phase]) =>
        ['ready', 'touch', 'closed', 'pickup', 'raised', 'tilted', 'landed', 'release', 'open'].includes(phase))];
      for (const [phase, frame] of checkedFrames) {
        window.demo.render(frame);
        ctx.drawImage(document.querySelector('canvas'), 0, 0);
        const direct = ctx.getImageData(0, 0, width, height).data;
        const dark = black.sample(frame, 'book'), light = white.sample(frame, 'book');
        const normal = black.sample(frame, 'normal'), without = black.sample(frame, 'withoutPads');
        const reversed = black.sample(frame, 'padsInFront');
        const pair = black.sample(frame, 'pair'), reversedPair = black.sample(frame, 'reversedPair');
        const opaque = new Uint8Array(width * height);
        for (let i = 0; i < opaque.length; i++) opaque[i] = Number(colorDiff(dark, light, i*4) <= 1);
        let area = 0, leaked = 0, wrongOrder = 0, pairWrong = 0, visiblePads = 0;
        for (let i = width+1; i < opaque.length-width-1; i++) {
          const change = colorDiff(normal, without, i*4) > 4;
          if (change) visiblePads++;
          // Ignore the antialiased silhouette, including pixels immediately adjacent to it.
          if (!(opaque[i] && opaque[i-1] && opaque[i+1] && opaque[i-width] && opaque[i+width])) continue;
          area++;
          if (colorDiff(normal, direct, i*4) > 4) throw Error(phase + ': diagnostic differs from standard preview inside book');
          if (change || colorDiff(pair, dark, i*4) > 4) leaked++;
          if (colorDiff(reversedPair, dark, i*4) > 4) pairWrong++;
          if (colorDiff(reversed, without, i*4) > 4) wrongOrder++;
        }
        if (area < 100 || leaked) throw Error(phase + ': book area ' + area + ', leaking rear-pad pixels ' + leaked);
        records.push({ phase, frame, opaqueInteriorPixels: area, leakingPixels: leaked, isolatedReversedOrderPixels: pairWrong, reversedInFullScenePixels: wrongOrder, visibleRearPadPixels: visiblePads });
      }
      for (const phase of ['closed', 'raised', 'tilted', 'landed']) {
        const record = records.find(r => r.phase === phase);
        if (record.reversedInFullScenePixels < 5) throw Error(phase + ': reversed order is visually indistinguishable');
        if (record.visibleRearPadPixels < 5) throw Error(phase + ': the complete rear finger outline is hidden');
      }
      for (const phase of ['rest', 'ready', 'open']) {
        if (records.find(r => r.phase === phase).visibleRearPadPixels < 100) throw Error(phase + ': fingers disappear before or after the grip');
      }
      // The book is stationary while the empty hand travels from/to rest.
      // Include rear pads in front on purpose: even a hidden early overlap counts.
      const clearance = [];
      for (const [begin, end] of [[0, gripFrames.ready], [gripFrames.clear, scene.settings.durationInFrames - 1]]) {
        const dark = black.sample(begin, 'book'), light = white.sample(begin, 'book');
        const interior = [];
        for (let y = 1; y < height-1; y++) for (let x = 1; x < width-1; x++) {
          const i = (y*width+x)*4;
          if ([i,i-4,i+4,i-width*4,i+width*4].every(j => colorDiff(dark, light, j) <= 1)) interior.push(i);
        }
        let maxOverlapPixels = 0, worstFrame = begin;
        for (let frame = begin; frame <= end; frame++) {
          const probe = black.sample(frame, 'clearance');
          const overlap = interior.reduce((n, i) => n + Number(colorDiff(probe, dark, i) > 12), 0);
          if (overlap > maxOverlapPixels) { maxOverlapPixels = overlap; worstFrame = frame; }
        }
        clearance.push({ begin, end, maxOverlapPixels, worstFrame });
      }
      return { width, height, clearance, method: 'Actual Pixi scene, rear pads shown/hidden and swapped with the entire atlas. Opaque book mask from black and white mattes, eroded one pixel.', records };
    } finally {
      white.destroy(); black.destroy();
    }
  });
  if (process.argv[2]) await writeFile(process.argv[2], JSON.stringify(result, null, 2) + '\n');
  console.table(result.records);
  console.table(result.clearance);
  if (result.clearance.some(range => range.maxOverlapPixels > 0)) throw Error('Empty hand crosses book silhouette during free approach or withdrawal');
} finally {
  await browser?.close();
  await server.close();
}
