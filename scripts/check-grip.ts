import assert from 'node:assert/strict';
import { Container, Graphics } from 'pixi.js';
import { createGripTrack, handFrameForGrip } from '../src/core/grip';
import { evaluateFrame } from '../src/core/time';
import { relativeAngle } from '../src/core/kinematics';
import { inverseTransformPoint, rotatePoint, type LocalFrame2D, type Point2, type Vec3 } from '../src/core/spatial';
import { cross3, dot3, sub3 } from '../src/core/frame3';
import { type PaperTriangle3 } from '../src/core/paper-visibility';
import { surfaceBoxIntrusions, type AxisAlignedBox3 } from '../src/core/surface-clearance';
import { projectAtlas } from '../src/examples/bookbinder/grip-art';
import { bookbinderGripScene, gripFrames, gripGeometry, gripPose } from '../src/examples/bookbinder/grip-scene';
import { bookbinderGripSettings } from '../src/examples/bookbinder/grip-settings';

const initial: LocalFrame2D = { origin: [72, 116], angle: .42, scale: .85 };
const objectInHand: LocalFrame2D = { origin: [8, -13], angle: -.36, scale: .72 };
const pickup = 1.08;
const release = 3.37;
const anchors: Point2[] = [[0, 0], [-34, 0], [9, -12], [24, 8]];

function transform([x, y]: Point2, { origin, angle, scale }: LocalFrame2D): Point2 {
  const c = Math.cos(angle), s = Math.sin(angle);
  return [origin[0] + scale * (c * x - s * y), origin[1] + scale * (s * x + c * y)];
}

function sub2(a: Point2, b: Point2): Point2 {
  return [a[0]-b[0], a[1]-b[1]];
}

function error(a: Point2, b: Point2) {
  return Math.hypot(a[0] - b[0], a[1] - b[1]);
}

function plan(final: LocalFrame2D) {
  const first = handFrameForGrip(initial, objectInHand);
  const last = handFrameForGrip(final, objectInHand);
  const handAt = (time: number): LocalFrame2D => {
    const u = (time - pickup) / (release - pickup);
    const mix = (a: number, b: number) => a + (b - a) * u;
    return {
      origin: [mix(first.origin[0], last.origin[0]), mix(first.origin[1], last.origin[1]) - 81 * u * (1 - u)],
      angle: mix(first.angle, last.angle) + .35 * u * (1 - u),
      scale: mix(first.scale, last.scale) + .28 * u * (1 - u),
    };
  };
  return { pickup, release, initial, final, objectInHand, handAt };
}

const destinations: LocalFrame2D[] = [
  { origin: [211, 92], angle: -.18, scale: 1.19 },
  { origin: [-25, 183], angle: 2.31, scale: .61 },
  { origin: [114, -14], angle: .62 + 2 * Math.PI, scale: 1 },
];

let maxAnchorError = 0;
let maxBoundaryGap = 0;
let samples = 0;
for (const final of destinations) {
  const options = plan(final);
  const track = createGripTrack(options);
  assert.deepEqual(track.sample(pickup - .5), { owner: 'source', frame: initial });
  assert.equal(track.sample(pickup).owner, 'hand');
  assert.equal(track.sample(release - 1e-8).owner, 'hand');
  assert.deepEqual(track.sample(release), { owner: 'destination', frame: final });
  assert.deepEqual(track.sample(release + 5), { owner: 'destination', frame: final });

  const times = Array.from({ length: 61 }, (_, i) => pickup + (release - pickup) * i / 61);
  const poses = times.map(time => track.sample(time));
  for (const i of [60, 0, 34, 6, 34, 52, 0]) assert.deepEqual(track.sample(times[i]), poses[i]);

  for (const [i, { frame }] of poses.entries()) {
    const hand = options.handAt(times[i]);
    assert.ok(Math.abs(frame.angle - hand.angle - objectInHand.angle) < 1e-12);
    assert.ok(Math.abs(frame.scale - hand.scale * objectInHand.scale) < 1e-12);
    for (const anchor of anchors) {
      const expected = transform(transform(anchor, objectInHand), hand);
      maxAnchorError = Math.max(maxAnchorError, error(transform(anchor, frame), expected));
    }
    samples++;
  }
  for (const time of [pickup, release]) {
    for (const anchor of anchors) {
      const a = transform(anchor, track.sample(time - 1e-9).frame);
      const b = transform(anchor, track.sample(time).frame);
      maxBoundaryGap = Math.max(maxBoundaryGap, error(a, b));
    }
  }
}
assert.ok(maxAnchorError < 1e-10);
assert.ok(maxBoundaryGap < 1e-6);

const options = plan(destinations[0]);
const hand = options.handAt;
for (const [support, label] of [['initial', 'Pickup'], ['final', 'Release']] as const) {
  const variants = [
    (frame: LocalFrame2D): LocalFrame2D => ({ ...frame, origin: [frame.origin[0] + .25, frame.origin[1]] }),
    (frame: LocalFrame2D): LocalFrame2D => ({ ...frame, angle: frame.angle + .02 }),
    (frame: LocalFrame2D): LocalFrame2D => ({ ...frame, scale: frame.scale * 1.02 }),
  ];
  for (const perturb of variants) {
    assert.throws(() => createGripTrack({ ...options, [support]: perturb(options[support]) }),
      new RegExp(`${label} grip frame mismatch`));
  }
}
assert.doesNotThrow(() => createGripTrack({
  ...options, final: { ...options.final, angle: options.final.angle + 2 * Math.PI },
}));
assert.throws(() => createGripTrack({ ...options, release: pickup }), RangeError);
assert.throws(() => createGripTrack({ ...options, objectInHand: { ...objectInHand, scale: 0 } }), RangeError);
assert.throws(() => createGripTrack({ ...options, final: { ...options.final, angle: Infinity } }), RangeError);
assert.throws(() => createGripTrack(options).sample(NaN), RangeError);
assert.throws(() => createGripTrack({ ...options,
  handAt: t => t === pickup || t === release ? hand(t) : { ...hand(t), scale: -1 },
}).sample(2), RangeError);

const mutable: LocalFrame2D = { ...initial, origin: [...initial.origin] };
const fixed = createGripTrack({ ...options, initial: mutable });
mutable.origin[0] = 900;
fixed.sample(0).frame.origin[1] = -1;
assert.deepEqual(fixed.sample(0).frame, initial);

console.log('Grip PASS', JSON.stringify({ destinations: destinations.length, samples, maxAnchorError, maxBoundaryGap }));

type BoxWrap = {
  thumb: Vec3;
  finger: Vec3;
  near: readonly PaperTriangle3[];
  far: readonly PaperTriangle3[];
  palm: readonly PaperTriangle3[];
  wrist: Vec3;
  bridge: readonly Vec3[];
};

const { width: [left, right], height: [top, bottom], coverDepths, depthProjection } = gripGeometry;
const box: AxisAlignedBox3 = { min: [left, top, coverDepths.near], max: [right, bottom, coverDepths.far] };
const face = (id: string, vertices: PaperTriangle3['vertices']): PaperTriangle3 => ({ id, owner: 'hand', vertices });

function curveHulls(id: string, start: Vec3, curves: readonly Vec3[][]): PaperTriangle3[] {
  return curves.map(([control, end], i) =>
    face(`${id}-${i}`, [i === 0 ? start : curves[i-1][1], control, end]));
}

function verifyBoxWrap(wrap: BoxWrap) {
  const { thumb, finger, near, far, palm, wrist, bridge } = wrap;
  assert.ok(near.length && far.length && palm.length && bridge.length > 1, 'drawn wrap required');
  // Quadratic curves lie inside the hull of their endpoints and control point.
  const intrusion = surfaceBoxIntrusions([...near, ...far, ...palm], box);
  assert.deepEqual(intrusion.map(p => p.id), [], 'hand surface enters the book');
  const cover = (pad: Vec3, surfaces: readonly PaperTriangle3[], side: 'near' | 'far') => {
    const [x,y,z] = pad;
    const depth = coverDepths[side];
    const signedGap = (point: Vec3) => side === 'near' ? depth - point[2] : point[2] - depth;
    assert.ok([pad, ...surfaces.flatMap(triangle => triangle.vertices)]
      .every(point => signedGap(point) >= -1e-6), `hand crosses the ${side} cover plane`);
    assert.ok(x >= left && x <= right && y >= top && y <= bottom
      && Math.abs(z - depth) <= 1e-6, `no contact on ${side} cover`);
  };
  cover(thumb, near, 'near');
  cover(finger, far, 'far');

  const palmHull = palm.flatMap(triangle => triangle.vertices);
  const spineClearance = Math.min(...palmHull.map(([x]) => left - x));
  assert.ok(spineClearance >= -1e-6, 'palm goes through the spine');
  const first = bridge[0], last = bridge[bridge.length - 1];
  assert.ok(Math.abs(first[2] - coverDepths.near) < 1e-6
    && Math.abs(last[2] - coverDepths.far) < 1e-6, 'palm does not wrap over both covers');
  const towardFingers = sub3(first, wrist);
  const acrossCovers = sub3(last, first);
  const normal = cross3(towardFingers, acrossCovers);
  const normalX = normal[0] / Math.hypot(...normal);
  assert.ok(normalX > 1e-6 && dot3(normal, sub3(thumb, first)) > 0, 'inverted palm contact face');
  return { spineClearance, normalX };
}

const { fps, durationInFrames } = bookbinderGripSettings;
const pickTime = gripFrames.pickup / fps;
const landTime = gripFrames.landed / fps;
const sourceBook = gripPose(0).atlas;
const placedBook = gripPose(landTime).atlas;
const atPickup = gripPose(pickTime);
const inHand = (point: Point2) => rotatePoint(inverseTransformPoint(point, atPickup.hand), -atPickup.hand.angle);
const bookPointsInHand = anchors.map(point => inHand(transform(point, atPickup.atlas)));
let maxPadGap = 0;
let maxCarryError = 0;
let maxBoneLengthError = 0;
let minElbowFlexion = Infinity;
let maxElbowFlexion = 0;

function inspectPose(time: number) {
  const pose = gripPose(time);
  const expectedOwner = time < pickTime ? 'source' : time < landTime ? 'hand' : 'destination';
  assert.equal(pose.owner, expectedOwner);
  assert.equal(pose.supported, expectedOwner !== 'hand');
  if (expectedOwner === 'source') assert.deepEqual(pose.atlas, sourceBook);
  if (expectedOwner === 'destination') assert.deepEqual(pose.atlas, placedBook);
  if (expectedOwner === 'hand') {
    for (const [i, point] of anchors.entries()) {
      const expected = transform(bookPointsInHand[i], pose.hand);
      maxCarryError = Math.max(maxCarryError, error(transform(point, pose.atlas), expected));
    }
  }
  const upper = sub2(pose.elbow, pose.shoulder), lower = sub2(pose.wrist, pose.elbow);
  maxBoneLengthError = Math.max(maxBoneLengthError, Math.abs(Math.hypot(...upper) - 35), Math.abs(Math.hypot(...lower) - 26));
  const flexion = Math.abs(relativeAngle(Math.atan2(lower[1], lower[0]), Math.atan2(upper[1], upper[0])));
  minElbowFlexion = Math.min(minElbowFlexion, flexion);
  maxElbowFlexion = Math.max(maxElbowFlexion, flexion);
  if (pose.contact) maxPadGap = Math.max(maxPadGap,
    error(pose.thumbPoint, pose.nearContact), error(pose.fingerPoint, pose.farContact));
  return pose;
}

const sceneTimes = Array.from({ length: 4 * (durationInFrames - 1) + 1 }, (_, i) => i / (4 * fps));
const scenePoses = sceneTimes.map(inspectPose);
for (const i of [560, 195, 0, 482, 320, 0, 550, 195]) {
  assert.deepEqual(inspectPose(sceneTimes[i]), scenePoses[i]);
}
assert.ok(maxPadGap < 1e-8);
assert.ok(maxCarryError < 1e-8);
assert.ok(maxBoneLengthError < 1e-8, 'the grip must preserve both arm lengths');
assert.ok(minElbowFlexion >= .07 - 1e-7 && maxElbowFlexion <= 2.62 + 1e-7, 'elbow flexion outside limits');
assert.equal(gripPose(gripFrames.closed / fps).grip, 1);
assert.equal(gripPose(landTime).grip, 1);

let maxSceneHandoffGap = 0;
for (const time of [pickTime, landTime]) {
  const a = inspectPose(time - 1e-5), b = inspectPose(time), c = inspectPose(time + 1e-5);
  for (const point of anchors) {
    const atBoundary = transform(point, b.atlas);
    maxSceneHandoffGap = Math.max(maxSceneHandoffGap,
      error(transform(point, a.atlas), atBoundary), error(transform(point, c.atlas), atBoundary));
  }
}
assert.ok(maxSceneHandoffGap < 1e-6);
// The actual draw entry point applies the complete frame to the atlas group.
const root = new Container();
const drawing = {
  actor: new Graphics(), fingers: new Graphics(), forearm: new Graphics(),
  atlas: new Container(), sleeve: new Graphics(),
};
const volume = new Graphics(), book = new Container(), cover = new Graphics(), ribbon = new Graphics();
ribbon.position.set(13, -24);
book.addChild(cover, ribbon);
drawing.atlas.addChild(volume, book);
root.addChild(drawing.actor, drawing.fingers, drawing.atlas, drawing.forearm, drawing.sleeve);
const filledPaths = (ink: Graphics) => ink.context.instructions.flatMap(
  ({ action, data }) => action === 'fill' && 'path' in data ? [data.path.instructions] : []);
const gripDrawFrames = [gripFrames.closed, gripFrames.pickup, gripFrames.raised, gripFrames.tilted, gripFrames.landed, gripFrames.release];
let minSpineClearance = Infinity;
let minPalmNormalX = Infinity;
try {
  for (const frame of gripDrawFrames) {
    const context = evaluateFrame(bookbinderGripSettings, gripPose, frame);
    const pose = context.pose;
    bookbinderGripScene.draw(drawing, pose, context);
    const fills = filledPaths(drawing.forearm);
    assert.equal(fills.length, 1, `exposed forearm and hand use one skin contour at frame ${frame}`);
    const [path] = fills;
    assert.equal(path.filter(point => point.action === 'moveTo').length, 1, `disconnected wrist at frame ${frame}`);
    const [ux,uy] = sub2(pose.wrist, pose.elbow);
    const length = Math.hypot(ux,uy);
    for (const along of [-2, 0, 2]) for (const across of [-2, 0, 2]) {
      const x = pose.hand.origin[0] + (along * ux - across * uy) / length;
      const y = pose.hand.origin[1] + (along * uy + across * ux) / length;
      assert.ok(drawing.forearm.containsPoint({x,y}), `wrist margin outside skin at frame ${frame}`);
    }
    for (const [ink, [x,y]] of [
      [drawing.forearm, pose.thumbPoint], [drawing.fingers, pose.fingerPoint],
    ] as const) {
      for (const dx of [-.35, 0, .35]) for (const dy of [-.35, 0, .35]) {
        assert.ok(ink.containsPoint({ x: x + dx, y: y + dy }), `contact pad outside skin at frame ${frame}`);
      }
    }
    const g = pose.geometry;
    const toBook = (point: Point2, depth: number): Vec3 => {
      const [x,y] = rotatePoint(inverseTransformPoint(point, pose.atlas), -pose.atlas.angle);
      return [x - depthProjection[0] * depth, y - depthProjection[1] * depth, depth];
    };
    const drawnQuadIndex = (end: Vec3) => {
      const target = transform(projectAtlas(end), pose.atlas);
      const i = path.findIndex(step => step.action === 'quadraticCurveTo'
        && error([step.data[2], step.data[3]], target) < 1e-7);
      assert.ok(i > 0, `contact contour missing from forearm at frame ${frame}`);
      return i;
    };
    const palmCurves = g.bridge.slice(1).map((end, i) => {
      const { data: [x,y] } = path[drawnQuadIndex(end)];
      const control = g.bridgeControls[i];
      const ink = toBook([x,y], control[2]);
      assert.ok(Math.hypot(...sub3(ink, control)) < 1e-7, 'spine bridge must match the drawn curve');
      return [control, end];
    });
    const previous = path[drawnQuadIndex(g.nearContour[0][1]) - 1];
    assert.equal(previous.action, 'quadraticCurveTo', `missing thumb contour start at frame ${frame}`);
    const thumbStart = toBook([previous.data[2], previous.data[3]], coverDepths.near);
    const agrees = (coordinates: number[], expected: Vec3) =>
      error([coordinates[0], coordinates[1]], transform(projectAtlas(expected), pose.atlas)) < 1e-7;
    for (const [control, end] of g.nearContour) {
      assert.ok(agrees(path[drawnQuadIndex(end)].data, control), `thumb curve differs from ink at frame ${frame}`);
    }
    const rearFills = filledPaths(drawing.fingers);
    assert.equal(rearFills.length, g.farContours.length);
    for (const [i, { start, curves, end }] of g.farContours.entries()) {
      const rearPath = rearFills[i];
      assert.ok(rearPath[0].action === 'moveTo' && agrees(rearPath[0].data, start));
      for (const [j, [control, tip]] of curves.entries()) {
        const step = rearPath[j + 1];
        assert.ok(step.action === 'quadraticCurveTo' && agrees(step.data, control) && agrees(step.data.slice(2), tip),
          `rear curve differs from ink at frame ${frame}`);
      }
      const base = rearPath[curves.length + 1];
      assert.ok(base.action === 'lineTo' && agrees(base.data, end));
    }
    const wrap: BoxWrap = {
      thumb: g.thumb, finger: g.finger,
      near: curveHulls('thumb', thumbStart, g.nearContour),
      far: g.farContours.flatMap(({ start, curves }, i) => curveHulls(`finger-${i}`, start, curves)),
      palm: curveHulls('palm', g.bridge[0], palmCurves),
      bridge: g.bridge, wrist: toBook(pose.hand.origin, coverDepths.near),
    };
    const { spineClearance, normalX } = verifyBoxWrap(wrap);
    minSpineClearance = Math.min(minSpineClearance, spineClearance);
    minPalmNormalX = Math.min(minPalmNormalX, normalX);

    if (frame === gripFrames.closed) {
      assert.throws(() => verifyBoxWrap({ ...wrap, finger: wrap.thumb, far: wrap.near }), /far cover/);
      const [x,y] = wrap.finger;
      const through = face('through-pages', [
        [x,y,coverDepths.near-2], [x+1,y,coverDepths.far+2], [x,y+1,coverDepths.far+2],
      ]);
      assert.throws(() => verifyBoxWrap({ ...wrap, far: [...wrap.far, through] }), /enters the book/);
      const reflectedWrist: Vec3 = [2*g.bridge[0][0] - wrap.wrist[0], 2*g.bridge[0][1] - wrap.wrist[1], wrap.wrist[2]];
      assert.throws(() => verifyBoxWrap({ ...wrap, wrist: reflectedWrist }), /inverted palm/);
    }
  }
  const context = evaluateFrame(bookbinderGripSettings, gripPose, gripFrames.tilted);
  for (const scale of [1.37, .64]) {
    const atlas = { ...context.pose.atlas, scale };
    bookbinderGripScene.draw(drawing, { ...context.pose, atlas }, context);
    assert.deepEqual(drawing.atlas.children, [volume, book]);
    assert.deepEqual(book.children, [cover, ribbon]);
    assert.equal(drawing.atlas.scale.x, scale, 'the atlas drawing must apply the scripted uniform scale');
    assert.equal(drawing.atlas.scale.y, scale);
    assert.equal(drawing.atlas.rotation, atlas.angle);
    assert.ok(error([drawing.atlas.x, drawing.atlas.y], atlas.origin) < 1e-8);
    const drawnRibbon = ribbon.toGlobal({ x: 0, y: 0 });
    assert.ok(error([drawnRibbon.x, drawnRibbon.y], transform([13, -24], atlas)) < 1e-8);
  }
} finally {
  root.destroy({ children: true });
}
console.log('Bookbinder grip PASS', JSON.stringify({
  frameSamples: sceneTimes.length, maxPadGap, maxCarryError, maxSceneHandoffGap,
  maxBoneLengthError, minElbowFlexion, maxElbowFlexion, gripDrawFrames, minSpineClearance, minPalmNormalX,
  renderScales: [1.37, .64],
}));
