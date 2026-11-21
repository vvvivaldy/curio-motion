import type { createProfileWalk, Side, Step } from './profile-walk';
import { mix, smooth } from './time';

type Point = readonly [x: number, y: number];
type Route = ReturnType<typeof createProfileWalk>;
type Curve = readonly [Point, Point, Point];
type Contact = 'heel' | 'flat' | 'toe' | 'air';

export interface WalkFootRig {
  /** Ankle anchor and lower rocker curves in the original boot contour coordinates. */
  readonly ankleInBoot: Point;
  readonly heel: Curve;
  readonly toe: Curve;
}

export interface WalkLegRig extends WalkFootRig {
  readonly thigh: number;
  readonly shin: number;
}

export interface WalkFootOptions {
  /** Offset of this foot lane in unmirrored actor-local screen coordinates. */
  readonly footOffset?: Point;
  readonly rig?: WalkFootRig;
}

export interface WalkLegOptions extends WalkFootOptions {
  /** Artist's actual hip in unmirrored actor-local screen coordinates. */
  readonly hip?: Point;
  readonly rig?: WalkLegRig;
}

export interface WalkFootSample {
  readonly ankle: Point;
  /** Positive turns the toe down in the unmirrored screen plane. */
  readonly angle: number;
  readonly contact: Contact;
  /** Position of the active point of the sole before mirroring, or null in swing. */
  readonly contactPoint: Point | null;
  /** World X of the neutral sole origin, fixed throughout this stance. */
  readonly contactStation: number | null;
}

export interface WalkLegSample extends WalkFootSample {
  readonly hip: Point;
  readonly knee: Point;
}

// Default profile matches the current beta drawing. Supply a rig for another contour.
export const defaultWalkLegRig: WalkLegRig = {
  thigh: 40, shin: 40, ankleInBoot: [0, -10],
  heel: [[-10, 0], [-15, 0], [-14, -5]],
  toe: [[25, -4], [27, -1], [23, 0]],
};
const rotate = ([x, y]: Point, angle: number): Point => [
  x * Math.cos(angle) - y * Math.sin(angle),
  x * Math.sin(angle) + y * Math.cos(angle),
];

function support(angle: number, rig: WalkFootRig): Point {
  if (angle === 0) return [0, 0];
  const curve = angle < 0 ? rig.heel : rig.toe;
  const [a, b, c] = curve.map(p => rotate(p, angle)[1]);
  // Extremum of the quadratic projected onto vertical.
  const denominator = a - 2 * b + c;
  const u = denominator < 0 && (a - b) / denominator > 0 && (a - b) / denominator < 1
    ? (a - b) / denominator : a >= c ? 0 : 1;
  return [
    (1 - u) ** 2 * curve[0][0] + 2 * u * (1 - u) * curve[1][0] + u ** 2 * curve[2][0],
    (1 - u) ** 2 * curve[0][1] + 2 * u * (1 - u) * curve[1][1] + u ** 2 * curve[2][1],
  ];
}

function rocker(angle: number, rig: WalkFootRig) {
  const pivot = rotate(support(angle, rig), angle);
  const curve = angle < 0 ? rig.heel : rig.toe;
  // Split the integral where the extremum joins or leaves a curve endpoint.
  const tangentAngle = (a: Point, b: Point) => {
    const theta = Math.atan2(a[1] - b[1], b[0] - a[0]);
    return theta > Math.PI / 2 ? theta - Math.PI : theta < -Math.PI / 2 ? theta + Math.PI : theta;
  };
  const limits = [0, angle];
  for (const cut of [tangentAngle(curve[0], curve[1]), tangentAngle(curve[1], curve[2])]) {
    if (cut > Math.min(0, angle) && cut < Math.max(0, angle)) limits.push(cut);
  }
  limits.sort((a, b) => angle < 0 ? b - a : a - b);
  const height = (value: number) => rotate(support(value, rig), value)[1];
  let x = 0;
  for (let i = 1; i < limits.length; i++) {
    const middle = (limits[i] + limits[i - 1]) / 2;
    const half = (limits[i] - limits[i - 1]) / 2;
    // d(bootX)/d(angle) = rotated contact Y. Gauss–Legendre integrates each smooth interval.
    x += half * (.568888888888889 * height(middle)
      + .478628670499366 * (height(middle - half * .538469310105683) + height(middle + half * .538469310105683))
      + .236926885056189 * (height(middle - half * .906179845938664) + height(middle + half * .906179845938664)));
  }
  return { x, y: -pivot[1], pivot };
}

const heelAngle = (step: Step, light: boolean) => step.kind === 'turn' ? 0 : step.kind === 'close' ? -.16 : light ? -.20 : -.32;
const toeAngle = (step: Step, light: boolean) => step.kind === 'turn' ? 0 : light ? .20 : .48;

function kneeAt(hip: Point, ankle: Point, { thigh, shin }: WalkLegRig, bendProjection: number): Point {
  const dx = ankle[0] - hip[0];
  const dy = ankle[1] - hip[1];
  const distance = Math.hypot(dx, dy);
  if (distance <= Math.abs(thigh - shin) || distance >= thigh + shin) {
    throw new RangeError(`Walk leg target exceeds reach: ${distance}`);
  }
  const along = (thigh ** 2 - shin ** 2 + distance ** 2) / (2 * distance);
  // During the turn the sagittal bend plane becomes edge-on in this projection.
  const bend = Math.sqrt(thigh ** 2 - along ** 2) * bendProjection;
  return [hip[0] + (dx * along + dy * bend) / distance, hip[1] + (dy * along - dx * bend) / distance];
}

function footAt(route: Route, pose: ReturnType<Route['sample']>, time: number, side: Side,
  options: WalkFootOptions): WalkFootSample {
  const foot = pose.feet[side];
  const light = route.motionProfile === 'light';
  const facing = Math.cos(pose.heading) >= 0 ? 1 : -1;
  const neutralHipY = -route.sample(-1).pelvis[1];
  const rig = options.rig ?? defaultWalkLegRig;
  const [offsetX, offsetY] = options.footOffset ?? [0, 0];
  const floorY = pose.pelvis[1] + neutralHipY + offsetY;
  if (![offsetX, offsetY, ...rig.ankleInBoot, ...rig.heel.flat(), ...rig.toe.flat()].every(Number.isFinite)) {
    throw new RangeError('Expected finite foot offset and boot contour coordinates');
  }
  const step = pose.stepIndex === null ? undefined : route.steps[pose.stepIndex];
  const swing = step?.side === side && time > step.liftOff;
  let lift = foot.position[1];
  let x = foot.position[0];
  let angle = 0;

  if (swing && step.kind !== 'turn') {
    const u = (time - step.liftOff) / (step.land - step.liftOff);
    // Recover forward after release while the rising heel keeps the ankle behind the knee.
    const forward = u + (light ? .32 : .20) * u * (1 - u);
    x = mix(step.from.point[0], step.to.point[0], smooth(forward));
    const delayed = u - .26 * u * (1 - u);
    if (light) {
      const liftTime = mix(step.liftOff, step.land, delayed);
      lift = .40 * route.sample(liftTime).feet[side].position[1];
    } else {
      const peakLift = route.sample((step.liftOff + step.land) / 2).feet[side].position[1];
      lift = peakLift * .40 * 16 * delayed ** 2 * (1 - delayed) ** 2;
    }

    const peakPitch = light ? .50 : .65;
    const peakAt = light ? .24 : .17;
    const flattenAt = .60;
    if (u < peakAt) {
      angle = mix(toeAngle(step, light), peakPitch, smooth(u / peakAt));
    } else if (u < flattenAt) {
      angle = mix(peakPitch, -.045, smooth((u - peakAt) / (flattenAt - peakAt)));
    } else {
      angle = mix(-.045, heelAngle(step, light), smooth((u - flattenAt) / (1 - flattenAt)));
    }
  } else if (!swing) {
    const next = route.steps.find(s => s.side === side && time <= s.liftOff);
    let previous: Step | undefined;
    for (const s of route.steps) {
      if (s.land > time) break;
      if (s.side === side) previous = s;
    }
    if (previous && previous.kind !== 'turn') {
      const heelEnd = previous.land + .26 * (previous.land - previous.start);
      angle = heelAngle(previous, light) * (1 - smooth((time - previous.land) / (heelEnd - previous.land)));
    }
    if (next && next.kind !== 'turn') {
      const raise = Math.max(next.liftOff - (light ? .62 : .42) * (next.land - next.start),
        next.kind === 'start' ? next.start : -Infinity);
      angle += toeAngle(next, light) * smooth((time - raise) / (next.liftOff - raise));
    }
  }

  if (angle === 0) angle = 0;
  const rock = rocker(angle, rig);
  const origin: Point = [(x - pose.pelvis[0]) * facing + offsetX + rock.x, floorY - lift + rock.y];
  const rotatedAnkle = rotate(rig.ankleInBoot, angle);
  const ankle: Point = [origin[0] + rotatedAnkle[0], origin[1] + rotatedAnkle[1]];
  const contact: Contact = swing ? 'air' : angle < 0 ? 'heel' : angle > 0 ? 'toe' : 'flat';
  return {
    ankle, angle, contact,
    contactPoint: swing ? null : [origin[0] + rock.pivot[0], floorY],
    contactStation: swing ? null : x,
  };
}

/** Sample the boot and its contact with the floor independently of leg reach. */
export function sampleWalkFoot(route: Route, time: number, side: Side, options: WalkFootOptions = {}): WalkFootSample {
  return footAt(route, route.sample(time), time, side, options);
}

export function sampleWalkLeg(route: Route, time: number, side: Side, options: WalkLegOptions = {}): WalkLegSample {
  const pose = route.sample(time);
  const foot = footAt(route, pose, time, side, options);
  const projection = Math.cos(pose.heading);
  const hip: Point = options.hip ?? [
    (projection >= 0 ? 1 : -1) * (side === 'left' ? 10.71 : -10.71) * Math.sin(pose.heading),
    -route.sample(-1).pelvis[1],
  ];
  const rig = options.rig ?? defaultWalkLegRig;
  if (![...hip, rig.thigh, rig.shin].every(Number.isFinite) || rig.thigh <= 0 || rig.shin <= 0) {
    throw new RangeError('Expected finite hip coordinates and positive leg lengths');
  }
  return { ...foot, hip, knee: kneeAt(hip, foot.ankle, rig, Math.abs(projection)) };
}
