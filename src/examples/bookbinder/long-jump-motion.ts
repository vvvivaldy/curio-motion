import {sampleStep} from '../../core/contacts';
import {solveTwoBone} from '../../core/kinematics';
import {sampleRelaxedArm} from '../../core/relaxed-arm';
import type {Point2, Vec3} from '../../core/spatial';
import {sampleSpringImpulse} from '../../core/spring';
import {clamp, mix, sampleTravel, tween} from '../../core/time';
import {createTrajectory, type TrajectoryKey} from '../../core/trajectory';
import {placeWalkBoot} from '../../core/walk-leg';
import {artistHip, artistShoulder, bookbinderRelaxedArm, type ArtistPose} from './artist';
import {bookbinderLongJumpSettings} from './long-jump-settings';

const {fps} = bookbinderLongJumpSettings;
const seconds = (frame: number) => frame / fps;
export const longJumpFrames = {
  start: 14, board: 53, loaded: 54, release: 57, apex: 66, reach: 76, lands: 78, loadedSand: 82, brake: 87, still: 104,
};
const {start, board, loaded, release, reach, lands, loadedSand, brake} = longJumpFrames;
const ramp = 25, runSpeed = 330, startX = 83;
function runAt(time: number) {
  // Keep the acceleration and constant-speed part of the travel profile.
  const travel = sampleTravel(time, {start: seconds(start), end: seconds(release + ramp), ramp: seconds(ramp)});
  return startX + runSpeed * seconds(release - start) * travel.progress;
}
const takeoffX = runAt(seconds(release));
const boardStation = runAt(seconds(release)) - 25.25;
const flightTime = seconds(lands - release);
const touchdownX = takeoffX + runSpeed * flightTime;
const loadedHeight = 74.5, launchHeight = 94.5, touchdownHeight = 67, gravity = 500;
const launchVelocity = (touchdownHeight - launchHeight) / flightTime + .5 * gravity * flightTime;
const impactVelocity = gravity * flightTime - launchVelocity;
const finishX = touchdownX + 43;
const sandEdge = boardStation + 86;
export const field = {boardLeft: boardStation - 16, boardRight: boardStation + 28, sandEdge, sandEnd: 1012};
export const fieldProjection = {x: 16, y: 483, scale: 1.045, elevation: .64};
const toeRoll = .22, boardToeRoll = .46;
const lanes = {near: {z: 11, landingLead: 47}, far: {z: -11, landingLead: 44}} as const;
type Side = keyof typeof lanes;
type Plant = {arrival: number; leave: number; station: number};
const plants: Record<Side, readonly Plant[]> = {
  near: [
    {arrival: 0, leave: 21, station: 91},
    {arrival: 30, leave: 34.4, station: runAt(seconds(30)) + 17},
    {arrival: 42, leave: 46.25, station: runAt(seconds(42)) + 22},
    {arrival: board, leave: release, station: boardStation},
  ],
  far: [
    {arrival: 0, leave: 15, station: 67},
    {arrival: 23, leave: 27.6, station: runAt(seconds(23)) + 13},
    {arrival: 36, leave: 40.45, station: runAt(seconds(36)) + 21},
    {arrival: 48, leave: 52, station: runAt(seconds(48)) + 24},
  ],
};

const approachHeight = createTrajectory([
  [0,85], [16,76], [23,81], [25.8,77], [28.5,82.5], [30,81], [32.5,77.5],
  [35,83], [36,81], [38.5,77.5], [41.2,83], [42,81], [44.5,77.5], [47,83],
  [48,81], [50.6,75.8], [52,81], [board,79], [loaded,loadedHeight],
].map(([frame, height]) => ({time: seconds(frame), position: [height, 0]})));
const landingResponse = {start: seconds(lands), velocity: impactVelocity, frequencyHz: 1.65, dampingRatio: .76,
  duration: seconds(98) - seconds(lands), fade: seconds(7)};

function airborneStation(frame: number, lead: number) {
  return takeoffX + runSpeed * seconds(frame - release) + lead;
}

function flightFoot(keys: readonly (readonly [frame: number, station: number, lift: number])[]) {
  return createTrajectory(keys.map(([frame, station, lift], i): TrajectoryKey => {
    const key: TrajectoryKey = {time: seconds(frame), position: [station, lift]};
    if (i === 0 || i === keys.length - 1) return key;
    const [previous, next] = [keys[i - 1], keys[i + 1]];
    const span = seconds(next[0] - previous[0]);
    return {...key, velocity: [(next[1] - previous[1]) / span, (next[2] - previous[2]) / span]};
  }));
}

const reaches = {
  // The board foot trails through release, catches the free leg at the apex
  // and reaches with it before either heel meets the sand.
  near: flightFoot([
    [release, boardStation, 0], [58.5, airborneStation(58.5,-37), 22],
    [61, airborneStation(61,-34), 43], [65, airborneStation(65,-12), 67],
    [69, airborneStation(69,20), 72], [73, airborneStation(73,45), 54],
    [reach, airborneStation(reach,54), 35], [lands, touchdownX + lanes.near.landingLead, 0],
  ]),
  far: flightFoot([
    [52, plants.far.at(-1)!.station, 0], [54, runAt(seconds(54)) - 23, 24], [55, runAt(seconds(55)) - 9, 32],
    [release, takeoffX + 21, 47], [61, airborneStation(61,34), 63],
    [66, airborneStation(66,33), 73], [70, airborneStation(70,37), 67],
    [74, airborneStation(74,51), 49], [reach, airborneStation(reach,52), 35],
    [lands, touchdownX + lanes.far.landingLead, 0],
  ]),
};

function sampleFoot(time: number, side: Side) {
  const phase = (from: number, to: number) => tween(time, seconds(from), seconds(to));
  const track = plants[side];
  const upcoming = track.findIndex(({arrival}) => time < seconds(arrival));
  const current = upcoming < 0 ? track.length - 1 : Math.max(0, upcoming - 1);
  const plant = track[current], next = track[current + 1];
  if (time <= seconds(plant.leave)) {
    const angle = plant.arrival === board
      ? boardToeRoll * phase(loaded + 1, release)
      : toeRoll * phase(Math.max(plant.arrival, plant.leave - 2), plant.leave);
    return {station: plant.station, lift: 0, angle, planted: true};
  }
  if (next) {
    const from = seconds(plant.leave), end = seconds(next.arrival);
    const u = (time - from) / (end - from);
    const leadTime = mix(from, end, u + .28 * Math.sin(Math.PI * u));
    const position = sampleStep(leadTime, {start: from, end, from: [plant.station,0], to: [next.station,0], lift: 0}).position;
    const lift = (current === 0 ? 32 : 43) * Math.sin(Math.PI * u) ** 1.15;
    return {station: position[0], lift, angle: toeRoll * (1 - phase(plant.leave, mix(plant.leave,next.arrival,.7))), planted: false};
  }
  const {position: [station, lift]} = reaches[side].sample(time);
  const heel = .28 * phase(72, reach) * (1 - phase(lands, loadedSand));
  const angle = side === 'near'
    ? boardToeRoll * (1 - phase(release, 66)) - heel
    : toeRoll * (1 - phase(plant.leave, 58)) - heel;
  return {station, lift, angle, planted: time >= seconds(lands)};
}

function bodyAt(time: number) {
  const flight = time - seconds(release), landed = time - seconds(lands);
  if (time < seconds(loaded)) {
    return {x:runAt(time), height:approachHeight.sample(time).position[0]};
  }
  if (flight <= 0) {
    const length = seconds(release - loaded);
    const u = (time - seconds(loaded)) / length;
    // Drive up from the lowest plant pose, joining the flight at its actual velocity.
    const height = mix(loadedHeight,launchHeight,u*u*(3-2*u)) + launchVelocity * length * u*u*(u-1);
    return {x:runAt(time),height};
  }
  if (landed < 0) {
    return {x:takeoffX + runSpeed * flight, height:launchHeight + launchVelocity*flight - .5*gravity*flight*flight};
  }
  const length = seconds(brake - lands), u = clamp(landed / length);
  const response = sampleSpringImpulse(time, landingResponse);
  const recovery = tween(time, seconds(87), seconds(103));
  return {x:mix(touchdownX, finishX, u*u*(3-2*u)) + runSpeed*length*u*(1-u)**2,
    height:touchdownHeight - response.offset + 18*recovery};
}

export function longJumpPose(time: number) {
  const phase = (from: number, to: number) => tween(time, seconds(from), seconds(to));
  const body = bodyAt(time);
  const yaw = .26;
  const runLean = .25 * phase(8, 19) * (1 - phase(39, board));
  const takeoffLean = -.045 * phase(51, release) * (1 - phase(59,66));
  const reachLean = .34 * phase(66, reach) * (1 - phase(loadedSand,101));
  const landLean = .24 * phase(lands, loadedSand) * (1 - phase(brake,103));
  const lean = runLean + takeoffLean + reachLean + landLean;
  const actor: ArtistPose = {facing:1, phase:0, walking:false, view:'profile', yaw, headYaw:.24, torsoPitch:lean};
  const hipOffset = -body.height - artistHip(actor, 'near', true)[1];

  function leg(side: Side) {
    const foot = sampleFoot(time, side);
    const {z} = lanes[side];
    const {ankle:[ankleX, ankleY], contactX} = placeWalkBoot([foot.station - body.x, -foot.lift], foot.angle);
    const [hipX,hipY] = artistHip(actor, side, true);
    const hip: Vec3 = [hipX, hipY + hipOffset, z * .6];
    const ankle: Vec3 = [ankleX, ankleY, z];
    const knee = solveTwoBone(hip, ankle, 40, 40, [1,0,0]);
    const drawPoint = ([x,y,z]: Vec3): Point2 => [x, y + z*fieldProjection.elevation - hipOffset];
    return {...foot, z, hip, ankle, knee, contactX: body.x + contactX, drawing: {
      knee:drawPoint(knee), ankle:drawPoint(ankle), angle:foot.angle, footHeading:0, footDepth:z,
    }};
  }
  const near = leg('near'), far = leg('far');
  const anatomy = {...actor, nearLeg:near.drawing, farLeg:far.drawing};

  function arm(side: 'right'|'left') {
    const sign = side === 'right' ? 1 : -1;
    const running = phase(12,26);
    const opposite = -.125 - .86 * sign * Math.tanh((near.station - far.station) / 58) * running;
    const lag = side === 'left' ? .65 : 0;
    const boardDrive = phase(52, release);
    const rise = phase(release + lag, 65 + lag);
    const reachForward = phase(68 + lag, reach + lag);
    const sweepBack = phase(77 + lag, 84 + lag);
    const straighten = phase(86 + lag, 102);
    const drive = mix(opposite, sign === 1 ? 1.39 : -.68, boardDrive);
    const raised = mix(drive, 2.22, rise);
    const reaching = mix(raised, 1.02, reachForward);
    const armPitch = mix(mix(reaching, -.85, sweepBack), -.125, straighten);
    const swingFlexion = mix(mix(.38, 1.16, running), .31, rise);
    const flexion = mix(mix(swingFlexion, .57, sweepBack), .38, straighten);
    const {upper,forearm} = bookbinderRelaxedArm;
    const fk = sampleRelaxedArm({...bookbinderRelaxedArm, upper:{...upper,pitch:armPitch}, forearm:{...forearm,flexion}});
    const [sx,sy] = artistShoulder(anatomy, side);
    const c = Math.cos(lean), s = Math.sin(lean);
    const project = ([out,down,front]: Vec3): Point2 => [
      Math.cos(yaw)*(front*c - down*s) - Math.sin(yaw)*sign*out, down*c + front*s,
    ];
    const at = (offset: Vec3): Point2 => {
      const [x,y] = project(offset);
      return [sx+x,sy+y];
    };
    return {elbow:at(fk.elbow), wrist:at(fk.wrist), palmAxis:project(fk.handDirection)};
  }
  const hands = time > seconds(12) && time < seconds(102) ? {rightArm:arm('right'),leftArm:arm('left')} : {};
  return {time, body, hipOffset, artist:{...anatomy,...hands}, feet:{near,far}};
}
