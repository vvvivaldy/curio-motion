import assert from 'node:assert/strict';
import { Container, Graphics } from 'pixi.js';
import { createGripTrack, handFrameForGrip } from '../src/core/grip';
import { evaluateFrame } from '../src/core/time';
import { inverseTransformPoint, rotatePoint, type LocalFrame2D, type Point2 } from '../src/core/spatial';
import { bookbinderGripScene, gripFrames, gripPose } from '../src/examples/bookbinder/grip-scene';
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

const { fps, durationInFrames } = bookbinderGripSettings;
const pickTime = gripFrames.pickup / fps;
const landTime = gripFrames.landed / fps;
const sourceBook = gripPose(0).atlas;
const placedBook = gripPose(landTime).atlas;
const atPickup = gripPose(pickTime);
const inHand = (point: Point2) => rotatePoint(inverseTransformPoint(point, atPickup.hand), -atPickup.hand.angle);
const bookPointsInHand = anchors.map(point => inHand(transform(point, atPickup.atlas)));
let maxSpineGap = 0;
let maxCarryError = 0;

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
  if (pose.contact) maxSpineGap = Math.max(maxSpineGap, error(pose.palmPoint, pose.spinePoint));
  return pose;
}

const sceneTimes = Array.from({ length: 4 * (durationInFrames - 1) + 1 }, (_, i) => i / (4 * fps));
const scenePoses = sceneTimes.map(inspectPose);
for (const i of [560, 195, 0, 482, 320, 0, 550, 195]) {
  assert.deepEqual(inspectPose(sceneTimes[i]), scenePoses[i]);
}
assert.ok(maxSpineGap < 1e-8);
assert.ok(maxCarryError < 1e-8);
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
const drawing = { actor: new Graphics(), fingers: new Graphics(), thumb: new Graphics(), atlas: new Container() };
const spine = new Graphics(), book = new Container(), cover = new Graphics(), ribbon = new Graphics();
ribbon.position.set(13, -24);
book.addChild(cover, ribbon);
drawing.atlas.addChild(spine, drawing.fingers, book);
root.addChild(drawing.actor, drawing.atlas, drawing.thumb);
try {
  const context = evaluateFrame(bookbinderGripSettings, gripPose, gripFrames.tilted);
  for (const scale of [1.37, .64]) {
    const atlas = { ...context.pose.atlas, scale };
    bookbinderGripScene.draw(drawing, { ...context.pose, atlas }, context);
    assert.deepEqual(drawing.atlas.children, [spine, drawing.fingers, book]);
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
  frameSamples: sceneTimes.length, maxSpineGap, maxCarryError, maxSceneHandoffGap, renderScales: [1.37, .64],
}));
