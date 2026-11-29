import type {Graphics} from 'pixi.js';
import type {Point2} from '../core/spatial';

export function paintLeaf(g: Graphics, origin: Point2, angle: number, size: number, color: number, roll = 1) {
  const c = Math.cos(angle), s = Math.sin(angle);
  const at = (x: number, y: number): Point2 =>
    [origin[0] + size * (x * c - y * roll * s), origin[1] + size * (x * s + y * roll * c)];
  g.moveTo(...origin).bezierCurveTo(...at(.27, -.37), ...at(.69, -.38), ...at(1, -.07))
    .bezierCurveTo(...at(.75, .18), ...at(.30, .29), ...origin).closePath().fill(color)
    .stroke({color: 0x655940, width: Math.min(1.25, size * .065), alpha: .8, join: 'round'});
  g.moveTo(...origin).quadraticCurveTo(...at(.49, -.02), ...at(.85, -.075))
    .stroke({color: 0xe3c484, width: .85, alpha: .70, cap: 'round'});
}
