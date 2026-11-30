import type { Graphics } from 'pixi.js';

function panel(g: Graphics, points: number[], color: number, alpha = 1) {
  g.poly(points).fill({ color, alpha });
}

function line(g: Graphics, points: number[], color: number, width = 1, alpha = 1) {
  g.poly(points, false).stroke({ color, width, alpha, cap: 'round', join: 'round' });
}

function ridge(g: Graphics, points: number[], color: number) {
  g.moveTo(-24, points[0]).lineTo(0, points[0]);
  for (let i = 1; i < points.length; i += 4) {
    g.bezierCurveTo(points[i], points[i + 1], points[i + 2], points[i + 3],
      points[i + 2] + 16, points[i + 3]);
  }
  g.lineTo(1024, 511).lineTo(-24, 511).closePath().fill(color);
}

function post(g: Graphics, x: number, width: number, top: number) {
  g.rect(x - width / 2, top, width, 498 - top).fill(0x485d4b);
  g.rect(x - width / 2 + 2, top, width * 0.3, 498 - top).fill(0x7a8a67);
  g.rect(x + width / 2 - 2, top, 2, 498 - top).fill(0x384d42);
}

function planter(g: Graphics, x: number, y: number, w: number, h: number, clay: number) {
  g.ellipse(x + 2, y + h, w * 0.64, 3).fill({ color: 0x37473b, alpha: 0.24 });
  panel(g, [x - w / 2, y, x + w / 2, y, x + w * 0.37, y + h, x - w * 0.37, y + h], clay);
  panel(g, [x + w * 0.12, y, x + w / 2, y, x + w * 0.37, y + h, x + w * 0.08, y + h],
    0x384238, 0.22);
  g.ellipse(x, y, w / 2, 3.8).fill(clay);
  g.ellipse(x, y - 0.7, w * 0.39, 2.2).fill(0x555947);
  line(g, [x - w * 0.42, y + 4, x + w * 0.39, y + 4], 0xd1b18b, 0.9, 0.72);
}

function sprig(g: Graphics, x: number, y: number, height: number, spread: number, color: number) {
  g.moveTo(x, y).quadraticCurveTo(x + spread * 0.35, y - height / 2, x + spread, y - height)
    .stroke({ color: 0x506649, width: 1.35 });
  for (const [t, side] of [[0.28, -1], [0.48, 1], [0.67, -1], [0.84, 1]]) {
    const fromX = x + spread * t * t;
    const fromY = y - height * t;
    const tipX = fromX + (9 + 7 * (1 - t)) * side;
    const tipY = fromY - (7 + 7 * (1 - t));
    g.moveTo(fromX, fromY)
      .quadraticCurveTo(tipX + 4 * side, fromY, tipX, tipY)
      .quadraticCurveTo(fromX + 3 * side, tipY - 3, fromX, fromY)
      .fill(color);
  }
}

export function paintGreenhouse(far: Graphics, room: Graphics): void {
  far.clear();
  room.clear();

  // Distant hills sit behind the glass, with one broad, quiet value behind the water.
  far.rect(-24, -24, 1048, 688).fill(0xd7d6aa);
  far.rect(-24, 190, 1048, 324).fill(0xc1c8a2);
  ridge(far, [331, 88, 270, 180, 291, 265, 310, 365, 295, 480, 306,
    631, 289, 777, 279, 1008, 282], 0xaebc94);
  ridge(far, [368, 99, 316, 156, 337, 218, 352, 355, 336, 509, 351,
    677, 335, 790, 332, 1008, 346], 0x99ac89);
  ridge(far, [422, 60, 382, 129, 372, 216, 395, 385, 392, 545, 399,
    696, 385, 840, 378, 1008, 387], 0x899b7b);

  // Orchard silhouettes cluster at the ends of the view.
  far.ellipse(158, 352, 47, 67).fill(0x899e7a);
  far.ellipse(196, 359, 38, 58).fill(0x889d76);
  far.ellipse(128, 346, 33, 47).fill(0x96ab83);
  line(far, [171, 410, 172, 338, 160, 323], 0x788c6e, 3, 0.7);
  far.ellipse(933, 352, 46, 79).fill(0x819775);
  far.ellipse(967, 337, 38, 74).fill(0x93a684);
  panel(far, [-24, 219, 279, 202, 655, 217, 1024, 182, 1024, 483, -24, 483],
    0xb9c3a2, 0.18);
  panel(far, [115, 199, 134, 199, 244, 348, 239, 359], 0xf7efcb, 0.24);
  panel(far, [515, 220, 539, 220, 623, 295, 615, 309], 0xf4edcb, 0.15);
  panel(far, [884, 202, 905, 197, 974, 281, 969, 294], 0xf0ebc5, 0.23);

  // Glazed roof planes and the rear wall have separate angles and edge treatments.
  panel(room, [-24, -24, 1024, -24, 1024, 164, 664, 205, 245, 205, -24, 158], 0xe7dfb7);
  panel(room, [-24, -24, 443, -24, 245, 215, -24, 180], 0xc3c6a0, 0.65);
  panel(room, [648, -24, 1024, -24, 1024, 188, 670, 221], 0xb8c1a2, 0.65);
  for (const points of [
    [-24, 103, 246, 208], [131, 42, 330, 207], [356, 48, 416, 207],
    [575, 48, 552, 207], [774, 47, 669, 207], [1024, 80, 862, 187],
  ]) {
    line(room, points, 0x6b7a5e, 5);
    line(room, [points[0] + 2, points[1] - 2, points[2] + 2, points[3] - 2],
      0xb0b28b, 1.4);
  }
  line(room, [-24, 132, 250, 166, 666, 166, 1024, 131], 0xa6ac85, 2.1);
  line(room, [-24, 176, 246, 215, 669, 215, 1024, 179], 0x42584a, 13);
  line(room, [-24, 171, 246, 210, 669, 210, 1024, 174], 0x798964, 3);
  line(room, [246, 228, 669, 228, 1024, 194], 0x6b815f, 1, 0.76);
  post(room, 153, 8, 193);
  post(room, 246, 15, 212);
  post(room, 669, 13, 212);
  post(room, 864, 12, 191);
  post(room, 958, 19, 181);
  for (const [x, y] of [[153, 205], [246, 224], [669, 224], [864, 206]]) {
    room.roundRect(x - 3, y, 6, 19, 1).fill(0x9a9672);
    room.circle(x, y + 4, 1.15).fill(0x59634c);
    room.circle(x, y + 15, 1.15).fill(0x59634c);
  }

  // Continuous sill, coursed plinth and floor drawn on the stable room layer.
  room.rect(-24, 481, 1048, 85).fill(0x9c9d7f);
  room.rect(-24, 481, 1048, 10).fill(0x52634e);
  room.rect(-24, 479, 1048, 3).fill(0xa1a382);
  room.rect(-24, 553, 1048, 13).fill(0x84866e);
  for (const [y, offset] of [[496, 0], [523, 55]]) {
    line(room, [-24, y, 1024, y], 0x83876d, 1.15);
    for (let x = 58 + offset; x < 980; x += 132) {
      line(room, [x, y, x - 2, y + 22], 0x82856c, 1);
    }
  }
  room.rect(-24, 566, 1048, 98).fill(0xada27d);
  panel(room, [-24, 566, 1024, 566, 1024, 587, 563, 589, -24, 580], 0xb8ad88);
  line(room, [-24, 566, 1024, 566], 0xd1c39a, 1.7);
  line(room, [-24, 586, 1024, 586], 0x8b896c, 1);
  for (const [a, b] of [[133, 108], [300, 289], [477, 472], [655, 667], [837, 858]]) {
    line(room, [a, 567, b, 588], 0x969371, 0.8);
  }

  // A side rack holds nursery pots, trays and a folded cloth.
  panel(room, [108, 363, 118, 361, 118, 542, 108, 548], 0x59644d);
  panel(room, [213, 371, 222, 369, 220, 537, 211, 541], 0x606851);
  for (const y of [378, 453, 519]) {
    panel(room, [98, y, 201, y, 222, y + 6, 113, y + 6], 0x9a8a62);
    panel(room, [113, y + 6, 222, y + 6, 221, y + 12, 113, y + 12], 0x6c6f50);
    line(room, [113, y + 6, 222, y + 6], 0xb0a078, 1.25);
  }
  for (const [x, y, w, h, color] of [
    [132, 361, 27, 18, 0x9f775a], [176, 360, 32, 20, 0xb28b65],
    [200, 440, 24, 14, 0x8b7960], [128, 505, 29, 15, 0xa68c66],
  ]) {
    planter(room, x, y, w, h, color);
  }
  sprig(room, 130, 360, 37, -4, 0x778659);
  sprig(room, 176, 360, 54, 7, 0x6c845b);
  sprig(room, 177, 360, 37, -9, 0x8d995f);
  room.roundRect(127, 443, 43, 8, 2).fill(0x81785a);
  room.roundRect(130, 437, 36, 7, 2).fill(0x9a9073);
  panel(room, [164, 508, 197, 509, 209, 516, 210, 527, 181, 525, 180, 519, 162, 517],
    0x849279);
  line(room, [181, 518, 207, 520], 0x667965, 1.1);

  // A narrow rear return on the right, outside the falling water.
  line(room, [908, 319, 910, 495], 0x66694f, 3);
  line(room, [909, 318, 922, 318, 923, 330], 0x66694f, 2);
  room.roundRect(877, 452, 86, 6, 1).fill(0x83815e);
  planter(room, 898, 436, 29, 17, 0x9d825f);
  sprig(room, 898, 435, 31, 1, 0x708763);
  room.rect(929, 440, 22, 11).fill(0xa48863);
  line(room, [929, 440, 952, 440], 0xbfa57b, 1);
}
