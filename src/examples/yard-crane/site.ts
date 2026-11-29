import type { Graphics } from 'pixi.js';
import { pointInFrame3, yawFrame3 } from '../../core/frame3';
import type { Point2, Vec3 } from '../../core/spatial';

type Project = (point: Vec3) => Point2;
type Palette = readonly [top: number, front: number, side: number];

function polygon(g: Graphics, points: readonly Point2[], color: number) {
  g.poly(points.flat()).fill(color);
}

function area(points: readonly Point2[]) {
  return points.reduce((sum, [x, y], index) => {
    const [nextX, nextY] = points[(index + 1) % points.length];
    return sum + x * nextY - y * nextX;
  }, 0);
}

export function paintSite(
  g: Graphics,
  project: (point: Vec3) => Point2,
  pads: readonly { centre: Vec3; top: number; yaw: number }[],
): void {
  const plane = (points: Vec3[], color: number) => polygon(g, points.map(project), color);
  const stroke = (from: Vec3, to: Vec3, color: number, width = 1) => {
    const a = project(from);
    const b = project(to);
    g.moveTo(...a).lineTo(...b).stroke({ color, width });
  };
  const slab = (x0: number, x1: number, z0: number, z1: number, y: number, color: number) =>
    plane([[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]], color);
  const box = (
    transform: Project, x0: number, x1: number, z0: number, z1: number,
    low: number, high: number, colors: Palette,
  ) => {
    const ring = (y: number) => ([
      [x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1],
    ] satisfies Vec3[]).map(transform);
    const bottom = ring(low);
    const top = ring(high);
    for (let index = 0; index < 4; index++) {
      const next = (index + 1) % 4;
      const face = [bottom[index], bottom[next], top[next], top[index]];
      if (area(face) < 0) polygon(g, face, colors[index % 2 === 0 ? 1 : 2]);
    }
    if (area(top) < 0) polygon(g, top, colors[0]);
  };

  g.rect(0, 0, 960, 540).fill(0xe3e6de);
  // Two long, shallow breaks in the cloud cover leave the boom's silhouette clear.
  polygon(g, [[0, 74], [101, 66], [208, 72], [293, 87], [244, 91], [92, 84], [0, 89]], 0xe9ebe2);
  polygon(g, [[655, 98], [720, 83], [854, 76], [960, 62], [960, 82], [837, 94], [735, 103]], 0xebede4);

  // Distant masonry, interrupted rooflines and a low opening behind the work area.
  box(project, -1160, -550, 975, 1340, 0, 220, [0xc5cdca, 0xc2cbc9, 0xb6c1c1]);
  box(project, -1020, -745, 940, 1160, 0, 307, [0xc5ccca, 0xb5c1c1, 0xacb9bc]);
  box(project, 510, 1110, 935, 1320, 0, 228, [0xcad0c8, 0xc0c9c4, 0xb6c1bf]);
  box(project, 815, 1055, 895, 1210, 0, 348, [0xc2cdc9, 0xb1c0c2, 0xa7b8bc]);

  box(project, -1150, 1160, 590, 675, -15, 48, [0xc8c7b4, 0xa8b5b3, 0x9eadaa]);
  for (let x = -972; x < 1050; x += 172) {
    stroke([x, 8, 589], [x, 45, 589], 0x94a5a4);
  }

  const scaffold = (x0: number, bays: number, z: number, levels: number) => {
    const bay = 103;
    const deck = 74;
    const width = bays * bay;
    const backing: Palette = [0xbdc7c1, 0xaebdbc, 0x9dadaf];
    const boards: Palette = [0xd1be95, 0xa99975, 0x8e876c];
    box(project, x0 + 16, x0 + width - 11, z + 105, z + 208, 0, levels * deck - 12, backing);
    for (let level = 0; level < levels; level++) {
      const y = level * deck;
      for (let column = 0; column < bays; column++) {
        const x = x0 + column * bay;
        plane([[x + 24, y + 12, z + 104], [x + 72, y + 12, z + 104],
          [x + 72, y + 56, z + 104], [x + 24, y + 56, z + 104]], 0x8e9fa3);
      }
      box(project, x0 - 7, x0 + width + 7, z - 8, z + 101, y + 60, y + 67, boards);
      stroke([x0, y + 94, z], [x0 + width, y + 94, z], 0x869c9f, 1.5);
    }
    for (let column = 0; column <= bays; column++) {
      const x = x0 + column * bay;
      stroke([x, 0, z], [x, levels * deck + 26, z], 0x788f95, 2.4);
      stroke([x, levels * deck + 26, z], [x, levels * deck + 26, z + 95], 0x9ba9a4, 1.4);
    }
    for (let level = 0; level < levels; level++) {
      const x = x0 + (level % bays) * bay;
      const y = level * deck;
      stroke([x, y + 5, z], [x + bay, y + 67, z], 0x84999b, 1.4);
    }
  };
  scaffold(-879, 3, 558, 2);
  scaffold(484, 4, 535, 3);

  // A shallow front fascia separates the slab from the foreground.
  g.rect(0, 384, 960, 156).fill(0xc3b494);
  slab(-1400, 1400, -330, 590, -13, 0xb7aa8b);
  plane([[-1350, 0, -330], [1350, 0, -330], [1350, -12, -330], [-1350, -12, -330]], 0xa19377);
  slab(-1350, 1350, -330, 590, 0, 0xd6c6a5);
  slab(-1350, 1350, -330, -220, 0, 0xcdbb98);
  const seam = 0xbeae8d;
  for (const z of [-220, -25, 188, 393]) {
    stroke([-1350, 0, z], [1350, 0, z], seam, 0.85);
  }
  const bays = [[-330, -220], [-220, -25], [-25, 188], [188, 393], [393, 590]];
  bays.forEach(([near, far], index) => {
    for (let x = -998 + (index % 2) * 93; x < 1020; x += 207) {
      stroke([x, 0, near], [x, 0, far], seam, 0.85);
    }
  });
  stroke([-1350, 0, -330], [1350, 0, -330], 0xe3d3b1, 1.8);

  // Stock stays at the sides, leaving an uninterrupted field under the load path.
  const timber: Palette = [0xc5a97c, 0x9e815d, 0xaf936c];
  const concrete: Palette = [0xb9c4bc, 0x93a5a5, 0x9fafab];
  for (const z of [-49, -21, 7]) {
    box(project, -590, -399, z, z + 24, 0, 11, timber);
  }
  for (const z of [-33, -5]) {
    box(project, -575, -406, z, z + 22, 11, 22, timber);
    stroke([-561, 22.1, z + 8], [-432, 22.1, z + 10], 0xaa8c63, 0.8);
  }
  for (const z of [147, 105]) {
    for (const x of [387, 441, 495]) {
      box(project, x, x + 49, z, z + 37, 0, 24, concrete);
    }
  }
  box(project, 449, 498, 127, 164, 24, 47, concrete);

  const wood: readonly Palette[] = [
    [0xcaa575, 0x9c7e57, 0xac8e64],
    [0x9cafb0, 0x687f85, 0x778f94],
  ];
  // Use the scene's support heights and yaw verbatim for the visible contact faces.
  for (const { pad, index } of pads.map((pad, index) => ({ pad, index }))
    .sort((a, b) => b.pad.centre[2] - a.pad.centre[2])) {
    const frame = yawFrame3(pad.centre, pad.yaw);
    const at: Project = (point) => project(pointInFrame3(frame, point));
    const colors = wood[index % wood.length];
    polygon(g, [[-56, 0, -57], [57, 0, -57], [61, 0, 52], [-49, 0, 58]]
      .map(([x, y, z]) => at([x, y, z])), 0xbca785);
    for (const [near, far] of [[22, 44], [-10, 10], [-44, -22]]) {
      box(at, -47, 47, near, far, 0, pad.top - 6, [colors[1], colors[1], colors[2]]);
    }
    box(at, -50, 50, -50, 50, pad.top - 6, pad.top, colors);
    for (const x of [-30, -10, 10, 30]) {
      g.moveTo(...at([x, pad.top, -49]))
        .lineTo(...at([x, pad.top, 49]))
        .stroke({ color: colors[1], width: 0.8, alpha: 0.65 });
    }
    for (const x of [-43, 43]) {
      for (const z of [-39, 39]) {
        g.circle(...at([x, pad.top, z]), 1.05).fill(colors[1]);
      }
    }
  }
}
