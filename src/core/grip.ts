import { relativeAngle } from './kinematics';
import { attachAnchor, localPoint, type LocalFrame2D } from './spatial';

export interface GripTrackOptions {
  readonly pickup: number;
  readonly release: number;
  readonly initial: LocalFrame2D;
  readonly final: LocalFrame2D;
  /** Object frame in the coordinate space of the gripping hand. */
  readonly objectInHand: LocalFrame2D;
  /** Pure sampler of the hand frame in the same world coordinates as both supports. */
  readonly handAt: (time: number) => LocalFrame2D;
}

export interface GripSample {
  readonly owner: 'source' | 'hand' | 'destination';
  readonly frame: LocalFrame2D;
}

function frameCopy({ origin, angle, scale }: LocalFrame2D): LocalFrame2D {
  if (origin.length !== 2 || ![...origin, angle, scale].every(Number.isFinite) || scale <= 0) {
    throw new RangeError('Grip frames require finite coordinates and a positive uniform scale');
  }
  return { origin: [...origin], angle, scale };
}

/** World hand frame that places the object at the supplied world frame. */
export function handFrameForGrip(object: LocalFrame2D, objectInHand: LocalFrame2D): LocalFrame2D {
  const world = frameCopy(object);
  const local = frameCopy(objectInHand);
  return frameCopy(attachAnchor({
    origin: [0, 0], angle: world.angle - local.angle, scale: world.scale / local.scale,
  }, local.origin, world.origin));
}

function checkHandoff(name: 'Pickup' | 'Release', held: LocalFrame2D, supported: LocalFrame2D) {
  const distance = Math.hypot(held.origin[0] - supported.origin[0], held.origin[1] - supported.origin[1]);
  const angle = Math.abs(relativeAngle(held.angle, supported.angle));
  const scale = Math.abs(held.scale - supported.scale) / Math.max(held.scale, supported.scale);
  if (distance > 1e-6 || !Number.isFinite(angle) || angle > 1e-8 || scale > 1e-8) {
    throw new RangeError(`${name} grip frame mismatch (origin ${distance}, angle ${angle}, relative scale ${scale})`);
  }
}

/** A book or other rigid drawing changes its frame driver at two authored contact times. */
export function createGripTrack({ pickup, release, initial, final, objectInHand, handAt }: GripTrackOptions) {
  if (!Number.isFinite(pickup) || !Number.isFinite(release) || release <= pickup || typeof handAt !== 'function') {
    throw new RangeError('Expected a hand sampler and finite pickup before release');
  }
  const source = frameCopy(initial);
  const destination = frameCopy(final);
  const local = frameCopy(objectInHand);

  function heldAt(time: number): LocalFrame2D {
    const hand = frameCopy(handAt(time));
    return frameCopy({
      origin: localPoint(local.origin, hand),
      angle: hand.angle + local.angle,
      scale: hand.scale * local.scale,
    });
  }

  checkHandoff('Pickup', heldAt(pickup), source);
  checkHandoff('Release', heldAt(release), destination);

  return {
    sample(time: number): GripSample {
      if (!Number.isFinite(time)) throw new RangeError('Grip time must be finite');
      if (time < pickup) return { owner: 'source', frame: frameCopy(source) };
      if (time >= release) return { owner: 'destination', frame: frameCopy(destination) };
      return { owner: 'hand', frame: heldAt(time) };
    },
  };
}
