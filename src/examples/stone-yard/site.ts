import type { Graphics } from 'pixi.js';
import type { Vec3 } from '../../core/spatial';
import { face, path3, type Project3 } from '../rigid-study-art';

export function paintStoneYard(g: Graphics, project: Project3, includeStock = true): void {
  const fill = (points: Vec3[], color: number) => face(g, project, points, color);
  const line = (points: Vec3[], color: number, width = 1) =>
    path3(g, project, points, { color, width });
  const wallZ = 300;
  const wall = (outline: [number, number][], color: number, z = wallZ) =>
    fill(outline.map(([x, y]) => [x, y, z]), color);
  const floor = (outline: [number, number][], color: number) =>
    fill(outline.map(([x, z]) => [x, 0, z]), color);

  g.rect(0, 0, 960, 540).fill(0xe9e1ca);

  // Roofs and the tops of trees sit behind the wall, with open sky above the work area.
  wall([[-995, 320], [-995, 403], [-643, 403], [-643, 320]], 0xc6ad8d, 660);
  wall([[-1028, 400], [-828, 503], [-617, 400]], 0xb48970, 665);
  wall([[-828, 503], [-757, 487], [-572, 407], [-617, 400]], 0xa77d67, 660);
  wall([[-655, 320], [-655, 376], [-393, 376], [-393, 320]], 0xd5bc97, 660);
  wall([[-687, 372], [-562, 434], [-526, 434], [-373, 372]], 0xbd9676, 655);
  wall([[360, 305], [371, 390], [427, 421], [482, 412], [509, 450], [568, 465],
    [616, 432], [664, 440], [716, 407], [756, 382], [772, 305]], 0xa1a88a, 643);
  wall([[538, 320], [563, 401], [607, 418], [647, 399], [686, 423], [730, 409],
    [774, 444], [833, 437], [885, 393], [914, 320]], 0x8e9b81, 563);

  g.rect(0, 388, 960, 152).fill(0xcbb08d);
  floor([[-1200, -340], [1200, -340], [1200, wallZ], [-1200, wallZ]], 0xd2b995);
  floor([[-1200, 245], [1200, 245], [1200, wallZ], [-1200, wallZ]], 0xbba183);
  // Broad slabs with staggered joints and a few quiet changes of stone.
  floor([[-299, -60], [-80, -60], [-80, 65], [-299, 65]], 0xcfb590);
  floor([[140, 65], [357, 65], [357, 176], [140, 176]], 0xd6bc98);
  floor([[-615, 176], [-405, 176], [-405, 245], [-615, 245]], 0xc6ab88);
  const seams = [[-310, -170, 0], [-170, -60, 88], [-60, 65, -79], [65, 176, -30],
    [176, 245, 38], [245, wallZ, 102]];
  for (const [near, far, offset] of seams) {
    line([[-1200, 0, near], [1200, 0, near]], 0xb79d7c, 0.8);
    for (let x = -735 + offset; x < 750; x += 218) {
      line([[x, 0, near], [x, 0, far]], 0xb79d7c, 0.8);
    }
  }

  wall([[-850, 0], [850, 0], [850, 325], [-850, 325]], 0xcfb28d);
  wall([[-850, 0], [850, 0], [850, 27], [-850, 27]], 0xbba07f);
  wall([[-850, 316], [850, 316], [850, 325], [-850, 325]], 0xdfc49c);
  const courses = [27, 71, 117, 167, 214, 265, 316];
  for (let row = 0; row < courses.length - 1; row++) {
    const low = courses[row];
    const high = courses[row + 1];
    const offset = row % 2 === 0 ? 0 : 63;
    for (let column = 0; column < 13; column++) {
      const left = -765 + column * 123 + offset;
      const right = left + 123;
      if ((column + row * 3) % 5 === 1) {
        wall([[left + 1, low + 1], [right - 1, low + 1], [right - 1, high - 1],
          [left + 1, high - 1]], 0xd3b792);
      }
      const joint = left + (column % 3 - 1) * 3;
      line([[left, low, wallZ], [joint, (low + high) / 2, wallZ], [left, high, wallZ]], 0xc2a680, 0.8);
    }
    line([[-850, low, wallZ], [850, low, wallZ]], 0xc3a781, 0.9);
  }
  line([[-850, 316, wallZ], [850, 316, wallZ]], 0xbfa17a);

  // Recessed arch on the right. The jamb and threshold disclose the wall thickness.
  wall([[343, 0], [343, 155], [356, 187], [380, 211], [414, 222], [450, 218],
    [480, 200], [502, 172], [509, 146], [509, 0]], 0xb39878, 298);
  wall([[356, 0], [356, 150], [368, 179], [391, 199], [418, 209], [445, 204],
    [471, 190], [490, 165], [495, 146], [495, 0]], 0x6f6c5d, 297);
  wall([[356, 0], [356, 150], [368, 179], [391, 199], [418, 209], [410, 183],
    [390, 163], [382, 139], [382, 0]], 0xa28b70, 296);
  floor([[356, 297], [495, 297], [463, 258], [325, 225], [295, 234]], 0xb39a7d);
  line([[356, 0, 296], [495, 0, 296]], 0xa58e70, 1.2);
  for (const [innerX, innerY, outerX, outerY] of [
    [356, 150, 343, 155], [368, 179, 356, 187], [391, 199, 380, 211],
    [418, 209, 414, 222], [445, 204, 450, 218], [471, 190, 480, 200],
    [490, 165, 502, 172],
  ]) {
    line([[innerX, innerY, 295], [outerX, outerY, 295]], 0x9d8367, 0.8);
  }

  if (!includeStock) return;
  // Low stockpiles stay outside the figure's working space.
  const stock = (x: number, z: number, y: number, w: number, depth: number, height: number) => {
    const top = y + height;
    fill([[x, y, z + depth], [x, y, z], [x, top, z], [x, top, z + depth]], 0xa38867);
    fill([[x + w, y, z], [x + w, y, z + depth], [x + w, top, z + depth], [x + w, top, z]], 0xb09473);
    fill([[x, y, z], [x + w, y, z], [x + w, top, z], [x, top, z]], 0xb89b74);
    fill([[x, top, z], [x + w, top, z], [x + w, top, z + depth], [x, top, z + depth]], 0xdcc19a);
    line([[x + 1, top, z], [x + w - 1, top, z]], 0xe6cba2, 0.9);
  };
  floor([[-439, 111], [-302, 111], [-287, 197], [-420, 221]], 0xb8a080);
  stock(-418, 174, 0, 112, 48, 16);
  stock(-425, 129, 0, 115, 46, 19);
  stock(-414, 138, 19, 91, 48, 15);
  stock(-409, 148, 34, 76, 32, 12);
  floor([[311, 104], [493, 104], [507, 185], [346, 194]], 0xbba181);
  stock(390, 155, 0, 89, 46, 21);
  stock(329, 123, 0, 105, 53, 17);
  stock(346, 133, 17, 75, 35, 12);
}
