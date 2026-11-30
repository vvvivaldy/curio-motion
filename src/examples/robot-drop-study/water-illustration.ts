import type {Graphics} from 'pixi.js';
import type {Point2} from '../../core/spatial';
import type {waterAt} from './motion';

type WaterDrawing = ReturnType<typeof waterAt>;

function ribbon(g: Graphics, stream: WaterDrawing[number]['stream']) {
  if (stream.length < 2) return;
  const edges = (shift: number, scale: number) => stream.map(({point, width}, i): Point2 => {
    const [x, y] = point;
    const [beforeX, beforeY] = stream[Math.max(0, i - 1)].point;
    const [afterX, afterY] = stream[Math.min(i + 1, stream.length - 1)].point;
    const dx = afterX - beforeX, dy = afterY - beforeY;
    const span = Math.hypot(dx, dy);
    if (span === 0) return point;
    const offset = width * (shift + scale) / span;
    return [x - dy * offset, y + dx * offset];
  });
  g.poly([...edges(0, -.54), ...edges(0, .54).reverse()].flat()).fill(0x4c91ae);
  g.poly([...edges(-.13, -.20), ...edges(-.13, .20).reverse()].flat()).fill(0xa0d3dc);
}

export function paintWater(g: Graphics, water: WaterDrawing) {
  g.clear();
  for (const {stream, impact} of water) {
    ribbon(g, stream);
    if (!impact || impact.power <= 0) continue;
    const {point: [x, y], power, phase} = impact;
    const spread = 4.8 + .95 * Math.sin(phase);
    g.ellipse(x, y, spread + 2.2, 1.9)
      .stroke({color: 0xb5dce1, width: 1.3, alpha: .63 * power});
    for (const side of [-1, 1]) {
      const pulse = .55 + .45 * Math.sin(phase + side * .6) ** 2;
      const span = (5 + 4 * pulse) * power;
      g.moveTo(x, y).quadraticCurveTo(x + side * span * .55, y - 4 - 5 * pulse,
        x + side * span, y - 2 - 3 * pulse)
        .stroke({color: 0x79b9cb, width: 1.65, alpha: power * .95, cap: 'round'});
      g.ellipse(x + side * (span + 1), y - 4 - 3 * pulse, 1.7, 1.15)
        .fill({color: 0xbbdce2, alpha: power * pulse});
    }
  }
}
