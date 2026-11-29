import {Container, Graphics} from 'pixi.js';
import type {SceneDefinition} from '../../core/stage';
import {drawGarden, drawRobot} from '../amber-robot/illustration';
import {robotPose, soil} from '../amber-robot/motion';
import {dropsAt} from './motion';
import {robotDropStudySettings} from './settings';

interface Drawing {
  back: Graphics;
  robot: Graphics;
  water: Graphics;
}

type Pose = ReturnType<typeof pose>;

function pose(time: number) {
  return {robot: {...robotPose(time), water: []}, drops: dropsAt(time)};
}

export const robotDropStudyScene: SceneDefinition<Pose, Drawing> = {
  settings: robotDropStudySettings,
  pose,
  createDrawing(root) {
    const view = new Container();
    const back = new Graphics(), robot = new Graphics(), water = new Graphics();
    view.position.set(-126, -105);
    view.scale.set(1.10);
    view.addChild(back, robot, water);
    root.addChild(view);
    return {back, robot, water};
  },
  draw({back, robot, water}, {robot: actor, drops}) {
    drawGarden(back);
    drawRobot(robot, actor);
    water.clear();
    for (const drop of drops) {
      const [x, y] = drop.point;
      if (drop.kind === 'soil') {
        const soilLeft = soil[0] + 15 - 36;
        const radius = Math.min(2 + 33 * drop.age, x - soilLeft - 1.6);
        water.ellipse(x, y, radius, 1 + 6 * drop.age)
          .stroke({color: 0xb5dce1, alpha: drop.alpha * .9, width: 1.6});
        continue;
      }
      const size = drop.kind === 'feed' ? .6 + drop.age * .4 : 1;
      water.save().rotateTransform(drop.angle).translateTransform(x, y);
      water.ellipse(0, 0, 4.1 * size, 2.65 * size).fill({color: 0x528ba4, alpha: drop.alpha});
      water.ellipse(-.7, -.8, 2 * size, .7 * size).fill({color: 0xc8f1ed, alpha: drop.alpha});
      water.restore();
    }
  },
};
