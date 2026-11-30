import assert from 'node:assert/strict'
import { createProfileWalk, walkDefaults, type Side, type WalkSample } from '../src/core/profile-walk'

const sides = ['left', 'right'] as const
const other = (side: Side): Side => side === 'left' ? 'right' : 'left'
const close = (a: number, b: number, eps = 1e-9) => assert.ok(Math.abs(a - b) <= eps, `${a} vs ${b}`)
const dist = (a: readonly number[], b: readonly number[]) => Math.hypot(...a.map((v, i) => v - b[i]))
const timeGrid = (from: number, to: number, n: number) =>
  Array.from({ length: n + 1 }, (_, i) => from + (to - from) * i / n)

function geometry(pose: WalkSample) {
  return [
    ...pose.pelvis, pose.heading, pose.weights.left,
    ...sides.flatMap(s => [...pose.feet[s].position, pose.feet[s].heading]),
    pose.armDrive.left,
  ]
}

const metrics = {
  cases: 0, sampleCount: 0, arbitrarySeeks: 0, ordinaryPasses: 0, fractionalBoundaries: 0,
  maximumPlantedDrift: 0, maximumPlantedHeadingDrift: 0, minimumGroundSeparation: Infinity,
  minimumTurnSeparation: Infinity, maximumAnkleReach: 0, maximumEndpointHipSpeed: 0,
  maximumJoinSlopeDifference: 0, maximumLift: 0, maximumRootSpeed: 0,
  minimumKneeFlexionDegrees: Infinity, maximumKneeFlexionDegrees: 0,
}
for (const direction of [1, -1] as const) {
  for (const turnSign of [1, -1] as const) {
    for (const firstSwing of sides) {
      for (const scale of [1, 1.4]) {
        for (const regularSteps of [3, 7]) {
          const startX = 11
          const plan = createProfileWalk({
            direction, turnSign, firstSwing, startX, regularSteps, stepLength: scale * walkDefaults.stepLength,
            halfWidth: scale * walkDefaults.halfWidth, hipHeight: scale * walkDefaults.hipHeight,
            swingLift: scale * walkDefaults.swingLift,
          })
          metrics.cases++
          assert.equal(plan.steps.length, 2 * (regularSteps + 2) + 3)
          assert.equal(plan.steps.filter(s => s.kind === 'regular').length, 2 * regularSteps)
          close(plan.passages[0].to - startX, direction * (regularSteps + .5) * scale * walkDefaults.stepLength)
          close(plan.duration, 2 * (regularSteps + 2) * walkDefaults.stepSeconds + 3 * walkDefaults.turnStepSeconds + .24 + 3 * .44)
          const turnEnd = plan.passages[1].end
          const afterTurn = plan.sample(turnEnd + .21)
          assert.equal(afterTurn.phase, 'hold')
          assert.ok(afterTurn.feet.left.planted && afterTurn.feet.right.planted)
          close(afterTurn.weights.left, .5)
          close(afterTurn.weights.right, .5)
          assert.deepEqual(afterTurn, plan.sample(turnEnd + .40))
          const initial = plan.sample(-1)
          const end = plan.sample(plan.duration + 1)
          assert.deepEqual(initial, plan.sample(0))
          assert.deepEqual(end, plan.sample(plan.duration))
          close(initial.pelvis[0], startX)
          close(end.pelvis[0], startX)
          close(end.heading - initial.heading, turnSign * Math.PI)
          assert.ok(Math.sign(initial.feet.left.position[2]) === -Math.sign(end.feet.left.position[2]))
          for (const s of sides) {
            close(initial.weights[s], .5)
            close(end.weights[s], .5)
            assert.ok(initial.feet[s].planted && end.feet[s].planted)
            close(initial.armDrive[s], 0)
            close(end.armDrive[s], 0)
          }

          const parked: Record<Side, WalkSample['feet'][Side]> = { ...initial.feet }
          const times = [...new Set([
            ...timeGrid(0, plan.duration, 2400),
            ...plan.steps.flatMap(s => [s.start, s.liftOff, s.land, ...s.poses]),
          ])].sort((a, b) => a - b)
          let previous: WalkSample | undefined
          let previousTime = 0
          const sampleCache = times.map(time => plan.sample(time))
          for (let i = 0; i < times.length; ++i) {
            const pose = sampleCache[i]
            const time = times[i]
            const step = pose.stepIndex === null ? undefined : plan.steps[pose.stepIndex]
            metrics.sampleCount++
            assert.ok(geometry(pose).every(Number.isFinite))
            close(pose.weights.left + pose.weights.right, 1)
            assert.ok(pose.feet.left.planted || pose.feet.right.planted)
            close(pose.armDrive.left + pose.armDrive.right, 0)
            if (pose.mode === 'outbound' || pose.mode === 'return') {
              const leftFootLead = (pose.feet.left.position[0] - pose.feet.right.position[0]) * Math.cos(pose.heading)
              assert.ok(pose.armDrive.left * leftFootLead <= 0)
            }

            const dx = pose.feet.left.position[0] - pose.feet.right.position[0]
            const dz = pose.feet.left.position[2] - pose.feet.right.position[2]
            const separation = Math.hypot(dx, dz) / scale
            metrics.minimumGroundSeparation = Math.min(metrics.minimumGroundSeparation, separation)
            if (pose.mode === 'turn') metrics.minimumTurnSeparation = Math.min(metrics.minimumTurnSeparation, separation)
            assert.ok(separation >= 14.14)

            if (previous && pose.mode !== 'hold' && pose.mode === previous.mode) {
              const movementX = pose.pelvis[0] - previous.pelvis[0]
              const sign = pose.mode === 'outbound' ? direction : -direction
              if (pose.mode === 'turn') {
                close(movementX, 0)
                assert.ok(turnSign * (pose.heading - previous.heading) >= 0)
              } else assert.ok(sign * movementX >= -1e-10)
              if (time - previousTime > 1e-7) {
                metrics.maximumRootSpeed = Math.max(metrics.maximumRootSpeed, Math.abs(movementX) / (time - previousTime) / scale)
              }
            }
            previous = pose
            previousTime = time

            const expectedSupport = [0, 2].map(axis =>
              pose.weights.left * pose.feet.left.position[axis] + pose.weights.right * pose.feet.right.position[axis],
            )
            close(dist(expectedSupport, pose.supportPoint), 0)
            for (const side of sides) {
              const foot = pose.feet[side]
              const [x, y, z] = foot.position
              assert.ok(y >= 0 && pose.weights[side] >= 0 && pose.weights[side] <= 1)
              metrics.maximumLift = Math.max(metrics.maximumLift, y / scale)
              if (foot.planted) {
                close(y, 0)
                const landed = plan.steps.some(s => s.side === side && s.land === time)
                if (landed) parked[side] = foot
                const drift = dist(foot.position, parked[side].position)
                const headingDrift = Math.abs(foot.heading - parked[side].heading)
                metrics.maximumPlantedDrift = Math.max(metrics.maximumPlantedDrift, drift)
                metrics.maximumPlantedHeadingDrift = Math.max(metrics.maximumPlantedHeadingDrift, headingDrift)
                close(drift, 0)
                close(headingDrift, 0)
              } else {
                assert.ok(step?.side === side && y > 0)
                close(pose.weights[side], 0)
                close(pose.weights[other(side)], 1)
              }
              // Synthetic dimensions to diagnose feasibility for the integrator.
              const hipOffset = (side === 'left' ? 8 : -8) * scale
              const reach = Math.hypot(
                x - pose.pelvis[0] - hipOffset * Math.sin(pose.heading),
                y + 6 * scale - pose.pelvis[1],
                z - pose.pelvis[2] + hipOffset * Math.cos(pose.heading),
              ) / scale
              assert.ok(reach > 32 - 28 && reach < 32 + 28)
              metrics.maximumAnkleReach = Math.max(metrics.maximumAnkleReach, reach)
              const flex = Math.acos((reach ** 2 - 32 ** 2 - 28 ** 2) / (2 * 32 * 28)) * 180 / Math.PI
              metrics.minimumKneeFlexionDegrees = Math.min(metrics.minimumKneeFlexionDegrees, flex)
              metrics.maximumKneeFlexionDegrees = Math.max(metrics.maximumKneeFlexionDegrees, flex)
            }
          }

          for (const [i, step] of plan.steps.entries()) {
            if (step.kind !== 'turn') {
              const names = step.poses.map(time => plan.sample(time).phase)
              assert.deepEqual(names, ['contact', 'weight', 'passing', 'rise'])
              assert.equal(plan.sample(step.poses[0]).stepIndex, i)
              const contact = plan.sample(step.poses[0])
              const accepted = plan.sample(step.poses[1])
              if (step.kind === 'regular') assert.ok(accepted.pelvis[1] < contact.pelvis[1])
              const rise = plan.sample(step.poses[3])
              assert.ok(rise.pelvis[1] > accepted.pelvis[1])
            }
            if (step.kind !== 'regular') continue
            const travelDirection = step.mode === 'outbound' ? direction : -direction
            const lead = (t: number) => {
              const q = plan.sample(t)
              return travelDirection * (q.feet[step.side].position[0] - q.feet[other(step.side)].position[0])
            }
            assert.ok(lead(step.liftOff) < 0 && lead(step.land) > 0)
            assert.ok(plan.sample(step.poses[2]).feet[step.side].position[1] > .99 * scale * walkDefaults.swingLift)
            metrics.ordinaryPasses++
          }

          const boundaries = new Set([
            ...plan.steps.flatMap(s => [s.start, s.liftOff, s.land]),
            ...plan.passages.flatMap(p => [p.start, p.end, p.end + .20]),
          ])
          const epsilon = 1e-6
          for (const time of boundaries) {
            const a = geometry(plan.sample(time - epsilon))
            const b = geometry(plan.sample(time))
            const c = geometry(plan.sample(time + epsilon))
            const change = dist(a, c)
            assert.ok(change / scale < .002)
            const slopeDifference = Math.max(...b.map((v, i) => Math.abs(c[i] - 2 * v + a[i]) / epsilon))
            assert.ok(slopeDifference / scale < .005)
            metrics.maximumJoinSlopeDifference = Math.max(metrics.maximumJoinSlopeDifference, slopeDifference / scale)
            metrics.fractionalBoundaries++
          }
          for (const time of plan.passages.flatMap(p => [p.start, p.end])) {
            const v = dist(plan.sample(time + epsilon).pelvis, plan.sample(time - epsilon).pelvis) / (2 * epsilon * scale)
            assert.ok(v < .001)
            metrics.maximumEndpointHipSpeed = Math.max(metrics.maximumEndpointHipSpeed, v)
          }

          const seeker = createProfileWalk({
            direction, turnSign, firstSwing, startX, regularSteps, stepLength: scale * walkDefaults.stepLength,
            halfWidth: scale * walkDefaults.halfWidth, hipHeight: scale * walkDefaults.hipHeight,
            swingLift: scale * walkDefaults.swingLift,
          })
          for (let i = times.length - 1; i >= 0; i--) {
            assert.deepEqual(seeker.sample(times[i]), sampleCache[i])
            const scrambled = (i * 53 + 137) % times.length
            assert.deepEqual(seeker.sample(times[scrambled]), sampleCache[scrambled])
            metrics.arbitrarySeeks += 2
          }
        }
      }
    }
  }
}
for (const options of [{ stepSeconds: 0 }, { startX: Infinity }, { swingLift: -1 }, ...[0, 1.5, 31, NaN, Infinity].map(regularSteps => ({regularSteps}))]) {
  assert.throws(() => createProfileWalk(options), RangeError)
}

// On a multi-step turn the advancing foot follows its arc while the loaded foot stays planted.
for (const turnSteps of [4, 5, 31]) {
  for (const turnSign of [-1, 1] as const) {
    const plan = createProfileWalk({ turnSteps, turnSign, turnStepSeconds: .41 })
    const turn = plan.passages[1]
    const steps = plan.steps.filter(s => s.kind === 'turn')
    assert.equal(steps.length, turnSteps)
    close(turn.end - turn.start, turnSteps * .41)
    for (const step of steps) {
      const side = other(step.side)
      const planted = plan.sample(step.liftOff).feet[side]
      for (const t of timeGrid(step.liftOff, step.land, 12))
        assert.deepEqual(plan.sample(t).feet[side], planted)
      assert.ok(Math.abs(step.to.heading - step.from.heading) <= 2 * Math.PI / (turnSteps - 1) + 1e-12)
    }
    const final = plan.sample(turn.end)
    close(final.heading, turnSign * Math.PI)
    for (const side of sides) close(final.feet[side].heading, final.heading)
    // Recover the world heading on random seeks, including both angular ramps.
    const pick = turn.start + .37 * (turn.end - turn.start)
    const stored = plan.sample(pick)
    plan.sample(plan.duration)
    assert.deepEqual(plan.sample(pick), stored)
  }
}
for (const turnSteps of [2, 3.5, 32, NaN]) assert.throws(() => createProfileWalk({turnSteps}), RangeError)

for (const regularSteps of [1, 30]) {
  assert.equal(createProfileWalk({ regularSteps }).steps.length, 2 * (regularSteps + 2) + 3)
}
assert.throws(() => createProfileWalk().sample(NaN), RangeError)
console.log(JSON.stringify({ result: 'PASS', units: 'distance and speed statistics normalised to scale=1', ...metrics }, null, 2))
