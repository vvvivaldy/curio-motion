import {Container, Graphics} from 'pixi.js';
import type {SceneDefinition} from '../../core/stage';
import {tween} from '../../core/time';
import {drawRobot} from '../amber-robot/illustration';
import {drawPlantBench} from './bench';
import {paintGreenhouse} from './garden';
import {wateringSpout} from './layout';
import {pours, waterAt, waterRelease, wateringRobot} from './motion';
import {robotDropStudySettings} from './settings';
import {paintWater} from './water-illustration';

interface Drawing {
  view: Container;
  far: Graphics;
  bench: Graphics;
  robot: Graphics;
  water: Graphics;
}

const firstContact = waterRelease(pours[0], pours[0].start).contact;
type Pose = ReturnType<typeof pose>;

function pose(time: number) {
  return {robot: wateringRobot(time), water: waterAt(time), track: tween(time, .1, 9.7),
    wetness: tween(time, firstContact, firstContact + .55)};
}

export const robotDropStudyScene: SceneDefinition<Pose, Drawing> = {
  settings: robotDropStudySettings,
  pose,
  createDrawing(root) {
    const view = new Container();
    view.scale.set(1.08);
    const far = new Graphics(), room = new Graphics(), bench = new Graphics();
    const robot = new Graphics(), water = new Graphics();
    paintGreenhouse(far, room);
    view.addChild(far, room, bench, water, robot);
    root.addChild(view);
    return {view, far, bench, robot, water};
  },
  draw({view, far, bench, robot, water}, actor) {
    view.position.set(-100 - 18 * actor.track, -88);
    far.x = -3 + 12 * actor.track;
    drawPlantBench(bench, actor.wetness);
    paintWater(water, actor.water);
    drawRobot(robot, actor.robot, wateringSpout);
  },
};
