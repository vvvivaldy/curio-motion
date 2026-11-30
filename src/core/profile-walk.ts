import { mix, sampleTravel, smooth } from './time'

export type Side = 'left' | 'right'
type Pair<T> = Readonly<Record<Side, T>>
type FloorPoint = readonly [x: number, z: number]
type WorldPoint = readonly [x: number, y: number, z: number]
type Mode = 'outbound' | 'turn' | 'return' | 'hold'
type Phase = 'contact' | 'weight' | 'passing' | 'rise' | 'turn' | 'settle' | 'hold'

export interface WalkOptions {
  startX?: number
  direction?: 1 | -1
  turnSign?: 1 | -1
  firstSwing?: Side
  /** World drawing units; regular advance between consecutive footfalls. */
  stepLength?: number
  /** Full steps per passage, between the opening and closing steps. */
  regularSteps?: number
  /** Extra placement ahead along travel; the light profile also tapers it into the opening step. */
  footLead?: number
  /** Cadence-matched travel; 'fluid' adds continuous ordinary-step foot transfer. */
  motionProfile?: 'light' | 'fluid'
  stepSeconds?: number
  /** Alternating foot placements for the complete half-turn, including the closing foot. */
  turnSteps?: number
  turnStepSeconds?: number
  hipHeight?: number
  halfWidth?: number
  swingLift?: number
}

interface Anchor {
  readonly point: FloorPoint
  readonly heading: number
}

export interface Step {
  readonly mode: Exclude<Mode, 'hold'>
  readonly kind: 'start' | 'regular' | 'close' | 'turn'
  readonly side: Side
  readonly start: number
  readonly liftOff: number
  readonly land: number
  readonly from: Anchor
  readonly to: Anchor
  readonly poses: readonly [contact: number, weight: number, passing: number, rise: number]
}

interface Passage {
  readonly mode: Step['mode']
  readonly start: number
  readonly end: number
  readonly from: number
  readonly to: number
}

export interface FootSample {
  readonly position: WorldPoint
  readonly heading: number
  readonly planted: boolean
}

export interface WalkSample {
  readonly mode: Mode
  readonly phase: Phase
  readonly stepIndex: number | null
  readonly heading: number
  readonly pelvis: WorldPoint
  readonly feet: Pair<FootSample>
  readonly weights: Pair<number>
  readonly supportPoint: FloorPoint
  /** Signed fore/aft opposite arm hint. Convert to the rig's own shoulder range. */
  readonly armDrive: Pair<number>
}

export const walkDefaults = Object.freeze({
  startX: 0, direction: 1 as const, turnSign: 1 as const, firstSwing: 'left' as const,
  stepLength: 27, regularSteps: 3, footLead: 0, stepSeconds: .56, turnSteps: 3, turnStepSeconds: .40,
  hipHeight: 58, halfWidth: 10, swingLift: 9,
})

const other = (side: Side): Side => side === 'left' ? 'right' : 'left'
const sides = ['left', 'right'] as const
const clamp01 = (x: number) => Math.max(0, Math.min(1, x))
const doubleSupport = .22
const settle = .20
const hold = .24
// Heading is a floor-plane angle, measured from +X toward +Z.
const around = (x: number, side: Side, heading: number, halfWidth: number): FloorPoint => {
  const offset = side === 'left' ? halfWidth : -halfWidth
  return [x + offset * Math.sin(heading), -offset * Math.cos(heading)]
}

export function createProfileWalk(options: WalkOptions = {}) {
  const { startX, direction, turnSign, firstSwing, stepLength, stepSeconds,
    turnStepSeconds, turnSteps, hipHeight, halfWidth, swingLift, regularSteps, footLead, motionProfile } = { ...walkDefaults, ...options }
  if (![startX, stepLength, stepSeconds, turnStepSeconds, hipHeight, halfWidth, swingLift, footLead].every(Number.isFinite) ||
      Math.min(stepLength, stepSeconds, turnStepSeconds, hipHeight, halfWidth, swingLift) <= 0 ||
      ![1, -1].includes(direction) || ![1, -1].includes(turnSign) || !sides.includes(firstSwing)) {
    throw new RangeError('Expected finite floor coordinates, positive dimensions and valid sides')
  }

  if (motionProfile !== undefined && motionProfile !== 'light' && motionProfile !== 'fluid') {
    throw new RangeError('Unknown walking motion profile')
  }
  const light = motionProfile === 'light' || motionProfile === 'fluid'
  const fluid = motionProfile === 'fluid'
  if (footLead < 0 || footLead >= stepLength) throw new RangeError('footLead must be in [0, stepLength)')
  if (!Number.isInteger(regularSteps) || regularSteps < 1 || regularSteps > 30) {
    throw new RangeError('regularSteps must be an integer from 1 to 30')
  }

  if (!Number.isInteger(turnSteps) || turnSteps < 3 || turnSteps > 31) {
    throw new RangeError('turnSteps must be an integer from 3 to 31')
  }

  const startHeading = direction === 1 ? 0 : Math.PI
  const endHeading = startHeading + turnSign * Math.PI
  const passageAdvance = regularSteps + .5
  const turnX = startX + direction * stepLength * passageAdvance
  if (!Number.isFinite(turnX) || direction * (turnX - startX) <= 0) {
    throw new RangeError('Route exceeds representable scale')
  }
  const initial: Pair<Anchor> = {
    left: { point: around(startX, 'left', startHeading, halfWidth), heading: startHeading },
    right: { point: around(startX, 'right', startHeading, halfWidth), heading: startHeading },
  }
  const feet: Record<Side, Anchor> = { ...initial }
  const steps: Step[] = []
  const passages: Passage[] = []
  let cursor = hold

  function addStep(mode: Step['mode'], kind: Step['kind'], side: Side, x: number, heading: number, seconds: number) {
    const land = cursor + seconds
    const liftOff = cursor + doubleSupport * seconds
    steps.push({
      mode, kind, side, start: cursor, liftOff, land, from: feet[side],
      to: { point: around(x, side, heading, halfWidth), heading },
      poses: [cursor, cursor + .18 * seconds, mix(liftOff, land, .5), mix(liftOff, land, .8)],
    })
    feet[side] = steps[steps.length - 1].to
    cursor = land
  }

  function addWalk(mode: 'outbound' | 'return', from: number, to: number, heading: number, first: Side) {
    const start = cursor
    // First half-step, regular alternating steps, then one closing step.
    for (let index = 0; index <= regularSteps + 1; index++) {
      const kind = index === 0 ? 'start' : index > regularSteps ? 'close' : 'regular'
      const nominal = kind === 'close' ? to : mix(from, to, (index + .5) / passageAdvance)
      const strideSign = Math.sign(to - from)
      const lead = kind === 'regular' && index < regularSteps ? strideSign * footLead
        : light && kind === 'start' ? .60 * strideSign * footLead : 0
      const station = nominal + lead
      addStep(mode, kind, index % 2 === 0 ? first : other(first), station, heading, stepSeconds)
    }
    passages.push({ mode, start, end: cursor, from, to })
    cursor += settle + hold
  }

  addWalk('outbound', startX, turnX, startHeading, firstSwing)

  const turnStart = cursor
  // Advance successive footprints around the arc; the last foot closes beside the first.
  for (let index = 0; index < turnSteps; index++) {
    const side = index % 2 === 0 ? firstSwing : other(firstSwing)
    const phase = Math.min(1, (index + 1) / (turnSteps - 1))
    addStep('turn', 'turn', side, turnX, startHeading + turnSign * Math.PI * phase, turnStepSeconds)
  }
  passages.push({ mode: 'turn', start: turnStart, end: cursor, from: turnX, to: turnX })
  cursor += settle + hold

  const returnSwing = turnSteps % 2 === 1 ? other(firstSwing) : firstSwing
  addWalk('return', turnX, startX, endHeading, returnSwing)
  const duration = cursor
  if (!Number.isFinite(duration) ||
      steps.some(step => !(step.start < step.liftOff && step.liftOff < step.land))) {
    throw new RangeError('Route or timing exceeds representable scale')
  }

  // Keep the public plan safe to retain or share with a drawing adapter.
  for (const step of steps) {
    for (const anchor of [step.from, step.to]) {
      Object.freeze(anchor.point)
      Object.freeze(anchor)
    }
    Object.freeze(step.poses)
    Object.freeze(step)
  }
  Object.freeze(steps)
  for (const passage of passages) Object.freeze(passage)
  Object.freeze(passages)
  const newestSteps = steps.slice().reverse()
  const newestPassages = passages.slice().reverse()

  function sample(time: number): WalkSample {
    if (!Number.isFinite(time)) throw new RangeError('Expected finite seconds')
    const passage = passages.find(p => time >= p.start && time < p.end)
    const lastPassage = newestPassages.find(p => time >= p.end)
    const stepIndex = steps.findIndex(s => time >= s.start && time < s.land)
    const step = steps[stepIndex]
    const lastStep = newestSteps.find(s => time >= s.land)
    const firstStep = step && (stepIndex === 0 || steps[stepIndex - 1].mode !== step.mode)
    let leftWeight = .5
    if (step) {
      const target = step.side === 'left' ? 0 : 1
      leftWeight = mix(firstStep ? .5 : 1 - target, target,
        smooth((time - step.start) / (step.liftOff - step.start)))
    } else if (lastStep) {
      leftWeight = mix(lastStep.side === 'left' ? 0 : 1, .5, smooth((time - lastStep.land) / settle))
    }
    const weights = { left: leftWeight, right: 1 - leftWeight }

    function sampleFoot(side: Side): FootSample {
      if (step?.side === side && time > step.liftOff) {
        const u = clamp01((time - step.liftOff) / (step.land - step.liftOff))
        const blend = smooth(u)
        const heading = mix(step.from.heading, step.to.heading, blend)
        // Spread recovery and the later forward swing without introducing a stop between them.
        const spread = u * (1 - u)
        const advance = fluid && step.kind === 'regular'
          ? mix(smooth(u + .32 * spread), smooth(u - .72 * spread), .5)
          : blend
        const [x, z] = step.mode === 'turn' ? around(turnX, side, heading, halfWidth) : [
          mix(step.from.point[0], step.to.point[0], advance),
          mix(step.from.point[1], step.to.point[1], blend),
        ]
        const height = (step.mode === 'turn' ? .8 : 1) * swingLift
        const lift = light ? height * (4 * u * (1 - u)) ** 3 : height * 16 * u ** 2 * (1 - u) ** 2
        return { position: [x, lift, z], heading, planted: false }
      }
      const anchor = newestSteps.find(s => s.side === side && time >= s.land)?.to ?? initial[side]
      return { position: [anchor.point[0], 0, anchor.point[1]], heading: anchor.heading, planted: true }
    }

    const feet = { left: sampleFoot('left'), right: sampleFoot('right') }
    const supportPoint: FloorPoint = [
      mix(feet.right.position[0], feet.left.position[0], leftWeight),
      mix(feet.right.position[2], feet.left.position[2], leftWeight),
    ]
    let x = lastPassage?.to ?? startX
    let heading = time >= turnStart ? endHeading : startHeading
    let offset = 0
    let arm = 0
    if (passage?.mode === 'turn') {
      const turnProgress = turnSteps === 3
        ? smooth((time - passage.start) / (passage.end - passage.start))
        : sampleTravel(time, { start: passage.start, end: passage.end, ramp: turnStepSeconds }).progress
      heading = mix(startHeading, endHeading, turnProgress)
    } else if (passage && step) {
      // A passage travels (regularSteps + .5) strides in (regularSteps + 2) slots.
      // The two half-area ramps make the steady speed exactly stepLength / stepSeconds.
      const duration = passage.end - passage.start
      const ramp = light ? Math.min(1.5 * stepSeconds, duration / 2) : stepSeconds
      const travel = sampleTravel(time, { start: passage.start, end: passage.end, ramp })
      x = mix(passage.from, passage.to, travel.progress)
      const envelope = clamp01(travel.velocity * (duration - ramp))
      if (light) {
        const phase = (time - passage.start) / stepSeconds
        // The pelvis yields slightly at heel strike and advances across the new support.
        const transfer = Math.sin(2 * Math.PI * (phase - .085))
        x += Math.sign(passage.to - passage.from) * .020 * stepLength * envelope ** 2 * transfer
        offset = -.032 * hipHeight * envelope * Math.cos(2 * Math.PI * (phase - .55))
      } else {
        const u = (time - step.start) / (step.land - step.start)
        // Drop while accepting weight, then rise late in the same step.
        const keys = [[0, 0], [.20, -.033], [.60, 0], [.84, .020], [1, 0]] as const
        let segment = 0
        while (segment < keys.length - 2 && u >= keys[segment + 1][0]) segment++
        const [a, b] = [keys[segment], keys[segment + 1]]
        offset = hipHeight * envelope * mix(a[1], b[1], smooth((u - a[0]) / (b[0] - a[0])))
      }
      const feetSeparationX = (feet.left.position[0] - feet.right.position[0]) * Math.cos(heading)
      arm = -.7 * envelope * Math.tanh(feetSeparationX / stepLength)
    }
    const mode = passage?.mode ?? 'hold'
    let phase: Phase = lastStep && time < lastStep.land + settle ? 'settle' : 'hold'
    if (step) {
      if (mode === 'turn') phase = 'turn'
      else if (time < step.start + .07 * (step.land - step.start)) phase = 'contact'
      else if (time <= step.liftOff) phase = 'weight'
      else phase = time < step.poses[3] ? 'passing' : 'rise'
    }
    return {
      mode, phase, stepIndex: stepIndex === -1 ? null : stepIndex, heading,
      pelvis: [x, hipHeight + offset, .24 * supportPoint[1]], feet, weights, supportPoint,
      armDrive: { left: arm, right: -arm },
    }
  }

  return { duration, steps: steps as readonly Step[], passages: passages as readonly Passage[], sample,
    ...(light ? { motionProfile } : {}) }
}
