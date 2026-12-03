import {lanternFlightSettings} from './settings';

export const lanternEvents = {contact: 55, landing: 84} as const;
export const lanternRelease = 69;
export type Point = {x: number; y: number};
const clamp = (n: number) => Math.max(0, Math.min(1, n));
const mix = (a: number, b: number, u: number) => a + (b - a) * u;
const smooth = (n: number) => {const t = clamp(n); return t * t * (3 - 2 * t);};
const blend = (a: Point, b: Point, u: number): Point => ({x: mix(a.x, b.x, u), y: mix(a.y, b.y, u)});
const shift = (p: Point, x: number, y: number): Point => ({x: p.x + x, y: p.y + y});
export const lanternLayout = {
  pivot: {x: 473, y: 29}, cushion: {x: 597, y: 275}, brass: {x: 572, y: 301},
  coverDelay: 0,
};

export function lanternPose(seconds: number, layout = lanternLayout) {
  const f = seconds * lanternFlightSettings.fps;
  const {contact, landing} = lanternEvents;
  const closeUp = smooth((f - 22) / 28);
  const camera = {zoom: 1 + .72 * closeUp, x: 360 + 126 * closeUp, y: 200 + 7 * closeUp};
  const angle = .075 * Math.sin((f - contact) / 11)
    + .13 * Math.sin(Math.max(0, f - contact) / 5) * Math.exp(-Math.max(0, f - contact) / 12);
  const bead = shift(layout.pivot, 157 * Math.sin(angle), 157 * Math.cos(angle));
  // The target is on the left cheek of the wooden bead; the hooked tip is shared by the drawing.
  const touch = shift(bead, -5, 1);
  const hanging = shift(touch, -22, -9);
  const rest = shift(layout.cushion, 0, -13);
  const flight = clamp(f / contact);
  const approach = blend({x: 63, y: 223}, hanging, smooth(flight));
  approach.x -= 2.4 * (contact - f) * flight ** 7;
  approach.y -= 56 * Math.sin(Math.PI * flight) ** 2 + 11 * Math.sin(2 * Math.PI * flight);
  const drop = clamp((f - lanternRelease) / (landing - lanternRelease));
  const takeoff = blend(hanging, rest, smooth(drop));
  takeoff.x -= 2.6 * (f - lanternRelease) * (1 - drop) ** 3;
  takeoff.y += 14 * Math.sin(Math.PI * drop) ** 2 - 2.2 * (landing - f) * drop ** 6;
  const body = f < contact ? approach : f <= lanternRelease ? hanging : f < landing ? takeoff : rest;
  const withdraw = smooth((f - lanternRelease) / 3);
  const grip = shift(body, 22 - 10 * withdraw, 9 + 3 * withdraw);
  const source = shift(body, -17, 3);
  const screenX = (.5 + (source.x - camera.x) * camera.zoom / lanternFlightSettings.width);
  const roomPan = Math.max(-1, Math.min(1, 2 * source.x / lanternFlightSettings.width - 1));
  const cover = smooth((f - landing - layout.coverDelay) / 7);
  const light = 1 - cover;
  const flutter = (1 - smooth((f - contact + 3) / 5) + smooth((f - lanternRelease + 1) / 3)) *
    (1 - smooth((f - landing + 3) / 5));
  const wingHeight = (12 + 19 * flutter * (.5 + .5 * Math.cos(f * 1.24))) * (1 - cover);
  const receiver = (origin: Point, dx: number, dy: number, reach: number) => {
    const at = shift(origin, dx, dy);
    return {...at, energy: light * smooth(1 - Math.hypot(source.x - at.x, source.y - at.y) / reach)};
  };
  return {frame: f, body, bead, pivot: layout.pivot, grip, touch, source, screenX, roomPan,
    camera, light, cover, wingHeight, cushion: layout.cushion, brass: layout.brass,
    clothLight: receiver(layout.cushion, -18, 2, 128), brassLight: receiver(layout.brass, 0, 0, 146),
    impact: Math.sin(Math.PI * clamp((f - contact) / 7))};
}

export type LanternPose = ReturnType<typeof lanternPose>;
