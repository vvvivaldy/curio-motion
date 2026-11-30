import type { Graphics } from 'pixi.js';
import { sampleRelaxedArm, type ArmSwingDrive, type RelaxedArmSpec } from '../../core/relaxed-arm';
import { rotatePoint, type Vec3 } from '../../core/spatial';
import {bookbinderEye,bookbinderEyeSite,type BookbinderExpression} from './face-acting';

type View = 'profile' | 'front' | 'threeQuarter' | 'back';
export interface ArtistLeg {
  knee: readonly [number, number];
  ankle: readonly [number, number];
  /** Radians. Positive tilts the canonical toe down. */
  angle: number;
  /** World heading of this anatomical foot, in the same convention as yaw. */
  footHeading?: number;
  /** Camera depth at the foot, increasing towards the viewer. */
  footDepth?: number;
}

export interface ArtistArm {
  /** Projected points in the artist's drawing coordinates. */
  readonly elbow: readonly [number, number];
  readonly wrist: readonly [number, number];
  /** Projected direction from the wrist towards the fingers. */
  readonly palmAxis?: readonly [number, number];
  /** A scene can layer its own contacting hand around a held object. */
  readonly externalHand?: boolean;
  /** Amount of fabric compressed at the bent elbow. */
  readonly sleeveCompression?: number;
  /** The scene supplies a continuous exposed forearm and hand from beneath the sleeve. */
  readonly externalForearm?: boolean;
}

export interface ArtistPose {
  facing: -1 | 1;
  /** Cycles, with the near foot making contact at zero. */
  phase: number;
  walking: boolean;
  /** Anatomical right arm forward swing in [-1,1], sampled continuously by the route. */
  armDrive?: number;
  rightArm?: ArtistArm;
  leftArm?: ArtistArm;
  /** Optional delayed drives for the anatomical right arm, relative to the body. */
  armSwing?: ArmSwingDrive;
  /** Outward balance angles for the two anatomical arms. */
  armBalance?: Readonly<{right:number;left:number}>;
  /** Small turn of the shoulder girdle, in radians relative to yaw. */
  shoulderYawOffset?: number;
  view: View;
  /** Absolute heading. Zero looks right, +pi/2 towards the viewer. */
  yaw?: number;
  /** Absolute head heading in the same coordinate system as yaw. */
  headYaw?: number;
  /** A nod about the neck, in radians. Positive moves the nose down. */
  headPitch?: number;
  /** Independent gaze and expression for the authored handoff. */
  face?:BookbinderExpression;
  nearLeg?: ArtistLeg;
  farLeg?: ArtistLeg;
  /** Unloaded hip hinge and knee bend. */
  bend?: number;
  /** Forward rotation of the torso around the hips, in radians. */
  torsoPitch?: number;
  /** Screen-X adjustment for lateral balance, full at the shoulders and zero at the hips. */
  upperBodyOffsetX?: number;
  /** Screen-Y adjustment in drawing units, full at the shoulders and zero at the hips. */
  upperBodyOffsetY?: number;
  /** Exact sole anchors in this drawing's coordinates before mirroring, with floor y=0. */
  nearFoot?: readonly [number, number];
  farFoot?: readonly [number, number];
  /** Optional separately drawn head view, for a look without changing the torso view. */
  headView?: ArtistPose['view'];
  /** Normalized forward working gesture. Zero hangs, one reaches. */
  reach?: number;
  /** Normalized load, giving the torso and knees a little compression. */
  load?: number;
}

type Point = [number, number];
type Transform = (x: number, y: number) => Point;
type Side = -1 | 1;
type Bend = [Point, Point, Point];
const ink = 0x302728;
const colors = {
  skin: 0xc88260, skinLight: 0xe2a47b, skinShadow: 0xa45f49,
  linen: 0xd7a16c, linenDark: 0x9a644a, linenLight: 0xf0c18d,
  apron: 0x456560, apronDark: 0x304b48, apronLight: 0x799084,
  pocket: 0x55736a, stitch: 0xd5b983, brass: 0xba8643, bone: 0xe5cfaa,
  hair: 0x3d373b, hairLight: 0x9d8377, grey: 0xbfa090,
  trouser: 0x564349, trouserFar: 0x463640, trouserLight: 0x826268,
  boot: 0x744a3b, bootFar: 0x593c36, sole: 0x33282a, lace: 0xd4a779,
};
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const saturate = (v: number | undefined) => Number.isFinite(v) ? Math.max(0, Math.min(1, v!)) : 0;
const wrap = (t: number) => t - Math.floor(t);
const smooth = (u: number) => u * u * (3 - 2 * u);
const bump = (u: number) => 16 * u * u * (1 - u) * (1 - u);
const add = (a: Point, b: Point): Point => [a[0] + b[0], a[1] + b[1]];
const sub = (a: Point, b: Point): Point => [a[0] - b[0], a[1] - b[1]];
const scaled = (a: Point, n: number): Point => [a[0] * n, a[1] * n];
const unit = (v: Point): Point => scaled(v, 1 / (Math.hypot(...v) || 1));
const across = (v: Point): Point => [-v[1], v[0]];

function pen(g: Graphics, transform: Transform) {
  const p = {
    m(x: number, y: number) { g.moveTo(...transform(x, y)); return p; },
    l(x: number, y: number) { g.lineTo(...transform(x, y)); return p; },
    q(x: number, y: number, a: number, b: number) {
      g.quadraticCurveTo(...transform(x, y), ...transform(a, b)); return p;
    },
    c(x: number, y: number, a: number, b: number, u: number, v: number) {
      g.bezierCurveTo(...transform(x, y), ...transform(a, b), ...transform(u, v)); return p;
    },
    shape(fill: number, width = 1.75, outline = ink) {
      g.closePath().fill(fill);
      if (width) g.stroke({ color: outline, width, join: 'round', cap: 'round' });
      return p;
    },
    line(color: number, width = 1.3, alpha = 1) {
      g.stroke({ color, width, alpha, join: 'round', cap: 'round' }); return p;
    },
    oval(x: number, y: number, rx: number, ry: number, fill: number, width = 0) {
      const k = .55228475;
      return p.m(x + rx, y)
        .c(x + rx, y + ry * k, x + rx * k, y + ry, x, y + ry)
        .c(x - rx * k, y + ry, x - rx, y + ry * k, x - rx, y)
        .c(x - rx, y - ry * k, x - rx * k, y - ry, x, y - ry)
        .c(x + rx * k, y - ry, x + rx, y - ry * k, x + rx, y).shape(fill, width);
    },
  };
  return p;
}
type Pen = ReturnType<typeof pen>;

function legKnee(hip: Point, ankle: Point): Point {
  const thigh = 40;
  const shin = 40;
  const delta = sub(ankle, hip);
  const distance = Math.hypot(...delta);
  const direction = unit(delta);
  const along = distance === 0 ? 0 : (thigh ** 2 - shin ** 2 + distance ** 2) / (2 * distance);
  const offset = Math.sqrt(Math.max(0, thigh ** 2 - along ** 2));
  return add(add(hip, scaled(direction, along)), scaled(across(direction), -offset));
}

function footCycle(phase: number) {
  const stance = .60;
  const stride = 58;
  if (phase < stance) return { travel: stride * (.5 - phase / stance), lift: 0, tilt: 0 };
  const u = (phase - stance) / (1 - stance);
  // Match the ground-relative horizontal tangent at toe-off and at heel contact.
  const tangent = -stride * (1 - stance) / stance;
  return {
    travel: stride * (smooth(u) - .5) + tangent * u * (1 - u) * (1 - 2 * u),
    lift: 19 * bump(u),
    tilt: .24 * bump(u) * (1 - 2 * u),
  };
}

function limb(p: Pen, chain: Bend, widths: [number, number, number], fill: number, outline = 1.75) {
  const [start, joint, end] = chain;
  const a = unit(sub(joint, start));
  const b = unit(sub(end, joint));
  const mid = unit(add(a, b));
  const [r0, r1, r2] = widths;
  const corners = (sign: number): [Point, Point, Point, Point, Point] => {
    const k = add(joint, scaled(across(mid), r1 * sign));
    return [
      add(start, scaled(across(a), r0 * sign)),
      add(k, scaled(a, -Math.min(5, r1 * .5))),
      k,
      add(k, scaled(b, Math.min(5, r1 * .5))),
      add(end, scaled(across(b), r2 * sign)),
    ];
  };
  const [a0, a1, cornerA, a2, a3] = corners(1);
  const [b0, b1, cornerB, b2, b3] = corners(-1);
  p.m(...a0).l(...a1).q(...cornerA, ...a2).l(...a3).q(...add(end, scaled(b, 2)), ...b3)
    .l(...b2).q(...cornerB, ...b1).l(...b0).q(...add(start, scaled(a,-r0*.65)), ...a0);
  p.shape(fill, outline);
}

// The profile's toe end is the pivot of its roll on a horizontal floor.
export const profileBootToe = 23;
export const bootAnkleHeight = 10;

function boot(p: Pen, profile: number, back: number, shade: number, detailed = false) {
  const leather = mixRgb(colors.bootFar, colors.boot, shade);
  const toe = mix(12,profileBootToe,profile), ext = mix(13,27,profile);
  const heel = mix(-12,-10,profile);
  p.m(mix(-9,-11,profile),-12)
    .q(-4,-16,mix(9,6,profile),-12)
    .q(9,-8,mix(10,12,profile),-7)
    .q(ext-4,-8,ext-2,-4).q(ext,-1,toe,0)
    .l(heel,0).q(-15,0,-14,-5).q(-14,-10,mix(-9,-11,profile),-12).shape(ink,0);
  p.m(-9,-11).q(-3,-14,mix(8,5,profile),-11)
    .q(mix(9,7,profile),-8,mix(10,12,profile),-6).q(ext-6,-7,ext-4,-4)
    .q(ext-3,-3,toe-1,-3).l(heel+1,-3).q(-13,-4,-12,-6)
    .q(-12,-9,-9,-11).shape(leather,0);
  p.m(heel+1,-3).q(3,-2,toe-3,-3).line(colors.sole,1);
  if (detailed && profile > .8) {
    p.m(-10,-6).q(-4,-13,4,-10).q(10,-6,16,-5).line(mixRgb(leather,colors.lace,.34),.75);
    p.m(11,-7).q(14,-5,13,-3.5).line(mixRgb(leather,ink,.55),.65);
    p.m(-10,-5).l(-8.5,-4.65).m(-6.9,-4.55).l(-5.1,-4.44).line(colors.lace,.62);
  }
  const laceColor=mixRgb(colors.lace,leather,back);
  p.m(mix(-5,13,profile),mix(-8,-5,profile)).l(mix(5,8,profile),-7)
    .m(mix(-4,9,profile),mix(-10,-6,profile)).l(mix(4,5,profile),-9).line(laceColor,.97);
  const heelColor=mixRgb(leather,colors.lace,back*(1-profile));
  p.m(-5,-10).q(-3,-7,-4,-5).q(0,-3.8,4,-5).l(5,-10).line(heelColor,1.2);
}

/** At an end-on heading the boot itself is symmetric. Blend that drawing into
 * the original profile so reflection at the side boundary cannot pop the sole. */
function obliqueBoot(p: Pen, profile: number, back: number, shade: number) {
  const leather = mixRgb(colors.bootFar, colors.boot, shade);
  const v = (end: Point, side: Point) => mixPoint(end, side, profile);
  const m = (end: Point, side: Point) => p.m(...v(end,side));
  const l = (end: Point, side: Point) => p.l(...v(end,side));
  const q = (control: Point, end: Point, profileControl: Point, profileEnd: Point) =>
    p.q(...v(control,profileControl),...v(end,profileEnd));

  m([-5,-12],[-11,-12]);
  q([0,-16],[5,-12],[-4,-16],[6,-12]);
  q([9,-12],[11,-6],[9,-8],[12,-7]);
  q([11,-6],[11,-6],[23,-8],[25,-4]);
  q([13,0],[10,0],[27,-1],[23,0]);
  l([-10,0],[-10,0]);
  q([-13,0],[-11,-6],[-15,0],[-14,-5]);
  q([-9,-12],[-5,-12],[-14,-10],[-11,-12]).shape(ink,0);

  m([-4,-11],[-9,-11]);
  q([0,-14],[4,-11],[-3,-14],[8,-11]);
  q([8,-10],[9,-6],[9,-7],[12,-6]);
  q([9,-6],[9,-6],[21,-7],[23,-4]);
  q([10,-3],[9,-3],[24,-3],[22,-3]);
  l([-9,-3],[-9,-3]);
  q([-10,-3],[-9,-6],[-13,-4],[-12,-6]);
  q([-8,-10],[-4,-11],[-12,-9],[-9,-11]).shape(leather,0);

  m([-8,-3],[-9,-3]);
  q([0,-2],[8,-3],[3,-2],[20,-3]).line(colors.sole,1);
  const laceColor=mixRgb(colors.lace,leather,back);
  m([-5,-8],[13,-5]); l([5,-8],[8,-7]);
  m([-4,-10],[9,-6]); l([4,-10],[5,-9]).line(laceColor,.97);
  const heelColor=mixRgb(leather,colors.lace,back*(1-profile));
  p.m(-5,-10).q(-3,-7,-4,-5).q(0,-3.8,4,-5)
    .q(mix(3,4.5,profile),mix(-7,-7.5,profile),5,-10).line(heelColor,1.2);
}

type Space = (side: number, y: number, front: number) => Point;
type Ring = readonly [y: number, width: number, depth: number, front: number];
type Interval = readonly [number, number];
const tau = 2 * Math.PI;
const flat: Transform = (x, y) => [x, y];
const range = (a: number, b: number, count: number) => Array.from({ length: count + 1 }, (_, i) => mix(a, b, i / count));
const torso: Ring[] = [
  [-158, 12, 12, -1], [-154, 23, 16, -2], [-147, 31, 19, -2], [-138, 31, 21, 0],
  [-121, 26, 22, 3], [-107, 25, 20, 0], [-89, 29, 18, -4], [-78, 26, 15, -4], [-74, 20, 12, -4],
];
const head: Ring[] = [
  [-210, 4, 7, -4], [-208.5, 16, 16, -4], [-203, 25, 23, -4],
  [-193, 28, 25, -4], [-182, 26, 23, -3], [-172, 24, 22, -1],
  [-165, 22, 19, 1], [-160, 17, 16, 4], [-156, 12, 11, 6], [-154.5, 3, 6, 7],
];

function heading(view: View, facing: Side): number {
  if (view === 'front') return Math.PI / 2;
  if (view === 'back') return -Math.PI / 2;
  if (view === 'profile') return facing === 1 ? 0 : Math.PI;
  return facing === 1 ? Math.PI / 5 : 4 * Math.PI / 5;
}

function profileAt(rings: Ring[], y: number): [number, number, number] {
  const index = rings.findIndex(ring => y <= ring[0]);
  const b = rings[index < 0 ? rings.length - 1 : index], a = rings[Math.max(0, index - 1)] ?? b;
  if (a === b) return [b[1], b[2], b[3]];
  const u = Math.min(1, Math.max(0, (y - a[0]) / (b[0] - a[0])));
  return [mix(a[1], b[1], u), mix(a[2], b[2], u), mix(a[3], b[3], u)];
}

function closed(p: Pen, points: Point[], fill: number, width = 0) {
  if (points.length < 3) return;
  p.m(...points[0]);
  for (const point of points.slice(1)) p.l(...point);
  p.shape(fill, width);
}

function outline(p: Pen, points: Point[], fill: number, width: number) {
  const mids = points.map((point, i) => mixPoint(point, points[(i + 1) % points.length], .5));
  p.m(...mids.at(-1)!);
  for (const [i, point] of points.entries()) p.q(...point, ...mids[i]);
  p.shape(fill, width);
}

function curvedSurface(rings: Ring[], yaw: number, project: Space) {
  const forward = Math.sin(yaw), side = Math.cos(yaw);
  const point = (y: number, a: number, offset = 0): Point => {
    const [w, d, f] = profileAt(rings, y);
    return project((w + offset) * Math.sin(a), y, f + (d + offset) * Math.cos(a));
  };
  const exposed = (y: number, a: number) => {
    const [w, d] = profileAt(rings, y);
    return (side / w * Math.sin(a) + forward / d * Math.cos(a)) / Math.hypot(side / w, forward / d);
  };
  const strip = (p: Pen, ys: number[], boundaries: (y: number) => Interval, fill: number, offset = 0) => {
    for (let revolution = -2; revolution <= 2; revolution++) {
      let panel: Array<{ y: number; left: number; right: number }> = [];
      const paint = () => {
        if (panel.length < 2) { panel = []; return; }
        const start = panel[0], end = panel.at(-1)!;
        closed(p, [
          ...range(start.left, start.right, 24).map(a => point(start.y, a, offset)),
          ...panel.slice(1, -1).map(row => point(row.y, row.right, offset)),
          ...range(end.right, end.left, 24).map(a => point(end.y, a, offset)),
          ...panel.slice(1, -1).reverse().map(row => point(row.y, row.left, offset)),
        ], fill);
        panel = [];
      };
      for (const y of ys) {
        const [w, d] = profileAt(rings, y);
        const mid = Math.atan2(side / w, forward / d) + revolution * tau;
        const [start, end] = boundaries(y);
        const left = Math.max(start, mid - Math.PI / 2);
        const right = Math.min(end, mid + Math.PI / 2);
        if (right < left) { paint(); continue; }
        panel.push({ y, left, right });
      }
      paint();
    }
  };
  const trace = (p: Pen, values: Array<Point>, color: number, width = 1.2, offset = .5, minExposure = 0) => {
    let from: Point | undefined;
    let drawn = false;
    for (const [angle, y] of values) {
      if (exposed(y, angle) <= minExposure) { from = undefined; continue; }
      const at = point(y, angle, offset);
      if (from) { p.l(...at); drawn = true; }
      else p.m(...at);
      from = at;
    }
    if (drawn) p.line(color, width);
  };
  const decalSpace = (y: number, angle: number): Transform | undefined => {
    const visibility = exposed(y, angle);
    if (visibility < .015) return;
    const xScale = Math.min(1, visibility * 2.8);
    const [w, d] = profileAt(rings, y);
    const radius = Math.hypot(w * Math.cos(angle), d * Math.sin(angle));
    return (x, v) => point(y + v, angle + x * xScale / radius, .45);
  };
  const decal = (g: Graphics, y: number, angle: number, art: (q: Pen) => void) => {
    const transform = decalSpace(y, angle);
    if (transform) art(pen(g, transform));
  };
  const envelope = (p: Pen, fill: number, width: number) => {
    const sides = rings.map(([y,w,d]) => {
      const tangent = Math.atan2(-w * Math.sin(yaw), d * Math.cos(yaw));
      return [point(y, tangent + Math.PI), point(y, tangent)] as const;
    });
    outline(p, [...sides.map(row => row[0]), ...sides.reverse().map(row => row[1])], fill, width);
  };
  const band = (p: Pen, start: number, end: number, upper: (a: number) => number,
    lower: (a: number) => number, fill: number) => {
    let visible: number[] = [];
    const paint = () => {
      if(visible.length>1) closed(p,[...visible.map(a=>point(upper(a),a,.5)),
        ...visible.slice().reverse().map(a=>point(lower(a),a,.5))],fill);
      visible=[];
    };
    for(const a of range(start,end,72)) {
      if(exposed((upper(a)+lower(a))*.5,a)>0) visible.push(a);
      else paint();
    }
    paint();
  };
  return { point, decal, decalSpace, envelope, strip, trace, band };
}

function poseSpace(pose: ArtistPose, externalLegs = false) {
  const yaw = Number.isFinite(pose.yaw) ? pose.yaw! : heading(pose.view, pose.facing);
  const headYaw = Number.isFinite(pose.headYaw) ? pose.headYaw!
    : pose.headView && pose.headView !== pose.view ? heading(pose.headView, pose.facing) : yaw;
  const forwardX = Math.cos(yaw), lateralX = -Math.sin(yaw);
  const external = externalLegs || Boolean(pose.nearLeg || pose.farLeg || pose.nearFoot || pose.farFoot);
  const phase = pose.walking && Number.isFinite(pose.phase) ? wrap(pose.phase) : 0;
  const armDrive = pose.armDrive !== undefined && Number.isFinite(pose.armDrive)
    ? Math.max(-1, Math.min(1, pose.armDrive))
    : pose.walking ? -Math.cos(tau * phase) : 0;
  const load = saturate(pose.load), reach = saturate(pose.reach);
  const bend = Math.max(saturate(pose.bend), .94 * load);
  const bob = pose.walking && !external ? 1.65 - 1.65 * Math.cos(4 * Math.PI * (phase - .25)) : 0;
  const hipY = (pose.walking || external ? -83 : -87) + bob + 14 * bend;
  const hipFront = -18 * bend;
  const pitch = bend * .51 + .11 * reach * (1-bend) + (Number.isFinite(pose.torsoPitch) ? pose.torsoPitch! : 0);
  const c = Math.cos(pitch), s = Math.sin(pitch);
  const project: Space = (side, y, front) => {
    const height = y + 83;
    return [lateralX * side + forwardX * (hipFront + front * c - height * s), hipY + height * c + front * s];
  };
  const upperBodyOffsetX = Number.isFinite(pose.upperBodyOffsetX) ? pose.upperBodyOffsetX! : 0;
  const upperBodyOffsetY = Number.isFinite(pose.upperBodyOffsetY) ? pose.upperBodyOffsetY! : 0;
  const shoulderYaw = Number.isFinite(pose.shoulderYawOffset) ? pose.shoulderYawOffset! : 0;
  const projectShoulders = (side: number, y: number, front: number, weight: number): Point => {
    const [x, baseY] = project(side, y, front);
    const turn = weight * shoulderYaw;
    if (turn === 0) return [x + weight * upperBodyOffsetX, baseY + weight * upperBodyOffsetY];
    const heading = yaw + turn;
    const depth = front * c - (y + 83) * s;
    return [forwardX * hipFront + Math.cos(heading) * depth - Math.sin(heading) * side + weight * upperBodyOffsetX,
      baseY + weight * upperBodyOffsetY];
  };
  // The neck and shoulder roots use the same full turn as the top of the shirt.
  const fixedUpper = upperBodyOffsetX === 0 && upperBodyOffsetY === 0 && shoulderYaw === 0;
  const projectUpper: Space = fixedUpper ? project : (side,y,front) => projectShoulders(side,y,front,1);
  const projectSpine: Space = fixedUpper ? project : (side,y,front) =>
    projectShoulders(side,y,front,smooth(Math.max(0, Math.min(1, (-83 - y) / 62))));
  // The parallel projection uses physical side offsets, even when near/far order exchanges.
  const hip = (side: Side): Point => project(10 * side, -83, 0);
  return { yaw, headYaw, phase, armDrive, rightArm: pose.rightArm, leftArm: pose.leftArm, armSwing: pose.armSwing, armBalance: pose.armBalance, reach, bend, projectUpper, projectSpine, hip, hipY, forwardX, lateralX, external,
    depth: (side: number, front: number) => side * Math.cos(yaw) + front * Math.sin(yaw) };
}

/** Actual hip anchor used by drawArtist, in the same pre-mirror space as the external knee. */
export function artistHip(pose: ArtistPose, side: 'near' | 'far', externalLegs = false): Point {
  const [x,y] = poseSpace(pose, externalLegs).hip((pose.facing * (side === 'near' ? 1 : -1)) as Side);
  return [x * pose.facing,y];
}

/** Actual shoulder used by the drawn sleeve, in the same space as ArtistArm. */
export function artistShoulder(pose: ArtistPose, side: 'right' | 'left'): Point {
  return poseSpace(pose).projectUpper(side === 'right' ? 28 : -28,-145,-2);
}

export function artistRightShoulder(pose: ArtistPose): Point {
  return artistShoulder(pose, 'right');
}

function drawShirt(g: Graphics, yaw: number, project: Space, detailed: boolean, finish: boolean) {
  const p = pen(g, flat), shirt = curvedSurface(torso, yaw, project);
  shirt.envelope(p, colors.linen, 2.0);
  shirt.strip(p, range(-152, -77, 30), () => [1.44,3.12], colors.linenDark);
  shirt.strip(p, range(-151, -80, 30), () => [-1.36,-.88], colors.linenLight);

  // The panel wraps around the hips, its bib opens between the straps.
  const skirt: Ring[] = [
    [-141,28,18,-1], [-132,29,22,1], [-116,28,24,3], [-106,28,23,1],
    [-88,31,21,-2], [-73,32,19,-3], [-65,30,18,-3],
  ];
  const fabric = curvedSurface(skirt, yaw, project);
  const bounds = (y: number): Interval => {
    const t = Math.min(1, (y + 140) / 31), extent = mix(.68,1.74,smooth(t));
    return [-extent,extent];
  };
  fabric.strip(p, range(-140, -65, 39), bounds, colors.apron, .35);
  fabric.strip(p, range(-113,-106,5), () => [-1.71,1.71], colors.apronDark, .75);
  fabric.strip(p, range(-99,-66,20), () => [1.02,1.73], colors.apronDark, .7);
  fabric.trace(p, range(-1.72,1.72,46).map(a => [a,-66.5 - 1.3*Math.cos(a)]), colors.apronLight, 1.55);
  if (detailed) {
    // The fold and inset hem follow the same curved cloth as the apron.
    fabric.strip(p, range(-103,-70,15), y => [.50 + .10*Math.cos(y*.11), .86 + .10*Math.cos(y*.11)], 0x53736a, .48);
    for (let start = -1.62; start < 1.53; start += finish ? .28 : .21) {
      fabric.trace(p, range(start,start+(finish?.16:.11),2).map(angle => [angle,-70.6 - Math.cos(angle)]),
        0x91a28b,finish?.84:.66,.55);
    }
    if(finish){
      fabric.trace(p,range(-1.65,1.65,60).map(a=>[a,-73-1.1*Math.cos(a)]),0x304d48,.72,.51);
      fabric.trace(p,range(.94,1.09,22).map((a,i)=>[a,-113+i*1.68]),0x759085,.85,.84);
    }
    fabric.trace(p, range(-.64,-.53,10).map((angle,i) => [angle,-126 + 12*i/10]), 0x769087,.72,.46);
  }
  for (const side of [-1,1]) {
    shirt.trace(p, range(0,1,30).map(t => [side * mix(1.56,.56,t), mix(-155,-137,t)]),
      colors.apronDark, 4.9, .7);
    shirt.trace(p, range(0,1,38).map(t => [Math.PI + side * mix(1.15,-.88,t), mix(-153,-107,t)]),
      colors.apronDark, 5.2, .65);
    shirt.trace(p, range(0,1,32).map(t => [Math.PI + side * mix(1.15,-.88,t), mix(-153,-107,t)]),
      colors.apronLight, .8, .95);
  }
  shirt.trace(p, range(1.50,4.79,48).map(a => [a,-105]), colors.apronDark, 7, .8);
  shirt.trace(p, range(1.50,4.79,48).map(a => [a,-108]), colors.apronLight, .85, 1.05);
  shirt.decal(g, -110, Math.PI, q => {
    q.m(-1,5).q(-8,-3,-17,0).q(-19,4,-14,8).q(-8,10,-1,5)
      .q(5,-2,14,-1).q(20,0,15,6).q(10,10,-1,5)
      .q(-7,13,-7,22).l(-3,23).q(-3,15,0,9).q(3,14,11,18)
      .l(14,16).q(7,11,3,5).shape(colors.apron,1.4);
    q.oval(0,5,4.3,3.5,colors.apronDark,1.05);
  });
  // Pocket and folder live permanently on one side of the front panel.
  fabric.decal(g,-88,.35,q => {
    q.m(3,-1).l(4,-17).q(8,-24,10,-17).l(10,2).shape(colors.bone,1.25);
    q.m(-14,-2).q(0,-.5,14,-3).l(12,12).q(7,17,-9,14)
      .q(-12,13,-14,-2).shape(colors.pocket,1.6);
    q.m(-11,1).q(0,3,11,0).line(colors.apronLight,1.3);
    q.m(-8,9).l(-5,11).m(-3,11.8).l(0,12).m(3,12).l(7,11).line(colors.stitch,1.1);
    q.oval(-10,1,1.8,1.8,colors.brass);
  });
  fabric.decal(g,-78,-.64,q => {
    q.m(-1,-3).l(2,-.5).m(-1,0).l(2,2.5).m(-1,3).l(1.5,5).line(colors.stitch,1.25);
  });
  fabric.decal(g,-136,-.50,q => {q.oval(0,0,2.5,2.5,colors.brass,1);});
}

function headSpace(yaw:number,centre:Point,pitch:number):Space {
  const c=Math.cos(yaw),s=Math.sin(yaw);
  const cp=Math.cos(pitch),sp=Math.sin(pitch);
  return (side,y,front)=>{
    const height=y+160;
    return [centre[0]+(front*cp-height*sp)*c-side*s,centre[1]+height*cp+front*sp];
  };
}

export function artistNearEye(pose:ArtistPose):Point {
  const rig=poseSpace(pose);
  const centre=rig.projectUpper(0,-160,0);
  const near=Math.cos(rig.headYaw)>=0?1:-1;
  const surface=curvedSurface(head,rig.headYaw,headSpace(rig.headYaw,centre,pose.headPitch??0));
  return surface.point(bookbinderEyeSite.height,near*bookbinderEyeSite.angle,.45);
}

export function drawBookbinderHead(g:Graphics,yaw:number,centre:Point,pitch=0,expression?:BookbinderExpression) {
  const c=Math.cos(yaw),s=Math.sin(yaw);
  const space=headSpace(yaw,centre,pitch);
  const p = pen(g, flat), face = curvedSurface(head, yaw, space);
  function ear(side: Side) {
    const pivot = space(26 * side,-176,-6), near = side * c;
    const e = pen(g, (x,y) => [pivot[0] + x * (.86 + .10 * near), pivot[1] + y * .91]);
    e.m(-4,-6).c(-9,-11,-12,-3,-8,3).q(-4,10,2,6).q(9,3,6,-4)
      .q(2,-7,-4,-6).shape(near > 0 ? colors.skin : colors.skinShadow,1.5);
    e.m(-5,-2).q(-2,-5,2,-1).q(4,2,1,4).line(colors.skinShadow,1.15);
    if (side === 1) e.oval(-2,6,2.25,2.5,colors.brass,.95);
  }
  const near: Side = c >= 0 ? 1 : -1;
  ear(-near as Side);
  face.envelope(p, colors.skin, 1.85);
  face.strip(p, range(-210,-195,24), () => [-Math.PI, Math.PI], colors.hair);
  face.strip(p, range(-199,-163,29), y => {
    const t = Math.max(0, Math.min(1, (y + 199) / 36));
    const edge = 1.11 + .55 * smooth(t) + .34 * t ** 6;
    return [edge, tau - edge];
  }, colors.hair, .35);
  face.strip(p, range(-195,-173,30), y => {
    const t = Math.min(1,(y+195)/22), section = Math.sin(Math.PI*t) ** .68;
    const centre = 1.43 + .19*t;
    return [centre - .30*section, centre + .26*section];
  }, colors.grey, .65);
  // Sweep the forelock across the brows on the same head surface.
  const hairline = (a: number) => {
    const t=(a+1.38)/2.68;
    return -196 + 5.1*Math.sin(Math.PI*t)**1.25*Math.sin(Math.PI*t*.72)
      + 1.5*Math.sin(tau*t)*Math.sin(Math.PI*t);
  };
  face.band(p,-1.38,1.30,()=>-200,hairline,colors.hair);
  face.trace(p,range(-1.08,1.15,52).map(a=>[a,hairline(a)-2.45]),colors.hairLight,.9,.86);
  for (const [y, start, end, fall] of [
    [-205.7,-.62,1.79,3.3],[-202.5,-.3,1.82,3.5],[-201,1.92,4.58,6.5],[-191,2.07,4.23,5],
  ]) {
    face.trace(p, range(start,end,45).map(a=>{
      const u=(a-start)/(end-start);
      return [a,y+fall*u*u-1.6*Math.sin(Math.PI*u)];
    }), colors.hairLight, 1.13, .35);
  }
  function drawNose(){
    const relief = smooth(Math.max(0,Math.min(1,(s+.45)/.44)));
    if (relief > 0) {
      const pureProfile = Math.abs(c);
      const bridge = space(0,-188,21);
      const sideWall = expression ? space(near*7,-183,18.4) : space(-3.8,-183,22.2);
      const wide = 3.7 * (1 - pureProfile);
      const base = expression ? space(near*4.1,-174,18.6) : space(wide,-174,21);
      const ridge = space(0,-183,22+7*relief), tip = space(0,-178.5,22+14*relief);
      const low = space(2.2*(1-pureProfile),-174.2,22+9*relief);
      const under = space(-wide,-173,23+3*relief);
      p.m(...sideWall).q(...bridge,...ridge).q(...space(0,-181,24+12*relief),...tip)
        .q(...space(0,-175.4,22+15*relief),...low).q(...under,...base)
        .q(...space(expression?near*6:-2,-177,19),...sideWall).shape(colors.skin,0);
      if(expression){
        // Let the lens recess behind the volume. Outline only the exposed nose tip;
        // the short inner mark belongs to the same nose, below the frame.
        if(pureProfile>.001) p.m(...ridge).q(...space(0,-181,24+12*relief),...tip)
          .q(...space(1,-174,21+16*relief),...low).line(colors.skinShadow,pureProfile*1.16);
        p.m(...space(near*3,-181,22.4)).q(...space(near*2.9,-176.7,24),...space(near*3.7,-174.6,23.8))
          .q(...space(near*5.2,-173,23.7),...space(near*6.1,-174.6,23.5)).line(colors.skinShadow,1.1);
      } else {
        p.m(...bridge).q(...ridge,...tip).q(...space(1,-174,21+16*relief),...low)
          .line(colors.skinShadow,.65+pureProfile*.85);
      }
    }
  }
  if(!expression) drawNose();
  const glasses=(q:Pen,alpha=1)=>q.m(-8.2,-2.1).q(-.5,-5.6,7.7,-2.4).q(9.5,1,6.5,4.1).q(.3,6.5,-5.7,4)
    .q(-9,2,-8.2,-2.1).line(colors.brass,1.6,alpha);
  const glassesArm=(side:number)=>face.trace(p,range(.83,1.65,24)
    .map(a=>[a*side,-186.1+5*(a-.83)]),colors.brass,1.27,.56);
  for (const side of [-1,1]) {
    const smile=expression?.smile??0;
    face.decal(g,-171-1.7*smile,side*(expression?1.17:1.05),q=>{
      if(expression){
        q.m(-7,-2.8).q(-3,-5.7,2.6,-5.4).q(8,-3.6,6.3,.9).q(3.5,3.9,-3.7,2.7)
          .q(-7.9,1.4,-7,-2.8).shape(mixRgb(colors.skin,colors.skinLight,.58),0);
        for(const [x,y] of [[-3,1],[.1,1.9],[3.1,1.25]]) {
          q.oval(x,y,.39,.34,colors.skinShadow);
        }
      } else {
        q.m(-8,-3).q(-3,-7,3,-6).q(10,-3,7,1).q(1,6,-6,3)
          .q(-8,1,-8,-3).shape(colors.skinLight,0);
        q.m(-4,2).l(-3,2).m(0,2.5).l(1,2.5).m(3,1.5).l(4,1.5).line(colors.skinShadow,.75);
      }
    });
    face.decal(g,bookbinderEyeSite.height,side*bookbinderEyeSite.angle,q=>{
      if(!expression){
        q.m(-7,-7).q(-1,-9.7,6,-8.3).line(colors.hair,1.5);
        q.m(-5.8,0).q(.2,-3.6,5.6,0).q(1.2,2,-3.2,1.1).shape(colors.bone,0);
        q.oval(1.2*c,-.1,1.6,2,ink);
        q.oval(1.2*c+.55,-.8,.55,.6,0xf2e7d7);
        glasses(q);
        return;
      }
      const {gaze,focus}=expression;
      q.m(-6.2,-5.4+.24*focus-side*.44*focus)
        .q(-.8,-8+1.05*focus-.28*smile,5.4,-6.1+.6*focus+side*.44*focus)
        .line(0x593a33,1.36);
      const eye=bookbinderEye(expression);
      const local=([x,y]:Point):Point=>[x,y+.78*(1-(x/6)**2)*(1-eye.open)+.21*x*gaze[1]];
      if(eye.aperture.length) closed(q,eye.aperture.map(local),0xf1dfbf);
      if(eye.pupil.length) closed(q,eye.pupil.map(local),ink);
      if(eye.glint.length) closed(q,eye.glint.map(local),0xfff1d9);
      const [first,...rest]=eye.lid.map(local);
      q.m(...first);
      for(const point of rest) q.l(...point);
      q.line(0x5b392f,eye.open<.05?1.18:.78);
    });
    if(!expression) glassesArm(side);
  }
  if(expression){
    const {height,angle}=bookbinderEyeSite;
    const farFrame=face.decalSpace(height,-near*angle);
    const nearFrame=face.decalSpace(height,near*angle);
    // The farther rim comes into view beyond the bridge as the head turns.
    const farRim=smooth(saturate((Math.abs(s)-.64)/.26));
    if(farFrame&&farRim>0) glasses(pen(g,farFrame),farRim);
    drawNose();
    if(nearFrame){
      const nearInner=near===1?nearFrame(-8.2,-2.1):nearFrame(7.7,-2.4);
      const farInner=farFrame?.(near===1?7.7:-8.2,near===1?-2.4:-2.1);
      const saddle=space(0,-186.3,23.5);
      const [x,y]=mixPoint(nearInner,saddle,.54);
      const control=mixPoint([x,y-.95],space(0,-188.9,24),farRim);
      const end=farInner?mixPoint(saddle,farInner,farRim):saddle;
      p.m(...nearInner).q(...control,...end).line(colors.brass,1.16);
      glasses(pen(g,nearFrame));
      glassesArm(near);
    }
  } else {
    face.decal(g,-179,0,q => {
      q.m(-13,-4).q(-5,-7,0,-5).q(6,-7,13,-4).line(colors.brass,1.25);
      q.m(0,-3).q(0,1,-3,4).q(0,6,4,4).line(colors.skinShadow,1.2);
      q.m(-7,10).q(2,12,8,8.5).m(-1,13).q(2.5,13,4.5,12.3).line(colors.skinShadow,1.18);
    });
  }
  if(expression){
    const {smile,focus}=expression;
    // In profile the visible corner wraps farther around the cheek.
    const span=.48+.29*Math.abs(c)**5+.125*smile-.075*focus;
    const lips=(angle:number)=>-167.4+.76*(1-(angle/span)**2)-2.85*smile*(angle/span)**2;
    face.trace(p,range(-span,span,48).map(a=>[a,lips(a)]),0x784738,1.24,.26,.48);
    face.trace(p,range(-span*.29,span*.31,24).map(a=>[a,lips(a)+2.35+.35*focus]),
      mixRgb(colors.skin,colors.skinShadow,.75),.74,.22,.53);
  }
  face.decal(g,-170.5,Math.PI,q => {
    q.m(-9,-2).q(-2,-7,5,-5).q(12,-3,13,2).q(5,5,-3,4).q(-10,3,-9,-2)
      .shape(colors.hair,1.3);
    q.m(-5,0).q(3,1,10,-1).line(colors.hairLight,1.25);
  });
  // Profile lips follow the near side and disappear at the rear tangent.
  if(!expression){
    face.decal(g,-164,.96,q=>q.m(-2,0).q(1.5,1,5,-.7).line(colors.skinShadow,1.12));
    face.decal(g,-164,-.96,q=>q.m(-2,0).q(1.5,1,5,-.7).line(colors.skinShadow,1.12));
  }
  ear(near);
}

export const bookbinderRelaxedArm: RelaxedArmSpec = {
  upper: { length: 35, pitch: -.125, spread: .285 },
  forearm: { length: 26, flexion: .38, spread: -.115 },
  wrist: { pitch: .12, spread: -.07 },
  swing: { pitch: .155, flexion: .075 },
};
const bookbinderWalkingArm: RelaxedArmSpec = {
  ...bookbinderRelaxedArm,
  swing: { pitch: .31, flexion: .09 },
};

function palm(g: Graphics, wrist: Point, axis: Point, side: Side, reach: number, fill: number) {
  const acrossWrist = scaled(across(axis), -side);
  const p = pen(g, (x,y) => add(wrist, add(scaled(acrossWrist,x),scaled(axis,y))));
  const tip = mix(17,24,reach), fan = 2.2 * reach;
  p.m(-4.7,-4).c(-6,-.3,-6,2,-8.4,5.3).q(-11-fan,8.8,-8.6-fan,10.5)
    .q(-6,11.7,-3.4,7.8).c(-4,11,-4,tip-4,-2.8,tip-1)
    .q(-1.5,tip+1.2,.2,tip-1-1.1*reach).q(1,tip+2.2+reach,3,tip)
    .q(4.4,tip-1,4,tip-2.8-1.4*reach).q(6.64,tip-1.7,6.9,tip-5)
    .q(9.3+fan,tip-4.7,9+fan,tip-8.1).c(9.5,9,8,3,6.2,-.3)
    .l(4.4,-4).shape(fill,1.55);
  p.m(-3.4,8).q(-1.5,5.2,1.1,6.3).m(.2,tip-1).q(-.3,tip-4,-.5,tip-6.5)
    .m(4,tip-2.8).q(3.6,tip-5,3.3,tip-7.2).m(6.9,tip-5).l(6.4,tip-7.5).line(colors.skinShadow,1.05);
  if (side === 1) p.m(-7.5,6).q(-6.8,6.5,-6.2,7.4).line(colors.bone,1.5);
}

function drawArm(g: Graphics, rig: ReturnType<typeof poseSpace>, side: Side, opening = 0, sleeveOverlay?:Graphics, detailed = false, finish = false) {
  const { projectUpper: project, reach, bend, armDrive, armSwing, depth } = rig;
  const p = pen(g, flat);
  const effort = side === 1 ? reach * (1 - .80 * bend) : 0;
  const drive = side * armDrive;
  const swing = drive * (1 - effort);
  const relaxation = (1 - effort) * (1 - bend);
  const relaxed = armSwing
    ? sampleRelaxedArm(bookbinderWalkingArm, {upper:side*armSwing.upper, forearm:side*armSwing.forearm, hand:side*armSwing.hand})
    : sampleRelaxedArm(bookbinderRelaxedArm, drive);
  const shoulder = project(28 * side, -145, -2);
  const loose = side === -1 ? reach : 0;

  // Apply the relaxed pose relative to the original free arm. This keeps the
  // authored layback during a bend and preserves the fully extended reach.
  const joint = (authored: Vec3, oldFree: Vec3, offset: Vec3): Point => project(
    side * (authored[0] + relaxation * (28 + offset[0] - oldFree[0])),
    authored[1] + relaxation * (-145 + offset[1] - oldFree[1]),
    authored[2] + relaxation * (-2 + offset[2] - oldFree[2]),
  );
  const override = side === 1 ? rig.rightArm : rig.leftArm;
  const balance = rig.armBalance?.[side===1?'right':'left'] ?? 0;
  const roll = -rig.lateralX*side*balance;
  const swingAboutShoulder = (point:Point):Point => roll===0 ? point : add(shoulder,rotatePoint(sub(point,shoulder),roll));
  const elbow: Point = override ? [...override.elbow] : swingAboutShoulder(joint([
    mix(36,57,effort) + 3*loose + 8*bend + 14*opening,
    mix(-111,-141,effort) + 5*bend,
    5.5*swing + 8*effort + (6-7*side)*bend + 3*opening,
  ], [36,-111,5.5*drive], relaxed.elbow));
  const wrist: Point = override ? [...override.wrist] : swingAboutShoulder(joint([
    mix(34,85,effort) + 7*loose + 15*bend + 16*opening,
    mix(-86,-148,effort) + 5*bend,
    10*swing + 3*effort + (12-16*side)*bend + 2*opening,
  ], [34,-86,10*drive], relaxed.wrist));
  const a = unit(sub(elbow, shoulder)), b = unit(sub(wrist, elbow));
  const [outward, down, forward] = relaxed.handDirection;
  const relaxedDirection = sub(project(side*outward,-83+down,forward), project(0,-83,0));
  const handDirection = override || roll===0 ? relaxedDirection : rotatePoint(relaxedDirection,roll);
  const palmAxis = override?.palmAxis ? unit([...override.palmAxis])
    : relaxation === 0 ? b : unit(mixPoint(b,unit(handDirection),relaxation));
  const nearShade = Math.max(0,Math.min(1,.56 + depth(side,0)*.44));
  const fill = mixRgb(colors.skinShadow,colors.skin,nearShade);
  if (!override?.externalForearm) limb(p, [shoulder, elbow, add(wrist,scaled(b,3))], [9.2,7.1,4.8],fill,1.6);
  const fold = add(mixPoint(shoulder,elbow,.65), scaled(across(a),side*.7));
  const sleeve = mixPoint(shoulder,elbow,.86);
  const sleevePen = side === 1 && override?.externalForearm && sleeveOverlay ? pen(sleeveOverlay,flat) : p;
  limb(sleevePen,[shoulder,fold,sleeve],[11.5,10.8,9],mixRgb(colors.linenDark,colors.linen,nearShade),1.65);
  const cuff = mixPoint(shoulder,elbow,.76), n = across(a);
  if (detailed) {
    // Work in the sleeve's local frame so creases and stitches travel with the arm.
    const cloth = (t: number, offset: number) => add(mixPoint(shoulder,elbow,t),scaled(n,offset));
    const compression=override?.sleeveCompression ?? 0;
    const warmFold = mixRgb(colors.linenDark,colors.linen,.36 + .37*nearShade);
    sleevePen.m(...cloth(.15,-6)).q(...cloth(.34,-8),...cloth(.57,-6.9))
      .l(...cloth(.72,-5)).q(...cloth(.48,-4.2),...cloth(.28,-3.8))
      .q(...cloth(.19,-4.1),...cloth(.15,-6)).shape(warmFold,0);
    sleevePen.m(...cloth(.22,5.8)).q(...cloth(.48,2.7),...cloth(.64,5.5))
      .line(mixRgb(colors.linenDark,colors.linen,.42),.68);
    const seam=(offset:number)=>cloth(.68+(finish ? (1-(offset/8)**2)*(.046+.013*compression) : 0),offset);
    if(finish) sleevePen.m(...seam(-7.6)).q(...seam(0),...seam(7.6))
      .line(mixRgb(colors.linenDark,colors.linen,.58),.56);
    for (const offset of [-6,-3,0,3,6]) {
      const half=finish?.94:.72;
      sleevePen.m(...seam(offset-half)).l(...seam(offset+half))
        .line(mixRgb(colors.linenDark,colors.linenLight,.38),finish?.91:.74);
    }
  }
  sleevePen.m(...add(cuff,scaled(n,-8))).q(...add(cuff,scaled(a,2)),...add(cuff,scaled(n,8)))
    .line(colors.linenLight,1.7);
  if (!override?.externalForearm) {
    p.m(...add(elbow,scaled(across(b),-side*2))).q(...mixPoint(elbow,wrist,.52),...add(wrist,scaled(across(b),-side)))
      .line(colors.skinLight,1);
    // Thumb belongs to the same hand throughout the turn.
    if (!override?.externalHand) palm(g,wrist,palmAxis,side,effort,fill);
  }
}

function mixRgb(a: number, b: number, t: number) {
  const channel = (shift: number) => Math.round(mix(a >> shift & 255, b >> shift & 255, t));
  return channel(16)<<16 | channel(8)<<8 | channel(0);
}

export function drawArtist(g: Graphics, pose: ArtistPose, sleeveOverlay?:Graphics, detail:boolean|'workshop'=false): void {
  const finish=detail==='workshop',detailed=Boolean(detail);
  const { facing, walking } = pose;
  const rig = poseSpace(pose), world = pen(g, flat);
  const drawLeg = (side: Side) => {
    const slot = side === facing ? 'near' : 'far';
    const external = slot === 'near' ? pose.nearLeg : pose.farLeg;
    const requested = slot === 'near' ? pose.nearFoot : pose.farFoot;
    // A held oblique drawing separates the two soles. Animated steps still consume the original track.
    const quarter = pose.yaw === undefined && pose.view === 'threeQuarter';
    const restTravel = quarter || rig.bend > 0 ? -8 : 12;
    const contact = walking ? footCycle(wrap(rig.phase + (slot === 'near' ? 0 : .5)))
      : { travel: slot === 'near' ? restTravel : -restTravel, lift:0, tilt:0 };
    const sideFoot = -Math.sin(rig.yaw) * ((15 + (walking ? 0 : 2 * rig.bend)) * side);
    const target = requested?.every(Number.isFinite) ? requested : undefined;
    const hip = rig.hip(side);
    const tilt = external?.angle ?? (target ? 0 : contact.tilt);
    const clearance = Math.max(0,-14*Math.sin(tilt),25*Math.sin(tilt));
    const sole: Point = target ? [facing * target[0],target[1]]
      : [sideFoot + rig.forwardX * contact.travel,-contact.lift-clearance];
    const c = Math.cos(tilt), s = Math.sin(tilt);
    const ankle: Point = external ? [facing * external.ankle[0],external.ankle[1]]
      : [sole[0] + facing * bootAnkleHeight*s,sole[1]-bootAnkleHeight*c];
    const factor = Math.abs(rig.forwardX);
    const footHeading = external?.footHeading;
    const signedFoot = footHeading === undefined ? rig.forwardX : Math.cos(footHeading);
    const footProfile = Math.abs(signedFoot);
    const footFacing = footHeading === undefined ? facing : signedFoot >= 0 ? 1 : -1;
    const shoe: Transform = (x,y) => {
      return [ankle[0] + footFacing * (x*c - (y+bootAnkleHeight)*s), ankle[1] + x*s + (y+bootAnkleHeight)*c];
    };
    const sagittal = legKnee([hip[0]*facing,hip[1]],[ankle[0]*facing,ankle[1]]);
    const knee: Point = external ? [facing * external.knee[0],external.knee[1]]
      : [mix((hip[0]+ankle[0])*.5 - rig.lateralX * side * 3,facing*sagittal[0],factor),sagittal[1]];
    const shade = Math.max(0,Math.min(1,.6 + rig.depth(side,0)*.4));
    limb(world,[hip,knee,ankle],[12,9,6.6],mixRgb(colors.trouserFar,colors.trouser,shade),1.8);
    const crease = footHeading === undefined ? facing : rig.forwardX;
    world.m(knee[0]+crease*4,knee[1]-4).q(knee[0]+crease*2,knee[1],knee[0]-crease*1.5,knee[1]+2)
      .line(colors.trouserLight,1.0);
    const back = Math.max(0,-Math.sin(footHeading ?? rig.yaw));
    const drawBoot = footHeading !== undefined && footProfile < 1 ? obliqueBoot : boot;
    drawBoot(pen(g,shoe),footProfile,back,shade,detailed);
  };

  const near: Side = rig.depth(1,0)>=0 ? 1 : -1, far = -near as Side;
  const nearDepth = pose.nearLeg?.footDepth;
  const farDepth = pose.farLeg?.footDepth;
  const frontLeg = nearDepth !== undefined && farDepth !== undefined && nearDepth !== farDepth
    ? nearDepth > farDepth ? facing : -facing as Side
    : near;
  drawLeg(-frontLeg as Side);
  drawLeg(frontLeg);
  // Give the far arm room in the deliberately posed front-quarter drawing.
  const farArmOpening = pose.view === 'threeQuarter'
    ? 2 * Math.max(0,-rig.lateralX) * Math.abs(rig.forwardX) * (1 - rig.bend)
    : 0;
  drawArm(g,rig,far,farArmOpening,sleeveOverlay,detailed,finish);
  const headBase = rig.projectUpper(0,-160,0);
  const neckBase = rig.projectUpper(0,-145,-1);
  limb(world,[headBase,mixPoint(headBase,neckBase,.48),neckBase],[10,9,11],colors.skin,1.55);
  drawShirt(g,rig.yaw,rig.projectSpine,detailed,finish);
  drawArm(g,rig,near,0,sleeveOverlay,detailed,finish);
  drawBookbinderHead(g,rig.headYaw,headBase,pose.headPitch,pose.face);
}

function mixPoint(a: Point, b: Point, t: number): Point {
  return [mix(a[0], b[0], t), mix(a[1], b[1], t)];
}
