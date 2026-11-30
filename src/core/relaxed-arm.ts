import { add3, scale3 } from './frame3';
import type { Vec3 } from './spatial';

/** Author-supplied lengths and angles in radians. Positive pitch goes forward from down.
 * Positive spread goes away from the torso. Forearm pitch adds flexion to upper pitch.
 * Wrist angles are relative to the forearm. Swing describes the change for drive = +1. */
export interface RelaxedArmSpec {
  readonly upper: { readonly length: number; readonly pitch: number; readonly spread: number };
  readonly forearm: { readonly length: number; readonly flexion: number; readonly spread: number };
  readonly wrist: { readonly pitch: number; readonly spread: number };
  readonly swing: { readonly pitch: number; readonly flexion: number };
}

/** Signed drives for the orientation of the three segments, in [-1,1]. */
export interface ArmSwingDrive {
  readonly upper: number;
  readonly forearm: number;
  readonly hand: number;
}

/** Smooth a seekable drive over a finite window in seconds. Sampling at different
 * time offsets gives successive joints a delay. A held zero stays exactly zero. */
export function sampleArmDrive(at: (time: number) => number, time: number, radius: number): number {
  if (!Number.isFinite(time) || !Number.isFinite(radius) || radius < 0)
    throw new RangeError('Arm drive needs a finite time and nonnegative smoothing radius');
  const samples = [-1, -.5, 0, .5, 1].map(offset => at(time + offset * radius));
  if (samples.some(value => !Number.isFinite(value) || Math.abs(value) > 1))
    throw new RangeError('Arm drive samples must be in [-1,1]');
  return (samples[0] + 4 * samples[1] + 6 * samples[2] + 4 * samples[3] + samples[4]) / 16;
}

function direction(pitch: number, spread: number): Vec3 {
  return [Math.sin(spread), Math.cos(pitch) * Math.cos(spread), Math.sin(pitch) * Math.cos(spread)];
}

/** Free-arm FK. Elbow and wrist are offsets from the shoulder, and handDirection is unit length.
 * The axes are [outward, down, forward] for either anatomical arm. The caller mirrors and
 * projects in its body frame. The scalar form moves all three segments together.
 * Independent drives let the forearm and hand finish a swing at different times. */
export function sampleRelaxedArm(spec: RelaxedArmSpec, drive: number | ArmSwingDrive = 0) {
  const { upper, forearm, wrist, swing } = spec;
  const drives = typeof drive === 'number' ? {upper:drive,forearm:drive,hand:drive} : drive;
  const shaftSwing = swing.pitch + swing.flexion;
  const upperPitch = upper.pitch + drives.upper * swing.pitch;
  // Delays affect absolute segment directions while preserving the scalar arithmetic.
  const forearmPitch = upperPitch + forearm.flexion + drives.upper * swing.flexion
    + (drives.forearm - drives.upper) * shaftSwing;
  const handPitch = forearmPitch + wrist.pitch + (drives.hand - drives.forearm) * shaftSwing;
  const handSpread = forearm.spread + wrist.spread;
  if ([drives.upper, drives.forearm, drives.hand].some(v => !Number.isFinite(v) || Math.abs(v) > 1) ||
      upper.length <= 0 || forearm.length <= 0 ||
      ![upper.length + forearm.length, upperPitch, forearmPitch, handPitch,
        upper.spread, forearm.spread, handSpread].every(Number.isFinite)) {
    throw new RangeError('Free-arm FK needs positive lengths, finite angles and a drive in [-1,1]');
  }
  const elbow = scale3(direction(upperPitch, upper.spread), upper.length);
  const wristOffset = add3(elbow, scale3(direction(forearmPitch, forearm.spread), forearm.length));
  return { elbow, wrist: wristOffset, handDirection: direction(handPitch, handSpread) };
}
