import {attachAnchor, localPoint, type LocalFrame2D, type Point2, type Vec3} from '../../core/spatial';
import {clamp, tween} from '../../core/time';
import {homeCan, robotRigAt} from '../amber-robot/motion';
import {canAnchors} from '../amber-robot/model';
import {descendingPlaneTime, flightPosition, type FlightStart} from '../event-flight';
import {lip, nozzleOut, planter} from './layout';

const gravity = 490;
const homeGrip = localPoint(canAnchors.grip, homeCan);
export const pours = [
  {tiltStart: 3.13, tiltEnd: 3.51, start: 3.53, end: 4.66, levelStart: 4.66, levelEnd: 4.99, angle: .286, speed: 84},
  {tiltStart: 5.02, tiltEnd: 5.32, start: 5.34, end: 6.41, levelStart: 6.41, levelEnd: 6.74, angle: .308, speed: 90},
] as const;
type Pour = typeof pours[number];

export const canLiftWindow = [2.1, 3.10] as const;
export const canReturnWindow = [6.50, 7.1] as const;
export const canReturnTime = canReturnWindow[1];

export function wateringCan(time: number): LocalFrame2D {
  const lift = tween(time, ...canLiftWindow) * (1 - tween(time, ...canReturnWindow));
  const angle = pours.reduce((sum, pour) => sum + pour.angle
    * tween(time, pour.tiltStart, pour.tiltEnd) * (1 - tween(time, pour.levelStart, pour.levelEnd)), 0);
  return attachAnchor({origin: [0, 0], angle, scale: 1}, canAnchors.grip,
    [homeGrip[0] + 41 * lift, homeGrip[1] - 105 * lift]);
}

export function wateringRobot(time: number) {
  return {...robotRigAt(time, wateringCan(time)), water: []};
}

function toWorld([x, y]: Point2): Vec3 {
  return [x, -y, 0];
}
function toScreen([x, y]: Vec3): Point2 {
  return [x, -y];
}

export function waterRelease(pour: Pour, birth: number) {
  const can = wateringCan(birth);
  const outlet = localPoint(lip, can);
  const along = localPoint([lip[0] + nozzleOut[0], lip[1] + nozzleOut[1]], can);
  const speed = pour.speed + 3.2 * Math.sin(13 * (birth - pour.start));
  // Each pour opens once the handle and tip settle. Capture velocity in the
  // source frame anyway, so moving the emitter never drags emitted water.
  const dt = .0001;
  const previous = localPoint(lip, wateringCan(birth - dt));
  const next = localPoint(lip, wateringCan(birth + dt));
  const launchVelocity: Point2 = [
    (along[0] - outlet[0]) * speed + (next[0] - previous[0]) / (2 * dt),
    (along[1] - outlet[1]) * speed + (next[1] - previous[1]) / (2 * dt),
  ];
  const flight: FlightStart = {time: birth, origin: toWorld(outlet), velocity: toWorld(launchVelocity), gravity};
  return {flight, contact: descendingPlaneTime(flight, -planter.y)};
}

function widthAt(pour: Pour, birth: number, age: number) {
  const onset = tween(birth, pour.start, pour.start + .09);
  const tail = 1 - tween(birth, pour.end - .093, pour.end);
  const pressure = .92 + .08 * Math.sin(birth * 22 + age * 11);
  return .9 + 5 * onset * tail * pressure;
}

function activeStart(pour: Pour, time: number, latest: number) {
  if (waterRelease(pour, pour.start).contact > time) return pour.start;
  // Contact time increases with birth across each authored pour. Invert it
  // to clip the ribbon at the surface rather than behind the front of the pot.
  let low: number = pour.start, high = latest;
  for (let i = 0; i < 24; i++) {
    const middle = (low + high) / 2;
    if (waterRelease(pour, middle).contact < time) low = middle;
    else high = middle;
  }
  return high;
}

function pourAt(pour: Pour, time: number) {
  const lastHit = waterRelease(pour, pour.end).contact;
  const firstHit = waterRelease(pour, pour.start).contact;
  if (time < pour.start || time > lastHit + .30) return [];
  const latest = Math.min(time, pour.end);
  const hits = time >= firstHit;
  const inFlight = time < lastHit;
  const oldest = inFlight ? activeStart(pour, time, latest) : pour.end;
  const hitBirth = hits ? oldest : pour.start;
  const hit = waterRelease(pour, hitBirth);
  const stream = inFlight && latest > oldest ? Array.from({length: 19}, (_, i) => {
    const birth = latest + (oldest - latest) * (i / 18);
    const shot = waterRelease(pour, birth);
    const age = time - birth;
    const sampleTime = i === 18 && hits ? shot.contact : time;
    return {point: toScreen(flightPosition(shot.flight, sampleTime)),
      width: widthAt(pour, birth, age)};
  }) : [];
  const impact = hits ? {
    point: toScreen(flightPosition(hit.flight, hit.contact)),
    power: clamp((time - firstHit) / .09) * (1 - tween(time, lastHit - .05, lastHit + .22)),
    phase: (time - firstHit) * 15,
  } : null;
  return [{stream, impact}];
}

export function waterAt(time: number) {
  return pours.flatMap(pour => pourAt(pour, time));
}
