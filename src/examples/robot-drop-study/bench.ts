import type {Graphics} from 'pixi.js';
import {benchY} from '../amber-robot/motion';
import {planter} from './layout';

export function drawPlantBench(g: Graphics, wetness: number) {
  g.clear();
  g.ellipse(688, 578, 185, 11).fill({color: 0x3f4c3f, alpha: .13});
  g.ellipse(398, 570, 105, 12).fill({color: 0x3f4c3f, alpha: .17});
  for (const x of [511, 824]) {
    g.roundRect(x, benchY + 9, 18, 78, 4)
      .fill(0x8f6e4e).stroke({color: 0x465448, width: 2.4});
    g.moveTo(x + 5, benchY + 22).lineTo(x + 5, benchY + 81)
      .stroke({color: 0xc09a73, width: 2});
  }
  g.roundRect(493, benchY, 366, 19, 5)
    .fill(0xc49d6f).stroke({color: 0x465448, width: 2.6});
  for (const [x, y, width] of [[505, 4, 51], [569, 6, 66], [659, 4, 117], [809, 6, 36], [544, 12, 92], [747, 13, 80]]) {
    g.moveTo(x, benchY + y).quadraticCurveTo(x + width * .45, benchY + y + 1.3, x + width, benchY + y)
      .stroke({color: y > 8 ? 0xa57d56 : 0xe3bf8e, width: 1.25, cap: 'round'});
  }
  const {x, y, radiusX, radiusY, stemX} = planter;
  const base = benchY - 1.6;
  g.ellipse(x + 2, benchY + 1, radiusX, 4.2).fill({color: 0x574638, alpha: .29});
  g.moveTo(x - radiusX, y).lineTo(x - 34, base - 3).quadraticCurveTo(x, base + 1, x + 34, base - 3)
    .lineTo(x + radiusX, y).closePath().fill(0xb97657).stroke({color: 0x4c5040, width: 2.7, join: 'round'});
  g.moveTo(x - 35, y + 9).lineTo(x - 29, base - 6).quadraticCurveTo(x - 20, base - 5, x - 13, base - 5)
    .lineTo(x - 18, y + 10).closePath().fill(0xcb8a64);
  g.moveTo(x - 34, base - 9).quadraticCurveTo(x + 3, base - 5, x + 34, base - 9)
    .stroke({color: 0x965f4d, width: 1.4});
  g.ellipse(x, y, radiusX, radiusY).fill(0x756450).stroke({color: 0x475143, width: 2.8});
  g.ellipse(x - 2, y, 15.5, 4.7).fill({color: 0x453e32, alpha: wetness * .65});
  for (const [u, v, size] of [[-32, 0, 1.6], [-27, 3, 1.1], [-18, -2, 1.5], [-8, 3, 1.1], [6, -3, 1.7], [13, 3, 1.8], [36, 0, 1.7]]) {
    g.ellipse(x + u, y + v, size, .75).fill(0x9d8866);
  }
  g.moveTo(stemX - 1, y + .5).bezierCurveTo(stemX - 6, y - 26, stemX + 8, y - 42, stemX + 2, y - 65)
    .stroke({color: 0x527659, width: 5.3, cap: 'round'});
  g.moveTo(stemX - 1, y - 26).bezierCurveTo(stemX - 9, y - 25, stemX - 26, y - 38, stemX - 16, y - 42)
    .quadraticCurveTo(stemX - 7, y - 44, stemX - 1, y - 26)
    .closePath().fill(0x85a870).stroke({color: 0x45644e, width: 1.9});
  g.moveTo(stemX + 2, y - 43).bezierCurveTo(stemX + 17, y - 59, stemX + 32, y - 58, stemX + 28, y - 50)
    .quadraticCurveTo(stemX + 22, y - 39, stemX + 2, y - 43)
    .closePath().fill(0x7b9e69).stroke({color: 0x45644e, width: 1.9});
  g.moveTo(stemX + 5, y - 44).quadraticCurveTo(stemX + 15, y - 48, stemX + 22, y - 51)
    .stroke({color: 0xa7b77d, width: 1.25, cap: 'round'});
  g.circle(stemX + 2, y - 66, 8.5).fill(0xe7b55d).stroke({color: 0x625b3c, width: 1.9});
  g.circle(stemX + .5, y - 68, 2.5).fill(0xf4d18a);
}
