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

function direction(pitch: number, spread: number): Vec3 {
  return [Math.sin(spread), Math.cos(pitch) * Math.cos(spread), Math.sin(pitch) * Math.cos(spread)];
}

/** Free-arm FK. Elbow and wrist are offsets from the shoulder, and handDirection is unit length.
 * The axes are [outward, down, forward] for either anatomical arm. The caller mirrors and
 * projects in its body frame. Drive is signed in [-1,1], with an exact held pose at zero. */
export function sampleRelaxedArm(spec: RelaxedArmSpec, drive = 0) {
  const { upper, forearm, wrist, swing } = spec;
  const upperPitch = upper.pitch + drive * swing.pitch;
  const forearmPitch = upperPitch + forearm.flexion + drive * swing.flexion;
  const handPitch = forearmPitch + wrist.pitch;
  const handSpread = forearm.spread + wrist.spread;
  if (Math.abs(drive) > 1 || upper.length <= 0 || forearm.length <= 0 ||
      ![upper.length + forearm.length, upperPitch, forearmPitch, handPitch,
        upper.spread, forearm.spread, handSpread].every(Number.isFinite)) {
    throw new RangeError('Free-arm FK needs positive lengths, finite angles and a drive in [-1,1]');
  }
  const elbow = scale3(direction(upperPitch, upper.spread), upper.length);
  const wristOffset = add3(elbow, scale3(direction(forearmPitch, forearm.spread), forearm.length));
  return { elbow, wrist: wristOffset, handDirection: direction(handPitch, handSpread) };
}
