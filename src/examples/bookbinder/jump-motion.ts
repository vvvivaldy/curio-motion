import {solveTwoBone} from '../../core/kinematics';
import {sampleRelaxedArm} from '../../core/relaxed-arm';
import type {Vec3} from '../../core/spatial';
import {sampleSpringImpulse,type SpringImpulse} from '../../core/spring';
import {clamp, mix, sampleTravel, tween} from '../../core/time';
import {artistHip, artistShoulder, bookbinderRelaxedArm, bootAnkleHeight, profileBootToe, type ArtistPose} from './artist';
import {floorPoint, studioCamera} from './floor';
import {bookbinderJumpSettings} from './jump-settings';

const atFrame = (frame: number) => frame / bookbinderJumpSettings.fps;
export const jumpFrames = {
  prepare: 12, crouch: 28, roll: 32, takeoff: 36, contact: 50,
  flat: 54, springSettled: 62, settled: 73,
} as const;
const {prepare, crouch, roll, takeoff, contact, flat, springSettled} = jumpFrames;
const standHeight = 85.8;
const crouchHeight = 64;
const launchHeight = 91.8;
const gravity = 730; // Drawing units per second squared, chosen for this shot.
const flightDuration = atFrame(contact - takeoff);
const launchVelocity = (standHeight - launchHeight) / flightDuration + .5 * gravity * flightDuration;
const impactVelocity = gravity * flightDuration - launchVelocity;
export const landing = {
  start: atFrame(contact), velocity: impactVelocity,
  frequencyHz: 2.15, dampingRatio: .47, duration: atFrame(springSettled) - atFrame(contact), fade: atFrame(3),
} as const;
export const heavyLanding = {
  ...landing, frequencyHz: .86, dampingRatio: .96, duration: atFrame(40), fade: atFrame(11),
} as const;

interface LandingStyle {
  impulse: SpringImpulse;
  recoverAt: number;
  catchHold: number;
  catchEnd: number;
}
const lightStyle = {impulse: landing, recoverAt: 71, catchHold: 56, catchEnd: 70};
const heavyStyle = {impulse: heavyLanding, recoverAt: 83, catchHold: 61, catchEnd: 83};

const camera = studioCamera;
const actorX = 169, actorDepth = 29;
const stance = {near: {x: -9, z: 10}, far: {x: 12, z: -10}} as const;
const toeAtRelease = .22, toeAtImpact = .16;

const forwardDistance = 84;
const takeoffX = 7;
const touchdownX = forwardDistance - 11;
const travelVelocity = (touchdownX - takeoffX) / flightDuration;
const brakeEnd = atFrame(56);

function forwardPelvisX(time: number, lowering: number, pushSeconds: number) {
  if (time <= atFrame(crouch)) return -11 * lowering;
  if (time <= atFrame(takeoff)) {
    const u = (time - atFrame(crouch)) / pushSeconds;
    return mix(-11, takeoffX, u * u * (3 - 2 * u)) + travelVelocity * pushSeconds * u * u * (u - 1);
  }
  if (time < atFrame(contact)) return takeoffX + travelVelocity * (time - atFrame(takeoff));
  const seconds = brakeEnd - atFrame(contact);
  const u = clamp((time - atFrame(contact)) / seconds);
  return mix(touchdownX, forwardDistance, u * u * (3 - 2 * u)) + travelVelocity * seconds * u * (1 - u) ** 2;
}

function sampleJump(time: number, traveling: boolean, style: LandingStyle = lightStyle) {
  const phase = (first: number, last: number) => tween(time, atFrame(first), atFrame(last));
  const lowering = phase(prepare, crouch);
  const rise = phase(crouch, takeoff);
  const recover = phase(contact, style.recoverAt);
  const flight = time > atFrame(takeoff) && time < atFrame(contact);
  const u = (time - atFrame(takeoff)) / flightDuration;
  const spring = sampleSpringImpulse(time, style.impulse);
  const pushSeconds = atFrame(takeoff - crouch);
  let pelvisHeight: number;
  if (time <= atFrame(crouch)) {
    pelvisHeight = mix(standHeight, crouchHeight, lowering);
  } else if (time <= atFrame(takeoff)) {
    const push = (time - atFrame(crouch)) / pushSeconds;
    // Hermite from the held crouch to the flight's actual initial upward speed.
    const ease = push * push * (3 - 2 * push);
    pelvisHeight = mix(crouchHeight, launchHeight, ease) + launchVelocity * pushSeconds * push * push * (push - 1);
  } else if (time < atFrame(contact)) {
    const travel = time - atFrame(takeoff);
    pelvisHeight = launchHeight + launchVelocity * travel - .5 * gravity * travel * travel;
  } else {
    pelvisHeight = standHeight - spring.offset;
  }
  const arc = flight ? 4 * u * (1 - u) : 0;
  // Release the planted toe with zero initial foot speed; the first sampled
  // airborne pose already lies on the full clearance arc.
  const clearance = phase(takeoff, takeoff + .5) * arc * (traveling ? 34 + 12 * arc : 23 + 14 * arc);
  const impactToe = traveling ? 0 : toeAtImpact;
  const toe = time <= atFrame(takeoff) ? toeAtRelease * phase(roll, takeoff)
    : flight ? mix(toeAtRelease, impactToe, phase(takeoff, contact)) - (traveling ? .135 : .19) * arc ** 2
      : impactToe * (1 - phase(contact, flat));
  // For the forward jump, carry the hip hinge from the backswing through
  // extension and flight. Release it only as the weight settles on landing.
  const forwardLean = .56 * lowering - .03 * phase(38, 44) + .018 * phase(45, contact);
  const lean = traveling
    ? forwardLean * (1 - recover) + .009 * spring.offset
    : .32 * lowering * (1 - rise) - .08 * phase(30, 40) * (1 - phase(42, 47))
      + .14 * phase(44, contact) * (1 - recover) + .014 * spring.offset;
  const pelvisX = traveling ? forwardPelvisX(time, lowering, pushSeconds)
    : -11 * lowering * (1 - rise) + 4 * phase(31, 42) * (1 - phase(47, 65));
  // Both contact patches are stationary on the floor until release. The
  // airborne toes advance to their second anchors and stop there on landing.
  const footAdvance = traveling ? forwardDistance * sampleTravel(time, {
    start: atFrame(takeoff), end: atFrame(contact), ramp: atFrame(4),
  }).progress : 0;
  const yaw = .21;
  const actor: ArtistPose = {facing: 1, phase: 0, walking: false, view: 'profile', yaw,
    headYaw: .25, torsoPitch: lean};
  const [x, floorY] = floorPoint(actorX + pelvisX, actorDepth);
  const bodyShift = -pelvisHeight - artistHip(actor, 'near', true)[1];

  function leg(side: keyof typeof stance) {
    const {x: restX, z} = stance[side];
    const reach = traveling ? 0 : side === 'near' ? 7 : 12;
    const tuck = side === 'near' ? 1.5 : 0;
    const c = Math.cos(toe), s = Math.sin(toe);
    // The right-facing profile's x=23 sole endpoint is its lowest drawn point
    // for the supported angles (0..0.22 rad). It stays fixed in floor space.
    const pivotX = restX + profileBootToe + reach * arc ** 2 + footAdvance;
    const lift = clearance + tuck * arc ** 2;
    const ankle: Vec3 = [pivotX - profileBootToe*c + bootAnkleHeight*s - pelvisX,
      -lift - profileBootToe*s - bootAnkleHeight*c, z];
    const [hipX, hipY] = artistHip(actor, side, true);
    const hip: Vec3 = [hipX, hipY + bodyShift, z * .65];
    const knee = solveTwoBone(hip, ankle, 40, 40, [1, 0, 0]);
    const projected = (point: Vec3) => [point[0], point[1] + point[2] * camera.elevation - bodyShift] as const;
    const [toeX, groundY] = floorPoint(actorX + pivotX, actorDepth + z);
    return {hip, knee, ankle, pivotX: toeX, groundY, lift, drawing: {
      knee: projected(knee), ankle: projected(ankle), angle: toe, footHeading: 0, footDepth: z,
    }};
  }
  const near = leg('near'), far = leg('far');
  const anatomy = {...actor, nearLeg: near.drawing, farLeg: far.drawing};

  function arm(side: 'right' | 'left') {
    const lag = side === 'right' ? 0 : 1.25;
    const armPhase = (first: number, last: number) => phase(first + lag, last + lag);
    const backswing = armPhase(15, 28) * (1 - armPhase(28, 36));
    const forward = armPhase(28, 40) * (1 - armPhase(45, 58));
    const catchBalance = armPhase(46, 54) * (1 - armPhase(style.catchHold, style.catchEnd));
    const elbowBend = .47 * forward + .27 * catchBalance - .17 * backswing;
    const {upper, forearm} = bookbinderRelaxedArm;
    const fk = sampleRelaxedArm({
      ...bookbinderRelaxedArm,
      upper: {...upper, pitch: upper.pitch - .91 * backswing + 1.37 * forward + .26 * catchBalance},
      forearm: {...forearm, flexion: forearm.flexion + elbowBend},
    });
    const [sx, sy] = artistShoulder(anatomy, side);
    const c = Math.cos(lean), s = Math.sin(lean);
    const sign = side === 'right' ? 1 : -1;
    const project = ([out, down, front]: Vec3) => [
       Math.cos(yaw) * (front * c - down * s) - Math.sin(yaw) * sign * out,
      down * c + front * s,
    ] as const;
    const place = (offset: Vec3) => {
      const [x, y] = project(offset);
      return [sx + x, sy + y] as const;
    };
    return {elbow: place(fk.elbow), wrist: place(fk.wrist), palmAxis: project(fk.handDirection)};
  }
  const hands = time >= atFrame(15) && time < atFrame(style.catchEnd + 1.25) ? {
    rightArm: arm('right'), leftArm: arm('left'),
  } : {};
  return {x, y: floorY + bodyShift * camera.scale, artist: {...anatomy, ...hands},
    feet: {near, far}, pelvisHeight, pelvisX, clearance, spring};
}

export function jumpPose(time: number) {
  return sampleJump(time, false);
}

export function forwardJumpPose(time: number) {
  return sampleJump(time, true);
}

export function heavyForwardJumpPose(time: number) {
  return sampleJump(time, true, heavyStyle);
}
